/* Banco de dados no Firebase (Firestore) e login (Authentication).
   O que já foi lido fica em memória, então as telas leem com DB.all e DB.get sem esperar.
   DB.prepare(rota) busca o que falta antes de cada tela.

   Coleções: news, ads, events, classifieds, jobs (públicas), drafts (rascunhos, só administrador),
   images (foto grande de cada publicação), comments (só os aprovados são públicos), admins (quem pode publicar). */
const DB = (() => {
  const TYPES = ["news", "ads", "events", "classifieds", "jobs"], PAGE = 30;
  const mem = Object.fromEntries([...TYPES, "comments"].map((s) => [s, new Map()]));
  const loaded = new Set(), photos = new Map();
  let fs = null, auth = null, last = null, more = false;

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

  const published = (id) => { const n = mem.news.get(id); return n && n.status !== "rascunho" ? n : null; };

  return {
    refreshPending() { loaded.delete("pending"); },
    ready: () => !!fs,
    all: (s) => [...mem[s].values()],
    get: (s, id) => mem[s].get(id),
    hasMore: () => more,
    loadMore: () => newsPage(PAGE),

    /* onUser recebe { name, email } quando um administrador entra e null quando sai. */
    async open(onUser) {
      if (!FIREBASE_CONFIG.projectId) return;
      firebase.initializeApp(FIREBASE_CONFIG); fs = firebase.firestore(); auth = firebase.auth();
      await new Promise((ok) => { let first = true; auth.onAuthStateChanged(async (u) => {
        let user = null; try { if (u && (await fs.collection("admins").doc(u.uid).get()).exists) user = { name: "Administrador", email: u.email }; } catch (e) { /* sem conexão: continua como visitante */ }
        onUser(user, first); first = false; ok();
      }); });
    },
    async login(email, pass) {
      const { user } = await auth.signInWithEmailAndPassword(email, pass);
      if ((await fs.collection("admins").doc(user.uid).get()).exists) return { name: "Administrador", email: user.email };
      await auth.signOut(); const e = new Error("not-admin"); e.code = "not-admin"; e.uid = user.uid; throw e;
    },
    logout: () => auth.signOut(),
    resetPassword: (email) => auth.sendPasswordResetEmail(email),
    forgetPrivate() { for (const s of TYPES) mem[s].forEach((x, id) => { if (x.status === "rascunho") mem[s].delete(id); }); mem.comments.forEach((c, id) => { if (!c.approved) mem.comments.delete(id); }); loaded.delete("drafts"); loaded.delete("pending"); },

    async prepare(name, arg, isAdmin) {
      await base();
      if (name === "painel" && isAdmin) await admin();
      const detail = { noticia: "news", anuncio: "ads", evento: "events", classificado: "classifieds" }[name];
      if (detail) { if (isAdmin) await admin(); await one(detail, arg); }
      if (name === "noticia") await once(`c-${arg}`, async () => keep("comments", await fs.collection("comments").where("newsId", "==", arg).where("approved", "==", true).limit(200).get()));
      if (name === "classificados" || name === "busca") await list("classifieds");
      if (name === "empregos" || name === "busca") await list("jobs");
    },
    isReady: (name, arg, isAdmin) => loaded.has("news") && loaded.has("ads") && loaded.has("events") && (!isAdmin || name !== "painel" || (loaded.has("drafts") && loaded.has("pending"))) && (name !== "classificados" || loaded.has("classifieds")) && (name !== "empregos" || loaded.has("jobs")) && (name !== "busca" || (loaded.has("classifieds") && loaded.has("jobs"))) && (name !== "noticia" || loaded.has(`c-${arg}`)),

    /* Foto grande, buscada só quando aparece em destaque ou na página da publicação. */
    async photo(id) { if (!photos.has(id)) { const d = await fs.collection("images").doc(id).get(); photos.set(id, d.exists ? d.data().data : null); } return photos.get(id); },

    /* Publicado vai para a coleção pública; rascunho vai para drafts, que só o administrador lê. */
    async save(s, item, unfeature = []) {
      const { photo, id, ...x } = item, old = mem[s].get(id), draft = x.status === "rascunho", ops = [];
      Object.keys(x).forEach((k) => x[k] === undefined && delete x[k]);
      delete x.views; delete x.comments;
      if (photo) ops.push(["set", "images", id, { data: photo }]);
      if (draft) { ops.push(["set", "drafts", id, { ...x, ...(x.type ? { kind: x.type } : {}), type: s }]); if (old && old.status !== "rascunho") ops.push(["del", s, id]); }
      else { const isNew = !old || old.status === "rascunho"; ops.push(["merge", s, id, { ...x, ...(s === "news" && isNew ? { views: old?.views || 0, comments: old?.comments || 0 } : {}) }]); if (old?.status === "rascunho") ops.push(["del", "drafts", id]); }
      unfeature.forEach((n) => ops.push(["patch", s, n.id, { featured: false }]));
      await write(ops);
      if (photo) photos.set(id, photo);
      mem[s].set(id, { views: old?.views || 0, comments: old?.comments || 0, ...x, id }); unfeature.forEach((n) => { n.featured = false; });
    },
    async del(s, id) {
      const x = mem[s].get(id), ops = [["del", x.status === "rascunho" ? "drafts" : s, id]];
      if (x.image) ops.push(["del", "images", id]);
      if (s === "news") (await fs.collection("comments").where("newsId", "==", id).limit(400).get()).docs.forEach((d) => { ops.push(["del", "comments", d.id]); mem.comments.delete(d.id); });
      await write(ops); mem[s].delete(id); photos.delete(id);
    },
    async addComment(c) { const { id, ...x } = c; await fs.collection("comments").doc(id).set(x); },
    async approve(id) { const c = mem.comments.get(id), n = published(c.newsId); await write([["patch", "comments", id, { approved: true }], ...(n ? [["inc", "news", c.newsId, { comments: 1 }]] : [])]); c.approved = true; if (n) n.comments = (n.comments || 0) + 1; },
    async delComment(id) { const c = mem.comments.get(id), n = published(c.newsId); await write([["del", "comments", id], ...(c.approved && n ? [["inc", "news", c.newsId, { comments: -1 }]] : [])]); mem.comments.delete(id); if (c.approved && n) n.comments = Math.max(0, (n.comments || 0) - 1); },
    view(id) { const n = mem.news.get(id); if (n) fs.collection("news").doc(id).update({ views: firebase.firestore.FieldValue.increment(1) }).then(() => { n.views = (n.views || 0) + 1; }).catch(() => {}); },
  };
})();
