/* Banco de dados no Firebase (Firestore) e login (Authentication).
   O que já foi lido fica em memória, então as telas leem com DB.all e DB.get sem esperar.
   DB.prepare(rota) busca o que falta antes de cada tela.

   Coleções: news, ads, events, classifieds, jobs (públicas), drafts (rascunhos, só administrador),
   images (foto grande de cada publicação), comments (só os aprovados são públicos),
   submissions e submissionPhotos (enviadas por leitores), users (cadastro, só o dono lê),
   stats (totais de acesso por dia) e admins (quem pode publicar). As permissões estão em firestore.rules. */
const DB = (() => {
  const TYPES = ["news", "ads", "events", "classifieds", "jobs"], PAGE = 30;
  const mem = Object.fromEntries([...TYPES, "comments", "submissions", "stats"].map((s) => [s, new Map()]));
  const loaded = new Set(), photos = new Map();
  let busy = false, fs = null, auth = null, last = null, more = false;

  const keep = (s, snap, extra = {}) => snap.docs.forEach((d) => mem[s].set(d.id, { ...d.data(), id: d.id, ...extra }));
  const once = async (key, fn) => { if (loaded.has(key)) return; await fn(); loaded.add(key); };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const newsPage = async (size) => {
    let q = fs.collection("news").orderBy("createdAt", "desc"); if (last) q = q.startAfter(last);
    const snap = await q.limit(size).get(); keep("news", snap);
    if (snap.docs.length) last = snap.docs[snap.docs.length - 1]; more = snap.docs.length === size;
  };
  const base = () => Promise.all([
    once("news", () => newsPage(PAGE)),
    once("ads", async () => keep("ads", await fs.collection("ads").orderBy("createdAt", "desc").limit(20).get())),
    once("events", async () => keep("events", await fs.collection("events").where("date", ">=", today()).orderBy("date").limit(30).get())),
  ]);
  const list = (s) => once(s, async () => keep(s, await fs.collection(s).orderBy("createdAt", "desc").limit(60).get()));
  const one = (s, id) => mem[s].has(id) || !id ? null : fs.collection(s).doc(id).get().then((d) => { if (d.exists) mem[s].set(id, { ...d.data(), id }); });
  const admin = () => Promise.all([
    ...TYPES.map((s) => once(`all-${s}`, async () => { keep(s, await fs.collection(s).orderBy("createdAt", "desc").limit(300).get()); if (s === "news") more = false; })),
    once("drafts", async () => (await fs.collection("drafts").limit(200).get()).docs.forEach((d) => { const x = d.data(), s = x.type; delete x.type; if (mem[s]) mem[s].set(d.id, { ...x, ...(s === "classifieds" || s === "jobs" ? { type: x.kind } : {}), id: d.id, status: "rascunho" }); })),
    once("subs", async () => keep("submissions", await fs.collection("submissions").where("status", "==", "pendente").limit(200).get())),
    once("pending", async () => keep("comments", await fs.collection("comments").where("approved", "==", false).limit(200).get())),
  ]);

  /* Grava várias alterações de uma vez: ou todas valem, ou nenhuma. */
  async function write(ops) {
    const b = fs.batch(), inc = firebase.firestore.FieldValue.increment;
    for (const [op, s, id, data] of ops) {
      const ref = fs.collection(s).doc(id);
      if (op === "set") b.set(ref, data);
      if (op === "merge") b.set(ref, data, { merge: true });
      if (op === "inc") b.update(ref, Object.fromEntries(Object.entries(data).map(([k, v]) => [k, inc(v)])));
      if (op === "patch") b.update(ref, data);
      if (op === "del") b.delete(ref);
    }
    await b.commit();
  }

  /* O que a pessoa conectada enviou e comentou: base das abas de Minha conta e dos avisos. */
  const uid = () => auth.currentUser?.uid;
  const mineLoad = () => Promise.all([
    once("mine", async () => { const snap = await fs.collection("submissions").where("uid", "==", uid()).limit(150).get(); mem.submissions.forEach((x, id) => { if (x.uid === uid()) mem.submissions.delete(id); }); keep("submissions", snap); }),
    once("mycomments", async () => { const snap = await fs.collection("comments").where("uid", "==", uid()).limit(150).get(); mem.comments.forEach((x, id) => { if (x.uid === uid() && !x.approved) mem.comments.delete(id); }); keep("comments", snap); }),
  ]);
  /* Situação atual de cada publicação aprovada: no ar, encerrada ou retirada pela redação. */
  const gone = new Set();
  const myItems = () => once("myitems", () => Promise.all([...mem.submissions.values()].filter((x) => x.uid === uid() && x.status === "aprovada" && x.newsId).map(async (x) => {
    const s = TYPES.includes(x.kind) ? x.kind : "news"; if (mem[s].has(x.newsId)) return;
    const d = await fs.collection(s).doc(x.newsId).get().catch(() => null); if (d?.exists) mem[s].set(d.id, { ...d.data(), id: d.id }); else gone.add(x.newsId);
  })));

  const published = (id) => { const n = mem.news.get(id); return n && n.status !== "rascunho" ? n : null; };

  const now = () => firebase.firestore.FieldValue.serverTimestamp();
  /* Depois de tocar no link do e-mail, a pessoa ganha um botão para voltar ao portal. */
  const back = () => ({ url: `${location.origin}/#conta` });
  const day = (ago) => new Date(Date.now() - 3 * 36e5 - ago * 864e5).toISOString().slice(0, 10);
  /* Um CPF por conta: o cadastro e a reserva do CPF (coleção cpfs) são gravados juntos. Se o CPF já tem dono, as regras recusam tudo. */
  const createProfile = (uid, name, cpf) => write([["set", "users", uid, { name, cpf, createdAt: now(), consentAt: now(), consentVersion: SITE.termsVersion }], ["set", "cpfs", cpf, { uid }]]);
  const cpfTaken = (e) => { if (e?.code === "permission-denied") { const x = new Error("cpf-taken"); x.code = "cpf-taken"; throw x; } throw e; };
  const working = async (fn) => { busy = true; try { return await fn(); } finally { busy = false; } };
  /* Papel e cadastro vêm do banco; esconder botões é só aparência, quem decide são as regras. */
  const person = async (u) => {
    const get = (c) => fs.collection(c).doc(u.uid).get().catch(() => ({ exists: false })), [a, p] = await Promise.all([get("admins"), get("users")]);
    return { uid: u.uid, email: u.email, verified: u.emailVerified, admin: a.exists, hasProfile: p.exists && !!p.data().cpf, cpf: p.exists ? p.data().cpf || "" : "", name: a.exists ? "Administrador" : p.exists ? p.data().name : (u.displayName || "").slice(0, 40) };
  };

  return {
    refreshMine() { ["mine", "mycomments", "myitems"].forEach((k) => loaded.delete(k)); gone.clear(); },
    isGone: (id) => gone.has(id),
    myComments: () => [...mem.comments.values()].filter((x) => x.uid === auth.currentUser?.uid),
    refreshPending() { loaded.delete("pending"); loaded.delete("subs"); },
    ready: () => !!fs,
    all: (s) => [...mem[s].values()],
    get: (s, id) => mem[s].get(id),
    hasMore: () => more,
    loadMore: () => newsPage(PAGE),

    /* onUser recebe os dados de quem está conectado, ou null. */
    async open(onUser) {
      if (!FIREBASE_CONFIG.projectId) return;
      firebase.initializeApp(FIREBASE_CONFIG); fs = firebase.firestore(); auth = firebase.auth(); auth.languageCode = "pt-BR";
      await new Promise((ok) => { let first = true; auth.onAuthStateChanged(async (u) => { if (busy) return; onUser(u ? await person(u) : null, first); first = false; ok(); }); });
    },
    /* Entrar com Google: o e-mail já vem confirmado pelo Google, sem esperar mensagem. */
    async google() {
      return working(async () => {
        const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
        await auth.setPersistence("local"); return person((await auth.signInWithPopup(p)).user);
      });
    },
    isGoogle: () => (auth.currentUser?.providerData || []).some((p) => p.providerId === "google.com"),
    async login(email, pass, remember) { return working(async () => { await auth.setPersistence(remember ? "local" : "session"); return person((await auth.signInWithEmailAndPassword(email, pass)).user); }); },
    async signup(name, cpf, email, pass) {
      return working(async () => {
        await auth.setPersistence("local"); const { user } = await auth.createUserWithEmailAndPassword(email, pass);
        try { await createProfile(user.uid, name, cpf).catch(cpfTaken); }
        catch (e) { if (e.code === "cpf-taken") { await user.delete().catch(() => {}); throw e; } }
        return person(user);
      });
    },
    async saveProfile(name, cpf) {
      const uid = auth.currentUser.uid, ref = fs.collection("users").doc(uid);
      if ((await ref.get()).exists) await write([["patch", "users", uid, { name, cpf, consentAt: now(), consentVersion: SITE.termsVersion }], ["set", "cpfs", cpf, { uid }]]).catch(cpfTaken);
      else await createProfile(uid, name, cpf).catch(cpfTaken);
      return person(auth.currentUser);
    },
    async rename(name) { await fs.collection("users").doc(auth.currentUser.uid).update({ name }); },
    resend: () => auth.currentUser.sendEmailVerification(back()).catch((e) => { if (/unauthorized|invalid-continue/.test(e.code || "")) return auth.currentUser.sendEmailVerification(); throw e; }),
    /* Troca de e-mail de quem digitou errado: o link vai para o endereço novo e, ao tocar, já fica confirmado. */
    changeEmail: (email) => auth.currentUser.verifyBeforeUpdateEmail(email, back()),
    async recheck() { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); return person(auth.currentUser); },
    logout: () => auth.signOut(),
    resetPassword: (email) => auth.sendPasswordResetEmail(email),

    /* Tudo o que existe sobre a pessoa conectada, para ela baixar ou apagar. */
    async myData() {
      const uid = auth.currentUser.uid, get = async (c) => (await fs.collection(c).where("uid", "==", uid).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
      const u = (await fs.collection("users").doc(uid).get()).data() || {}, date = (x) => x?.toDate ? x.toDate().toISOString() : x;
      return { conta: { email: auth.currentUser.email, criadaEm: auth.currentUser.metadata?.creationTime, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, date(v)])) }, envios: await get("submissions"), comentarios: await get("comments") };
    },
    async deleteAccount(pass) {
      const u = auth.currentUser;
      if (!pass && this.isGoogle()) await u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider()); else await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pass));
      const data = await this.myData(), ops = [...data.envios.flatMap((x) => [["del", "submissions", x.id], ...(x.status === "pendente" && x.image ? [["del", "submissionPhotos", x.id]] : [])]), ...data.comentarios.map((x) => ["del", "comments", x.id])];
      for (let i = 0; i < ops.length; i += 200) await write(ops.slice(i, i + 200));
      await write([["del", "users", u.uid], ...(data.conta.cpf ? [["del", "cpfs", data.conta.cpf]] : [])]); mem.submissions.clear(); await u.delete();
    },

    /* Envios dos leitores. O horário no cadastro é conferido pelas regras para limitar a frequência. */
    mine: () => [...mem.submissions.values()].filter((x) => x.uid === auth.currentUser?.uid),
    pending: () => [...mem.submissions.values()].filter((x) => x.status === "pendente"),
    async submit({ photo, ...x }, user) {
      const id = "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), doc = { ...x, uid: user.uid, author: user.name, createdAt: Date.now(), status: "pendente" };
      await write([["patch", "users", user.uid, { lastPostAt: now() }], ["set", "submissions", id, doc], ...(photo ? [["set", "submissionPhotos", id, { uid: user.uid, data: photo }]] : [])]);
      mem.submissions.set(id, { ...doc, id });
    },
    async submissionPhoto(id) { const d = await fs.collection("submissionPhotos").doc(id).get(); return d.exists ? d.data().data : ""; },
    async reject(id, reason) { await write([["patch", "submissions", id, { status: "recusada", reason, reviewedAt: Date.now() }], ...(mem.submissions.get(id).image ? [["del", "submissionPhotos", id]] : [])]); Object.assign(mem.submissions.get(id), { status: "recusada", reason, reviewedAt: Date.now() }); },
    async delSubmission(id) { const x = mem.submissions.get(id); await write([["del", "submissions", id], ...(x.status === "pendente" && x.image ? [["del", "submissionPhotos", id]] : [])]); mem.submissions.delete(id); },

    /* Acessos: soma 1 nos totais do dia (horário de Brasília), sem guardar quem acessou. */
    hit(fields) { const inc = firebase.firestore.FieldValue.increment; fs.collection("stats").doc(day(0)).set(Object.fromEntries(fields.map((f) => [f, inc(1)])), { merge: true }).catch(() => {}); },
    day, async loadStats(days) { const snap = await fs.collection("stats").where(firebase.firestore.FieldPath.documentId(), ">=", day(days - 1)).get(); mem.stats.clear(); keep("stats", snap); },
    forgetPrivate() { for (const s of TYPES) mem[s].forEach((x, id) => { if (x.status === "rascunho") mem[s].delete(id); }); mem.comments.forEach((c, id) => { if (!c.approved || c.uid) mem.comments.delete(id); }); gone.clear(); mem.submissions.clear(); mem.stats.clear(); ["drafts", "pending", "subs", "mine", "mycomments", "myitems"].forEach((k) => loaded.delete(k)); },

    async prepare(name, arg, isAdmin) {
      await Promise.all([base(), auth.currentUser && !isAdmin ? mineLoad() : null]);
      if (name === "conta" && arg === "publicacoes" && auth.currentUser && !isAdmin) await myItems();
      if (name === "painel" && isAdmin) await admin();
      const detail = { noticia: "news", anuncio: "ads", evento: "events", classificado: "classifieds" }[name];
      if (detail) { if (isAdmin) await admin(); await one(detail, arg); }
      if (name === "noticia") await once(`c-${arg}`, async () => keep("comments", await fs.collection("comments").where("newsId", "==", arg).where("approved", "==", true).limit(200).get()));
      if (name === "classificados" || name === "busca") await list("classifieds");
      if (name === "empregos" || name === "busca") await list("jobs");
    },
    isReady: (name, arg, isAdmin) => loaded.has("news") && loaded.has("ads") && loaded.has("events") && (!isAdmin || name !== "painel" || (loaded.has("drafts") && loaded.has("pending") && loaded.has("subs"))) && (isAdmin || !auth.currentUser || (loaded.has("mine") && loaded.has("mycomments") && (name !== "conta" || arg !== "publicacoes" || loaded.has("myitems")))) && (name !== "classificados" || loaded.has("classifieds")) && (name !== "empregos" || loaded.has("jobs")) && (name !== "busca" || (loaded.has("classifieds") && loaded.has("jobs"))) && (name !== "noticia" || loaded.has(`c-${arg}`)),

    /* Foto grande, buscada só quando aparece em destaque ou na página da publicação. */
    async photo(id) { if (!photos.has(id)) { const d = await fs.collection("images").doc(id).get(); photos.set(id, d.exists ? d.data().data : null); } return photos.get(id); },

    /* Publicado vai para a coleção pública; rascunho vai para drafts, que só o administrador lê. */
    async save(s, item, unfeature = [], extra = []) {
      const { photo, id, ...x } = item, old = mem[s].get(id), draft = x.status === "rascunho", ops = [];
      Object.keys(x).forEach((k) => x[k] === undefined && delete x[k]);
      delete x.views; delete x.comments;
      if (photo) ops.push(["set", "images", id, { data: photo }]);
      if (draft) { ops.push(["set", "drafts", id, { ...x, ...(x.type ? { kind: x.type } : {}), type: s }]); if (old && old.status !== "rascunho") ops.push(["del", s, id]); }
      else { const isNew = !old || old.status === "rascunho"; ops.push(["merge", s, id, { ...x, ...(s === "news" && isNew ? { views: old?.views || 0, comments: old?.comments || 0 } : {}) }]); if (old?.status === "rascunho") ops.push(["del", "drafts", id]); }
      unfeature.forEach((n) => ops.push(["patch", s, n.id, { featured: false }]));
      await write([...ops, ...extra]);
      if (photo) photos.set(id, photo);
      mem[s].set(id, { views: old?.views || 0, comments: old?.comments || 0, ...x, id }); unfeature.forEach((n) => { n.featured = false; });
    },
    async del(s, id) {
      const x = mem[s].get(id), ops = [["del", x.status === "rascunho" ? "drafts" : s, id]];
      if (x.image) ops.push(["del", "images", id]);
      if (s === "news") (await fs.collection("comments").where("newsId", "==", id).limit(400).get()).docs.forEach((d) => { ops.push(["del", "comments", d.id]); mem.comments.delete(d.id); });
      await write(ops); mem[s].delete(id); photos.delete(id);
    },
    async addComment({ id, ...x }, uid) { await write([["patch", "users", uid, { lastCommentAt: now() }], ["set", "comments", id, { ...x, uid }]]); mem.comments.set(id, { ...x, uid, id }); },
    async approve(id) { const c = mem.comments.get(id), n = published(c.newsId); await write([["patch", "comments", id, { approved: true, reviewedAt: Date.now() }], ...(n ? [["inc", "news", c.newsId, { comments: 1 }]] : [])]); c.approved = true; if (n) n.comments = (n.comments || 0) + 1; },
    /* Recusado fica guardado para quem comentou ver a resposta; nunca aparece no portal. */
    async rejectComment(id) { const reviewedAt = Date.now(); await write([["patch", "comments", id, { rejected: true, reviewedAt }]]); Object.assign(mem.comments.get(id), { rejected: true, reviewedAt }); },
    async delComment(id) { const c = mem.comments.get(id), n = published(c.newsId); await write([["del", "comments", id], ...(c.approved && n ? [["inc", "news", c.newsId, { comments: -1 }]] : [])]); mem.comments.delete(id); if (c.approved && n) n.comments = Math.max(0, (n.comments || 0) - 1); },
    view(id) { const n = mem.news.get(id); if (n) fs.collection("news").doc(id).update({ views: firebase.firestore.FieldValue.increment(1) }).then(() => { n.views = (n.views || 0) + 1; }).catch(() => {}); },
  };
})();
