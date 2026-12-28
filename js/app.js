/* Não funciona dentro de páginas de terceiros (evita cliques enganosos). */
if (self !== top) { document.documentElement.innerHTML = ""; throw new Error("Abra o portal direto no navegador."); }

/* Estado, rotas (#nome) e eventos. */
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } } };
const state = { user: null, q: "", limit: 9, filters: {}, draft: null, seen: +store.get("mc-seen") || Date.now() - 4 * 36e5 };
const $ = (id) => document.getElementById(id);
let current = "", lastNav = "";
/* Ordem das abas do celular: define a direção da animação ao trocar de aba. */
const TABS = ["inicio", "empregos", "publicar", "utilidade"];

function go(hash) { if (location.hash.slice(1) === hash) render(); else location.hash = hash; }
function toast(text) { $("toast").innerHTML = icon("check", 18) + esc(text); $("toast").hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $("toast").hidden = true; }, 3000); }
function closeMenus() { document.querySelectorAll(".menu").forEach((m) => { m.hidden = true; }); document.querySelectorAll("[data-menu]").forEach((b) => b.setAttribute("aria-expanded", "false")); }
let drawerTimer;
/* O menu mobile desliza ao abrir e fechar; só some de vez (hidden) depois da animação. */
function closeDrawer() { const d = $("drawer"); if (d.hidden || closeDrawer.hold) return; d.classList.remove("open"); document.body.style.overflow = ""; clearTimeout(drawerTimer); drawerTimer = setTimeout(() => { d.hidden = true; }, 330); }
function confirmBox(title, text, action) {
  const d = $("dialog"); d.innerHTML = `<form method="dialog"><h2>${title}</h2><p>${text}</p><div class="actions"><button class="btn sec" value="no">Cancelar</button><button class="btn danger" value="yes">${action}</button></div></form>`;
  d.returnValue = "no"; d.showModal(); return new Promise((ok) => { d.onclose = () => ok(d.returnValue === "yes"); });
}

function resolve(hash) {
  const [name, ...r] = hash.split("-"), arg = r.join("-");
  if (name === "painel") {
    if (!isAdmin()) return state.user ? notFound("inicio") : Pages.entrar();
    const admin = (title, side, html) => ({ layout: "admin", title, left: Admin.side(side), html });
    if (!r[0] || r[0] === "dashboard") return admin("Dashboard", "dashboard", Admin.dashboard());
    if (r[0] === "enviadas") return admin("Enviadas", "enviadas", r[1] ? Admin.editor(kindOf(DB.get("submissions", r[1]) || {}), "novo", r[1]) : Admin.inbox());
    const type = SCHEMA[r[0]] ? r[0] : "news", id = r.slice(1).join("-");
    if (r[0] === "comments") return { layout: "admin", title: "Comentários", left: Admin.side("comments"), html: Admin.comments() };
    return { layout: "admin", title: "Painel", left: Admin.side(type), html: id ? Admin.editor(type, id) : Admin.list(type) };
  }
  return Object.hasOwn(Pages, name) ? Pages[name](arg) : Pages.inicio();
}

/* Busca no banco o que a tela precisa e depois desenha. Se o usuário trocar de tela no meio, vale a última. */
let turn = 0;
async function render(keepScroll) {
  const mine = ++turn, [name, ...r] = (location.hash.slice(1) || "inicio").split("-"), arg = r.join("-"), admin = isAdmin(), dash = admin && name === "painel" && (!arg || arg === "dashboard");
  if (admin && name === "painel" && (dash || arg === "comments" || arg === "enviadas") && current !== location.hash.slice(1)) DB.refreshPending();
  if (name === "conta" && !admin && !current.startsWith("conta")) DB.refreshMine();
  if (!DB.ready()) return message("Portal em configuração", "O banco de dados ainda não foi conectado. Volte em breve.");
  if (!DB.isReady(name, arg, admin)) {
    /* Mesma tela: só esmaece. Outra tela: depois de 150 ms sem resposta, mostra o esqueleto dela. */
    const same = $("main") && current && current === location.hash.slice(1), wait = same ? null : setTimeout(() => { if (mine === turn) skeleton(name); }, $("main")?.getAttribute("aria-busy") ? 0 : 150);
    if ($("main") && !$("main").hasAttribute("aria-busy")) $("main").style.opacity = .5;
    try { await DB.prepare(name, arg, admin); if (dash) await DB.loadStats(state.filters.days || 30); } catch (e) { console.error(e); clearTimeout(wait); if (mine === turn) message("Não foi possível carregar", "Confira sua internet e tente de novo.", `<button class="btn" data-act="retry">Tentar de novo</button>`); return; }
    clearTimeout(wait);
  } else if (["noticia", "anuncio", "evento", "classificado"].includes(name)) { try { await DB.prepare(name, arg, admin); } catch (e) { /* mostra o que já está em memória */ } }
  if (mine === turn) draw(keepScroll);
}
function skeleton(name) {
  if (!$("nav").innerHTML) { $("header").innerHTML = Shell.header(); $("nav").innerHTML = Shell.nav(); }
  if (!$("tabs").children.length) $("tabs").innerHTML = Shell.tabbar();
  $("layout").className = `wrap layout ${Skel.kind(name) === "home" ? "single home" : "single"}`; $("layout").innerHTML = Skel.main(name); current = "";
}
function message(title, text, action = "") {
  if (!$("nav").innerHTML) { $("header").innerHTML = Shell.header(); $("nav").innerHTML = Shell.nav(); }
  $("layout").className = "wrap layout single"; $("layout").innerHTML = `<main class="main" id="main">${UI.empty(title, text, action)}</main>`; current = "";
}
/* Troca a miniatura pela foto grande e conta a leitura uma vez por visita. */
const viewed = new Set();
function afterDraw(hash) {
  document.querySelectorAll("img[data-full]").forEach(async (im) => { try { const src = await DB.photo(im.dataset.full); if (src) im.src = src; } catch (e) { /* fica a miniatura */ } });
  const id = hash.startsWith("noticia-") && hash.slice(8), n = id && DB.get("news", id);
  if (n && n.status !== "rascunho" && !isAdmin() && !viewed.has(id)) { viewed.add(id); DB.view(id); DB.hit(["reads", catSlug(n.category)]); }
}

/* Troca de página: o conteúdo desliza (celular) ou sobe suave (computador); a gota da barra fica em motion.js. */
function pageIn(nav) {
  const a = TABS.indexOf(lastNav), b = TABS.indexOf(nav), l = $("layout");
  l.dataset.go = a >= 0 && b >= 0 && a !== b ? (b > a ? "next" : "prev") : "up"; lastNav = nav || "";
  l.classList.remove("page-in"); void l.offsetWidth; l.classList.add("page-in");
}
function draw(keepScroll) {
  const hash = location.hash.slice(1) || "inicio", changed = hash !== current;
  if (changed) { state.limit = 9; if (hash !== "busca" && current) state.q = ""; if (state.draft && hash !== state.draft.route) state.draft = null; }
  if (changed && hash.startsWith("publicar")) state.back = hash; if (changed && hash.startsWith("noticia-")) state.back = hash;
  current = hash;
  if (["entrar", "cadastro"].includes(hash) && state.user) return go(isAdmin() ? "painel" : "conta");
  const p = resolve(hash), layout = p.layout || "";
  $("topbar").innerHTML = Shell.topbar(); $("header").innerHTML = Shell.header(p.nav); $("nav").innerHTML = Shell.nav(p.nav); $("footer").innerHTML = Shell.footer(); if (!$("tabs").children.length) $("tabs").innerHTML = Shell.tabbar(); [...$("tabs").querySelectorAll("a")].forEach((a) => { if (a.hash === `#${p.nav}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); Shell.tabDot();
  $("layout").className = `wrap layout ${layout}`;
  $("layout").innerHTML = (layout.startsWith("single") ? "" : p.left || Shell.left(p.side)) + `<main class="main" id="main" tabindex="-1" style="outline:0">${p.html}</main>` + (layout ? "" : Shell.right());
  $("drawer").dataset.nav = p.nav || "";
  Drop.nav(p.nav); Pill.nav();
  if (changed) pageIn(p.nav);
  Theme.sync();
  document.title = p.title ? `${p.title} | ${SITE.name}` : SITE.name;
  closeDrawer();
  if (changed && keepScroll !== true) scrollTo(0, 0);
  document.querySelectorAll(".side").forEach((s) => sideWatch.observe(s));
  $("readbar").dataset.on = hash.startsWith("noticia-") ? "1" : "";
  document.querySelectorAll(".days [aria-pressed=true], .chips [aria-pressed=true]").forEach((b) => { const s = b.parentElement; s.scrollLeft = b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; });
  if (changed && keepScroll !== true) Scroll.reveal();
  fillBar(); Scroll.frame(); afterDraw(hash);
}
/* Colunas laterais mais altas que a tela param no fim, não no topo. */
const sideWatch = new ResizeObserver((es) => es.forEach(({ target: s }) => s.style.setProperty("--side-top", `${Math.min(110, innerHeight - s.offsetHeight - 24)}px`)));
addEventListener("resize", () => document.querySelectorAll(".side").forEach((s) => s.style.setProperty("--side-top", `${Math.min(110, innerHeight - s.offsetHeight - 24)}px`)));

const actions = {
  menu(b) { const m = $(b.dataset.menu), open = m.hidden; closeMenus(); m.hidden = !open; b.setAttribute("aria-expanded", open); if (open && b.dataset.menu === "notif") { state.seen = Date.now(); store.set("mc-seen", state.seen); const left = Mine.counts().req, d = b.querySelector(".dot"); if (d) { if (left) d.textContent = left; else d.remove(); } } },
  drawer() {
    const d = $("drawer"); clearTimeout(drawerTimer); d.innerHTML = Shell.drawer(d.dataset.nav);
    [...d.querySelector("nav").children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 12)));
    Theme.sync(); d.hidden = false; Pill.drawer(); void d.offsetWidth; d.classList.add("open"); document.body.style.overflow = "hidden"; d.querySelector("[data-act=drawer-close]").focus({ preventScroll: true });
  },
  "drawer-close": closeDrawer,
  theme() { Theme.toggle(); },
  "search-toggle"(b) { const on = $("search").classList.toggle("open"); b.setAttribute("aria-expanded", on); if (on) $("q").focus({ preventScroll: true }); },
  async more(b) { state.limit += 8; if (DB.hasMore()) { b.disabled = true; try { await DB.loadMore(); } catch (e) { toast("Não foi possível carregar mais"); } } render(true); },
  retry() { render(); },
  top() { scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); },
  hb(b) { const t = document.querySelector(".hb-track"); t.dataset.hold = Date.now(); t.scrollTo({ left: t.clientWidth * b.dataset.i, behavior: still() ? "auto" : "smooth" }); },
  "hb-step"(b) { const t = document.querySelector(".hb-track"), n = t.children.length, i = Math.round(t.scrollLeft / t.clientWidth); t.dataset.hold = Date.now(); t.scrollTo({ left: t.clientWidth * ((i + +b.dataset.d + n) % n), behavior: still() ? "auto" : "smooth" }); },
  launch() { Launch.open(); },
  "launch-hide"() { try { localStorage.setItem("cc-launch-bar", "1"); } catch (e) { /* sem armazenamento */ } $("launch").hidden = true; },
  slide(b) { const s = document.querySelector(".m-slides"); s.scrollTo({ left: s.clientWidth * b.dataset.i, behavior: still() ? "auto" : "smooth" }); },
  view(b) { store.set("mc-view", b.dataset.value); b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); const l = $("news-list"); if (l) morph(() => { l.className = `view-${b.dataset.value}`; }); },
  util(b) { b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); morph(utilFilter); },
  "ev-clear"() { state.filters.ev = "Todos"; state.filters.evd = ""; morph(() => render(true)); },
  fav(b) { const on = Fav.toggle(b.dataset.id); b.setAttribute("aria-pressed", on); toast(on ? "Salvo neste aparelho" : "Removido dos salvos"); if (state.filters.cl === "Salvos" && current === "classificados") morph(() => render(true)); },
  job(b) { b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true"); },
  async copy(b) { toast(await navigator.clipboard.writeText(b.dataset.text).then(() => true, () => false) ? "Contato copiado" : "Não foi possível copiar"); },
  filter(b) { const { key, value } = b.dataset; if (key === "cat") return go(value === "Todas" ? "noticias" : `noticias-${catSlug(value)}`); state.filters[key] = key === "evd" && state.filters.evd === value ? "" : value; morph(() => render(true)); },
  share(b) { shareBox(DB.get("news", b.dataset.id)); },
  async logout() { await DB.logout().catch(() => {}); DB.forgetPrivate(); state.user = null; state.draft = null; toast("Você saiu da conta"); go("inicio"); },
  async "reset-pass"() {
    const email = $("l-email").value.trim(); if (!email) return fail($("login-form"), "Digite seu e-mail e toque de novo em “Esqueci minha senha”.");
    try { await DB.resetPassword(email); toast("Se o e-mail estiver cadastrado, o link chega em instantes"); const f = $("login-form"); f.querySelector(".spam-tip")?.remove(); f.insertAdjacentHTML("afterbegin", spamTip("o link").replace('class="spam-tip"', 'class="spam-tip in-form"')); } catch (e) { fail($("login-form"), "Não foi possível enviar. Confira o e-mail digitado."); }
  },
  async del(b) {
    const { store: s, id } = b.dataset, x = DB.get(s, id), name = `“${esc(x[SCHEMA[s].name])}”`;
    if (!await confirmBox("Excluir publicação?", `Você vai remover ${name}. Não dá para desfazer.`, "Excluir")) return;
    try { await DB.del(s, id); toast("Excluído"); } catch (e) { toast("Não foi possível excluir"); }
    render(true);
  },
  async "reset-mine"() { try { await DB.resetPassword(state.user.email); toast("Link enviado. Se não chegar, olhe a caixa de spam"); } catch (e) { toast("Não foi possível enviar agora"); } },
  async resend(b) {
    b.disabled = true; let wait = 60; const label = b.textContent, tick = () => { b.textContent = `Enviar de novo em ${wait}s`; if (wait-- <= 0) { clearInterval(t); b.textContent = label; b.disabled = false; } }, t = setInterval(tick, 1000);
    try { await DB.resend(); state.mailTo = ""; toast("Link enviado de novo. Olhe também a pasta Spam"); tick(); } catch (e) { toast(e.code === "auth/too-many-requests" ? "Já enviamos vários links. Espere alguns minutos e use o mais recente." : "Não foi possível enviar agora. Tente de novo."); tick(); }
  },
  async google(b) {
    b.disabled = true;
    try {
      state.user = await DB.google(); touch(true); state.mailTo = "";
      toast(state.user.hasProfile || state.user.admin ? "Você entrou" : "Falta só completar o cadastro");
      go(isAdmin() ? "painel" : state.user.hasProfile ? (state.back && !state.back.startsWith("painel") ? state.back : "conta") : "conta"); state.back = "";
    } catch (e) {
      b.disabled = false; const c = e.code || ""; if (/popup-closed|cancelled-popup/.test(c)) return;
      toast(/popup-blocked/.test(c) ? "O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo."
        : /account-exists/.test(c) ? "Esse e-mail já tem conta com senha. Entre com e-mail e senha."
        : /unauthorized-domain|operation-not-allowed/.test(c) ? "Entrar com Google não está disponível agora. Use e-mail e senha."
        : /network/.test(c) ? "Sem conexão. Confira a internet e tente de novo." : "Não foi possível entrar com Google. Tente de novo.");
    }
  },
  "change-email"() {
    const d = $("dialog"); d.innerHTML = `<form id="email-form" novalidate class="form"><div><h2>Corrigir e-mail</h2><p>Digite o e-mail certo. Mandamos o link de confirmação para ele.</p></div>${input("e-new", "E-mail certo", "email", "email")}<p class="err" role="alert" hidden></p><div class="actions" style="margin:0"><button type="button" class="btn sec" data-act="close-dialog">Cancelar</button><button class="btn">Enviar link</button></div></form>`; d.onclose = null; d.showModal(); $("e-new").focus();
  },
  async "check-verified"() { try { state.user = await DB.recheck(); } catch (e) { /* sem conexão */ } if (state.user.verified) toast("E-mail confirmado"); else toast("Ainda não recebemos a confirmação"); render(); },
  async "del-sub"(b) { if (!await confirmBox("Excluir este envio?", "Se já foi publicado, continua no portal.", "Excluir")) return; try { await DB.delSubmission(b.dataset.id); toast("Envio excluído"); } catch (e) { toast("Não foi possível excluir"); } render(true); },
  async "export-data"(b) { b.disabled = true; try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(await DB.myData(), null, 2)], { type: "application/json" })); a.download = "meus-dados.json"; a.click(); toast("Arquivo baixado"); } catch (e) { toast("Não foi possível baixar agora"); } b.disabled = false; },
  "delete-account"() {
    const d = $("dialog"); d.innerHTML = `<form id="delete-form" novalidate class="form"><div><h2>Excluir sua conta?</h2><p>Apagamos seu cadastro, seus envios e comentários. Não dá para desfazer.</p></div>${DB.isGoogle() ? `<p>Para confirmar, o Google vai pedir que você escolha sua conta de novo.</p><input type="hidden" id="d-pass" value="">` : input("d-pass", "Digite sua senha para confirmar", "password", "current-password")}<p class="err" role="alert" hidden></p><div class="actions" style="margin:0"><button type="button" class="btn sec" data-act="close-dialog">Cancelar</button><button class="btn danger">Excluir conta</button></div></form>`; d.onclose = null; d.showModal();
  },
  "close-dialog"() { $("dialog").close(); },
  reject(b) {
    const d = $("dialog"); d.innerHTML = `<form id="reject-form" data-id="${esc(b.dataset.id)}" novalidate class="form"><div><h2>Recusar envio?</h2><p>Não será publicado. Quem enviou vê o motivo em Minha conta.</p></div><div class="field"><label for="r-why">Motivo (opcional)</label><textarea id="r-why" rows="3" maxlength="300"></textarea></div><p class="err" role="alert" hidden></p><div class="actions" style="margin:0"><button type="button" class="btn sec" data-act="close-dialog">Cancelar</button><button class="btn danger">Recusar</button></div></form>`; d.onclose = null; d.showModal();
  },
  async days(b) { state.filters.days = +b.dataset.days; try { await DB.loadStats(state.filters.days); } catch (e) { toast("Não foi possível carregar"); } render(true); },
  async approve(b) { b.disabled = true; try { await DB.approve(b.dataset.id); toast("Comentário aprovado"); } catch (e) { toast("Não foi possível aprovar"); } render(true); },
  async "reject-comment"(b) { b.disabled = true; try { await DB.rejectComment(b.dataset.id); toast("Comentário recusado"); } catch (e) { toast("Não foi possível recusar"); } render(true); },
  async "del-my-comment"(b) { if (!await confirmBox("Excluir este comentário?", "Não dá para desfazer.", "Excluir")) return; try { await DB.delComment(b.dataset.id); toast("Comentário excluído"); } catch (e) { toast("Não foi possível excluir"); } render(true); },
  "acc-filter"(b) { state.filters.req = b.dataset.value; go("conta-solicitacoes"); },
  async "del-comment"(b) { if (!await confirmBox("Excluir comentário?", "Não dá para desfazer.", "Excluir")) return; try { await DB.delComment(b.dataset.id); toast("Comentário excluído"); } catch (e) { toast("Não foi possível excluir"); } render(true); },
  pick(b) { setImage(b.dataset.src, ""); },
};
function setImage(src, photo) { queueMicrotask(fillBar);
  state.draft.v.image = src; state.draft.v.photo = photo; $("img-prev").src = src;
  document.querySelectorAll(".gallery button").forEach((g) => g.setAttribute("aria-pressed", g.dataset.src === src)); $("preview").innerHTML = Admin.preview();
}
async function takeFile(file) { if (!file) return; const d = state.draft; try { const r = await readImage(file); if (state.draft === d) setImage(r.thumb, r.photo); } catch (e) { toast("Esse arquivo não é uma imagem válida"); } }
const fail = (form, text) => { const e = form.querySelector(".err"); e.textContent = text; e.hidden = false; };

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!e.target.closest(".pop") || e.target.closest(".menu a, .menu button:not(.theme-item)")) closeMenus();
  if (e.target === $("drawer")) return closeDrawer();
  if (b) { e.preventDefault(); actions[b.dataset.act](b); return; }
  const a = e.target.closest('a[href^="#"]'); if (a) {
    const t = a.closest("#tabs"); if (t) Drop.to([...t.children].indexOf(a));
    /* Na gaveta, a pílula escorrega até o item tocado antes de fechar. */
    if (a.matches("#drawer .side-link") && !still() && Pill.pick(a)) { closeDrawer.hold = true; setTimeout(() => { closeDrawer.hold = false; closeDrawer(); }, 340); } else closeDrawer(); if (a.hash === location.hash) scrollTo(0, 0); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeMenus(); closeDrawer(); } });
document.addEventListener("submit", async (e) => {
  const f = e.target; if (f.method === "dialog") return; e.preventDefault();
  if (f.id === "search") { state.q = $("q").value.trim(); go("busca"); }
  const btn = f.querySelector(".btn:not(.sec)"), run = async (fn, errors) => { if (btn.disabled) return false; btn.disabled = true; f.querySelector(".err").hidden = true; try { await fn(); return true; } catch (x) { fail(f, x.code === "auth/network-request-failed" ? "Sem conexão com a internet." : x.code === "auth/too-many-requests" ? "Muitas tentativas. Aguarde alguns minutos." : errors(x.code)); return false; } finally { btn.disabled = false; } };
  if (f.id === "login-form") {
    if (!await run(async () => { state.user = await DB.login($("l-email").value.trim(), $("l-pass").value, $("l-keep").checked); }, () => "E-mail ou senha incorretos.")) return;
    touch(true); toast("Você entrou"); go(isAdmin() ? (current.startsWith("painel") ? current : "painel") : current.startsWith("painel") ? "conta" : state.back || "conta"); state.back = "";
  }
  if (f.id === "signup-form") {
    const name = $("s-name").value.trim(), cpf = digits($("s-cpf").value), email = $("s-email").value.trim(), pass = $("s-pass").value;
    if (name.length < 2 || name.length > 40) return fail(f, "Informe seu nome, com até 40 letras."); if (!cpfOk(cpf)) return fail(f, "CPF inválido. Confira os números."); if (!/^\S+@\S+\.\S+$/.test(email)) return fail(f, "Confira o e-mail.");
    if (!passOk(pass)) return fail(f, "A senha precisa de pelo menos 8 caracteres, com letras e números."); if (!$("s-ok").checked) return fail(f, "Para criar a conta, confirme a idade e aceite os termos.");
    if (await run(async () => { state.user = await DB.signup(name, cpf, email, pass); }, (c) => /cpf-taken/.test(c) ? "Este CPF já está cadastrado em outra conta. Se a conta é sua, entre por ela. Se não reconhece esse cadastro, fale com a redação pelo WhatsApp." : /weak|password-does/.test(c) ? "Escolha uma senha mais forte, com letras e números." : "Não foi possível criar a conta com esses dados. Se você já tem conta, entre ou redefina a senha.")) { toast("Conta criada. Tudo pronto!"); go("conta"); }
  }
  if (f.id === "profile-form") {
    const name = $("s-name").value.trim(), cpf = digits($("s-cpf").value); if (name.length < 2) return fail(f, "Informe seu nome."); if (!cpfOk(cpf)) return fail(f, "CPF inválido. Confira os números."); if (!$("s-ok").checked) return fail(f, "Confirme a idade e aceite os termos.");
    if (await run(async () => { state.user = await DB.saveProfile(name, cpf); }, (c) => /cpf-taken/.test(c) ? "Este CPF já está cadastrado em outra conta. Se a conta é sua, entre por ela. Se não reconhece esse cadastro, fale com a redação pelo WhatsApp." : "Não foi possível salvar.")) { toast("Cadastro completo"); render(); }
  }
  if (f.id === "name-form") { const name = $("p-name").value.trim(); if (name.length < 2) return fail(f, "Informe seu nome."); if (await run(async () => { await DB.rename(name); state.user.name = name; }, () => "Não foi possível salvar.")) { toast("Nome atualizado"); render(true); } }
  if (f.id === "email-form") {
    const email = $("e-new").value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(f, "Confira o e-mail digitado.");
    if (email === state.user.email) { $("dialog").close(); return actions.resend(document.querySelector("[data-act=resend]") || document.createElement("button")); }
    if (await run(() => DB.changeEmail(email), (c) => /already|in-use/.test(c) ? "Esse e-mail já tem uma conta. Entre com ele ou use outro." : /recent-login/.test(c) ? "Por segurança, saia e entre de novo na conta antes de trocar o e-mail." : /invalid-email/.test(c) ? "Confira o e-mail digitado." : /too-many/.test(c) ? "Muitas tentativas. Espere alguns minutos." : "Não foi possível enviar agora. Tente de novo.")) { $("dialog").close(); state.mailTo = email; toast("Link enviado para o e-mail novo"); render(true); }
  }
  if (f.id === "delete-form") { if (await run(() => DB.deleteAccount($("d-pass").value), (c) => /credential|password/.test(c) ? "Senha incorreta." : "Não foi possível excluir agora. Tente de novo.")) { $("dialog").close(); state.user = null; DB.forgetPrivate(); toast("Conta excluída"); go("inicio"); } }
  if (f.id === "reject-form") { if (await run(() => DB.reject(f.dataset.id, $("r-why").value.trim()), () => "Não foi possível recusar.")) { $("dialog").close(); state.draft = null; toast("Envio recusado"); go("painel-enviadas"); } }
  if (f.id === "comment-form") {
    const text = $("c-text").value.trim(); if (!text) return fail(f, "Escreva o comentário.");
    if (await run(() => DB.addComment({ id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), newsId: f.dataset.id, name: state.user.name, text, createdAt: Date.now(), approved: false }, state.user.uid), (c) => c === "permission-denied" ? "Espere alguns segundos entre um comentário e outro." : "Não foi possível enviar o comentário.")) { f.reset(); toast("Comentário enviado para aprovação"); }
  }
  if (f.id === "editor") state.draft.reader ? Reader.send() : Admin.save(e.submitter?.dataset.status || "publicado");
});
document.addEventListener("input", (e) => { const t = e.target; if (t.id === "s-cpf") { t.value = maskCpf(t.value); return; } if (t.id === "q") { state.q = t.value; return; } if (t.form?.id !== "editor" || !t.name) return; t.removeAttribute("aria-invalid"); state.draft.v[t.name] = t.type === "checkbox" ? t.checked : t.value; $("preview").innerHTML = Admin.preview(); });
document.addEventListener("change", (e) => { if (e.target.id === "f-file") takeFile(e.target.files[0]); });
["dragover", "dragleave", "drop"].forEach((t) => document.addEventListener(t, (e) => { const d = e.target.closest?.("#drop"); if (!d) return; e.preventDefault(); d.classList.toggle("over", t === "dragover"); if (t === "drop") takeFile(e.dataTransfer.files[0]); }));
addEventListener("hashchange", () => render());

/* Fase de lançamento: faixa no topo e, na primeira visita, uma janela convidando para o cadastro. */
const Launch = {
  key: "cc-launch-seen",
  bar() {
    let off = false; try { off = !!localStorage.getItem("cc-launch-bar"); } catch (e) { /* sem armazenamento */ }
    const el = $("launch"); if (off) { el.hidden = true; return; }
    el.innerHTML = `<div class="wrap"><span><b>Estamos começando!</b> <span class="l-long">Cadastrando moradores, comércios e serviços de ${esc(SITE.city)}; em breve, divulgação para todos.</span><span class="l-short">Cadastrando a cidade.</span></span><button data-act="launch">Saiba mais</button><button class="lx" data-act="launch-hide" aria-label="Fechar aviso">${icon("x", 16)}</button></div>`; el.hidden = false;
  },
  open() {
    const d = $("dialog"); if (d.open) return;
    d.innerHTML = `<div class="hello">${CACA("h")}<h2>Estamos começando!</h2><p>A <b>${esc(SITE.name)}</b> está na fase de implantação. Estamos cadastrando moradores, comércios e serviços de ${esc(SITE.city)}, e em breve vamos divulgar para toda a população.</p><p>Crie sua conta grátis e saia na frente: publique notícias, eventos, vagas e classificados.</p>
      <div class="actions">${state.user ? "" : `<a class="btn cta" href="#cadastro">Criar minha conta grátis</a>`}<button class="btn sec" data-act="close-dialog">Entendi</button></div></div>`;
    d.onclose = null; d.showModal();
    try { localStorage.setItem(Launch.key, "1"); } catch (e) { /* sem armazenamento */ }
  },
  /* Só mostra sozinha uma vez, para quem ainda não tem conta, depois que a página inicial aparece. */
  auto() { let seen = true; try { seen = !!localStorage.getItem(Launch.key); } catch (e) { /* sem armazenamento */ } if (!seen && !state.user && (location.hash.slice(1) || "inicio") === "inicio") setTimeout(() => { if (!state.user && !$("dialog").open) Launch.open(); }, 1800); },
};

addEventListener("hashchange", () => { const d = $("dialog"); if (d.open && d.querySelector(".hello")) d.close(); });
/* Carrossel do topo: passa sozinho a cada 6 s; para quando a pessoa mexe, passa o mouse ou a aba fica escondida. */
setInterval(() => {
  const t = document.querySelector(".hb-track"); if (!t || document.hidden || still() || t.matches(":hover") || Date.now() - (+t.dataset.hold || 0) < 12000 || t.offsetParent === null) return;
  const n = t.children.length, i = Math.round(t.scrollLeft / t.clientWidth); if (n > 1) t.scrollTo({ left: t.clientWidth * ((i + 1) % n), behavior: "smooth" });
}, 6000);
document.addEventListener("scroll", (e) => { const t = e.target; if (!t.classList?.contains("hb-track")) return; const i = Math.round(t.scrollLeft / t.clientWidth); t.parentElement.querySelectorAll(".hb-dots button").forEach((d, k) => { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); }, { capture: true, passive: true });
document.addEventListener("touchstart", (e) => { const t = e.target.closest?.(".hb-track"); if (t) t.dataset.hold = Date.now(); }, { passive: true });

/* Quem está na tela de confirmação não precisa tocar em nada: o portal confere sozinho se o link foi aberto. */
async function verifyPoll() {
  if (verifyPoll.busy || !state.user || state.user.verified || state.user.admin || document.hidden || !document.querySelector("[data-verify-wait]")) return;
  verifyPoll.busy = true;
  try { state.user = await DB.recheck(); if (state.user.verified) { state.mailTo = ""; toast("E-mail confirmado. Tudo pronto!"); render(true); } }
  catch (e) { if (/user-token-expired|user-not-found|invalid-user-token/.test(e.code || "")) { await DB.logout().catch(() => {}); state.user = null; DB.forgetPrivate(); toast("E-mail trocado e confirmado. Entre de novo com o e-mail novo."); go("entrar"); } }
  finally { verifyPoll.busy = false; }
}
setInterval(verifyPoll, 4000); document.addEventListener("visibilitychange", verifyPoll);

/* Administrador sai sozinho depois de 1 hora sem uso, mesmo que feche o navegador. */
const IDLE = 36e5;
function touch(force) { const t = Date.now(); if (force || t - (touch.at || 0) > 3e4) { touch.at = t; store.set("cc-active", t); } }
const idle = () => Date.now() - (+store.get("cc-active") || 0) > IDLE;
["pointerdown", "keydown"].forEach((t) => addEventListener(t, () => { if (isAdmin() && !idle()) touch(); }));
setInterval(() => { if (isAdmin() && idle()) actions.logout(); }, 3e4);

(async () => {
  await DB.open((user, first) => { const left = state.user && !user; state.user = user; if (!first && left) { DB.forgetPrivate(); state.draft = null; render(); } });
  if (isAdmin() && idle()) { await DB.logout(); state.user = null; }
  render(); Launch.bar(); Launch.auto();
  /* Conta uma visita por sessão. Administradores não contam. */
  try { if (DB.ready() && !isAdmin() && !sessionStorage.getItem("cc-visit")) { sessionStorage.setItem("cc-visit", "1"); DB.hit(["visits", matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop"]); } } catch (e) { /* sem armazenamento */ }
})();
$("totop").innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="p" cx="24" cy="24" r="21" pathLength="1"/></svg>${icon("up", 20)}`;
document.addEventListener("input", (e) => { if (e.target.id === "util-q") utilFilter(); if (e.target.closest("#editor")) fillBar(); });
document.addEventListener("change", (e) => { if (e.target.closest("#editor")) fillBar(); });
