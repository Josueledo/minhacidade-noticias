/* Estado, rotas (#nome) e eventos. */
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } } };
const state = { user: null, q: "", limit: 9, filters: {}, draft: null, seen: +store.get("mc-seen") || Date.now() - 4 * 36e5 };
const $ = (id) => document.getElementById(id);
let current = "";

function go(hash) { if (location.hash.slice(1) === hash) render(); else location.hash = hash; }
function toast(text) { $("toast").innerHTML = icon("check", 18) + esc(text); $("toast").hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $("toast").hidden = true; }, 3000); }
function closeMenus() { document.querySelectorAll(".menu").forEach((m) => { m.hidden = true; }); document.querySelectorAll("[data-menu]").forEach((b) => b.setAttribute("aria-expanded", "false")); }
function closeDrawer() { $("drawer").hidden = true; document.body.style.overflow = ""; }
function confirmBox(title, text, action) {
  const d = $("dialog"); d.innerHTML = `<form method="dialog"><h2>${title}</h2><p>${text}</p><div class="actions"><button class="btn sec" value="no">Cancelar</button><button class="btn danger" value="yes">${action}</button></div></form>`;
  d.returnValue = "no"; d.showModal(); return new Promise((ok) => { d.onclose = () => ok(d.returnValue === "yes"); });
}

function resolve(hash) {
  const [name, ...r] = hash.split("-"), arg = r.join("-");
  if (name === "painel") {
    if (!state.user) return Pages.entrar();
    const type = SCHEMA[r[0]] ? r[0] : "news", id = r.slice(1).join("-");
    if (r[0] === "comments") return { layout: "admin", title: "Comentários", left: Admin.side("comments"), html: Admin.comments() };
    return { layout: "admin", title: "Painel", left: Admin.side(type), html: id ? Admin.editor(type, id) : Admin.list(type) };
  }
  return Object.hasOwn(Pages, name) ? Pages[name](arg) : Pages.inicio();
}

/* Busca no banco o que a tela precisa e depois desenha. Se o usuário trocar de tela no meio, vale a última. */
let turn = 0;
async function render(keepScroll) {
  const mine = ++turn, [name, ...r] = (location.hash.slice(1) || "inicio").split("-"), arg = r.join("-"), admin = !!state.user;
  if (admin && name === "painel" && arg === "comments" && current !== "painel-comments") DB.refreshPending();
  if (!DB.ready()) return message("Portal em configuração", "O banco de dados ainda não foi conectado. Volte em breve.");
  if (!DB.isReady(name, arg, admin)) {
    if ($("main")) $("main").style.opacity = .5; else message("Carregando notícias", "Só um instante.");
    try { await DB.prepare(name, arg, admin); } catch (e) { console.error(e); if (mine === turn) message("Não foi possível carregar", "Confira sua internet e tente de novo.", `<button class="btn" data-act="retry">Tentar de novo</button>`); return; }
  } else if (["noticia", "anuncio", "evento", "classificado"].includes(name)) { try { await DB.prepare(name, arg, admin); } catch (e) { /* mostra o que já está em memória */ } }
  if (mine === turn) draw(keepScroll);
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
  if (n && n.status !== "rascunho" && !state.user && !viewed.has(id)) { viewed.add(id); DB.view(id); }
}

function draw(keepScroll) {
  const hash = location.hash.slice(1) || "inicio", changed = hash !== current;
  if (changed) { state.limit = 9; if (hash !== "busca" && current) state.q = ""; if (state.draft && hash !== `painel-${state.draft.type}-${state.draft.id}`) state.draft = null; }
  current = hash;
  if (hash === "entrar" && state.user) return go("painel");
  const p = resolve(hash), layout = p.layout || "";
  $("header").innerHTML = Shell.header(); $("nav").innerHTML = Shell.nav(p.nav);
  $("layout").className = `wrap layout ${layout}`;
  $("layout").innerHTML = (layout === "single" ? "" : p.left || Shell.left(p.side)) + `<main class="main" id="main" tabindex="-1" style="outline:0">${p.html}</main>` + (layout ? "" : Shell.right());
  $("drawer").dataset.nav = p.nav || "";
  document.title = p.title ? `${p.title} | MinhaCidade Notícias` : "MinhaCidade Notícias";
  closeDrawer();
  if (changed && keepScroll !== true) scrollTo(0, 0);
  document.querySelectorAll(".side").forEach((s) => sideWatch.observe(s));
  afterDraw(hash);
}
/* Colunas laterais mais altas que a tela param no fim, não no topo. */
const sideWatch = new ResizeObserver((es) => es.forEach(({ target: s }) => s.style.setProperty("--side-top", `${Math.min(110, innerHeight - s.offsetHeight - 24)}px`)));
addEventListener("resize", () => document.querySelectorAll(".side").forEach((s) => s.style.setProperty("--side-top", `${Math.min(110, innerHeight - s.offsetHeight - 24)}px`)));

const actions = {
  menu(b) { const m = $(b.dataset.menu), open = m.hidden; closeMenus(); m.hidden = !open; b.setAttribute("aria-expanded", open); if (open && b.dataset.menu === "notif") { state.seen = Date.now(); store.set("mc-seen", state.seen); b.querySelector(".dot")?.remove(); } },
  drawer() { $("drawer").innerHTML = Shell.drawer($("drawer").dataset.nav); $("drawer").hidden = false; document.body.style.overflow = "hidden"; $("drawer").querySelector("[data-act=drawer-close]").focus(); },
  "drawer-close": closeDrawer,
  "search-toggle"() { $("search").classList.toggle("open"); if ($("search").classList.contains("open")) $("q").focus(); },
  async more(b) { state.limit += 8; if (DB.hasMore()) { b.disabled = true; try { await DB.loadMore(); } catch (e) { toast("Não foi possível carregar mais"); } } render(true); },
  retry() { render(); },
  filter(b) { const { key, value } = b.dataset; if (key === "cat") return go(value === "Todas" ? "noticias" : `noticias-${catSlug(value)}`); state.filters[key] = value; render(true); },
  async share(b) {
    const n = DB.get("news", b.dataset.id), local = /^(https?:)/.test(location.protocol) && !/claude/.test(location.hostname);
    const text = `${n.title}\n${n.description}\nMinhaCidade Notícias${local ? `\n${location.href.split("#")[0]}#noticia-${n.id}` : ""}`;
    try { await navigator.clipboard.writeText(text); toast("Notícia copiada para compartilhar"); }
    catch (e) { const d = $("dialog"); d.innerHTML = `<form method="dialog"><h2>Compartilhar notícia</h2><p style="white-space:pre-line;user-select:all">${esc(text)}</p><div class="actions"><button class="btn">Fechar</button></div></form>`; d.onclose = null; d.showModal(); }
  },
  "demo-login"() { $("l-email").value = DEMO_USER.email; $("l-pass").value = DEMO_USER.password; },
  async logout() { await DB.logout().catch(() => {}); DB.forgetPrivate(); state.user = null; state.draft = null; toast("Você saiu do painel"); go("inicio"); },
  async "reset-pass"() {
    const email = $("l-email").value.trim(); if (!email) return fail($("login-form"), "Digite seu e-mail e toque de novo em “Esqueci minha senha”.");
    try { await DB.resetPassword(email); toast("Se o e-mail estiver cadastrado, o link chega em instantes"); } catch (e) { fail($("login-form"), "Não foi possível enviar. Confira o e-mail digitado."); }
  },
  async del(b) {
    const { store: s, id } = b.dataset, x = DB.get(s, id), name = `“${esc(x[SCHEMA[s].name])}”`;
    if (!await confirmBox("Excluir publicação?", `Você vai remover ${name}. Não dá para desfazer.`, "Excluir")) return;
    try { await DB.del(s, id); toast("Excluído"); } catch (e) { toast("Não foi possível excluir"); }
    render(true);
  },
  async approve(b) { b.disabled = true; try { await DB.approve(b.dataset.id); toast("Comentário aprovado"); } catch (e) { toast("Não foi possível aprovar"); } render(true); },
  async "del-comment"(b) { if (!await confirmBox("Excluir comentário?", "Não dá para desfazer.", "Excluir")) return; try { await DB.delComment(b.dataset.id); toast("Comentário excluído"); } catch (e) { toast("Não foi possível excluir"); } render(true); },
  async reset() { if (await confirmBox("Restaurar a demonstração?", "Tudo o que você publicou ou editou será apagado e os dados de exemplo voltam.", "Restaurar")) { await DB.reset().catch(() => {}); state.draft = null; toast("Dados de exemplo restaurados"); go("painel"); } },
  pick(b) { setImage(b.dataset.src, ""); },
};
function setImage(src, photo) {
  state.draft.v.image = src; state.draft.v.photo = photo; $("img-prev").src = src;
  document.querySelectorAll(".gallery button").forEach((g) => g.setAttribute("aria-pressed", g.dataset.src === src)); $("preview").innerHTML = Admin.preview();
}
async function takeFile(file) { if (!file) return; const d = state.draft; try { const r = await readImage(file); if (state.draft === d) setImage(r.thumb, r.photo); } catch (e) { toast("Esse arquivo não é uma imagem válida"); } }
const fail = (form, text) => { const e = form.querySelector(".err"); e.textContent = text; e.hidden = false; };

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!e.target.closest(".pop") || e.target.closest(".menu a, .menu button")) closeMenus();
  if (e.target === $("drawer")) return closeDrawer();
  if (b) { e.preventDefault(); actions[b.dataset.act](b); return; }
  const a = e.target.closest('a[href^="#"]'); if (a) { closeDrawer(); if (a.hash === location.hash) scrollTo(0, 0); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeMenus(); closeDrawer(); } });
document.addEventListener("submit", async (e) => {
  const f = e.target; if (f.method === "dialog") return; e.preventDefault();
  if (f.id === "search") { state.q = $("q").value.trim(); go("busca"); }
  if (f.id === "login-form") {
    const btn = f.querySelector(".btn"); if (btn.disabled) return; btn.disabled = true;
    try { state.user = await DB.login($("l-email").value.trim(), $("l-pass").value); }
    catch (x) {
      btn.disabled = false;
      return fail(f, x.code === "not-admin" ? `Este usuário ainda não pode publicar. Cadastre o UID ${x.uid} na coleção "admins" do Firestore.` : x.code === "auth/network-request-failed" ? "Sem conexão com a internet." : x.code === "auth/too-many-requests" ? "Muitas tentativas. Aguarde alguns minutos." : x.code === "auth/operation-not-allowed" || x.code === "auth/configuration-not-found" ? "O login por e-mail e senha ainda não foi ativado no Firebase." : "E-mail ou senha incorretos.");
    }
    toast("Bem-vindo ao painel"); go(current.startsWith("painel") ? current : "painel");
  }
  if (f.id === "comment-form") {
    const name = $("c-name").value.trim(), text = $("c-text").value.trim(); if (!name || !text) return fail(f, "Informe seu nome e escreva o comentário.");
    try { await DB.addComment({ id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), newsId: f.dataset.id, name, text, createdAt: Date.now(), approved: false }); f.reset(); f.querySelector(".err").hidden = true; toast("Comentário enviado para aprovação"); } catch (x) { fail(f, "Não foi possível salvar o comentário."); }
  }
  if (f.id === "editor") Admin.save(e.submitter?.dataset.status || "publicado");
});
document.addEventListener("input", (e) => { const t = e.target; if (t.id === "q") { state.q = t.value; return; } if (t.form?.id !== "editor" || !t.name) return; t.removeAttribute("aria-invalid"); state.draft.v[t.name] = t.type === "checkbox" ? t.checked : t.value; $("preview").innerHTML = Admin.preview(); });
document.addEventListener("change", (e) => { if (e.target.id === "f-file") takeFile(e.target.files[0]); });
["dragover", "dragleave", "drop"].forEach((t) => document.addEventListener(t, (e) => { const d = e.target.closest?.("#drop"); if (!d) return; e.preventDefault(); d.classList.toggle("over", t === "dragover"); if (t === "drop") takeFile(e.dataTransfer.files[0]); }));
addEventListener("hashchange", () => render());

/* Mantém busca, comentário e rascunho em edição quando a página recebe uma nova versão. */
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ q: state.q, draft: state.draft, c: $("c-text") && [current, $("c-name").value, $("c-text").value] }));
async function start(data = {}) {
  message("Carregando notícias", "Só um instante.");
  await DB.open((user, first) => { const left = state.user && !user; state.user = user; if (!first && left) { DB.forgetPrivate(); state.draft = null; render(); } });
  state.q = data.q || ""; if (data.draft) { state.draft = data.draft; current = `painel-${data.draft.type}-${data.draft.id}`; }
  render(); if (data.c && data.c[0] === current && $("c-text")) { $("c-name").value = data.c[1]; $("c-text").value = data.c[2]; }
}
hot?.ready ? hot.ready((d) => start(d || {})) : start(hot?.data || {});
