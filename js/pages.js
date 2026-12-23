/* Páginas do portal. Cada função devolve { html, nav, layout }. */
const isAdmin = () => !!state.user?.admin;
const live = (s) => DB.all(s).filter((x) => x.status !== "rascunho");
const byDate = (a, b) => b.createdAt - a.createdAt;
const getNews = () => live("news").sort(byDate);
const getAds = () => live("ads").sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
const getEvents = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return live("events").filter((e) => localDate(e.date) >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); };
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const catSlug = (s) => norm(s).replace(/[^a-z]+/g, "-");
const backLink = (href, text) => `<a class="back" href="#${href}">${icon("left", 18)}${text}</a>`;
const notFound = (href) => ({ html: UI.empty("Conteúdo não encontrado", "Ele pode ter sido removido ou ainda não foi publicado.", `<a class="btn" href="#${href}">Voltar</a>`), nav: href });

/* Utilidade Pública: dados em UTILITY (config.js). */
const tel = (n) => /^\d{2,3}$/.test(n) ? `tel:${n}` : `tel:+55${n.replace(/\D/g, "")}`;
const phoneLink = (n, cls = "") => `<a class="phone ${cls}" href="${tel(n)}">${cls === "big" ? icon("phone", 16) : ""}${n}</a>`;
const utilidade = () => { const u = UTILITY, p = u.police, f = u.pharmacy;
  return `<section class="util" aria-labelledby="util-t" data-cat="utilidade">
  <header class="util-head"><div><span class="kicker">Serviço ao cidadão · ${SITE.city} · MG</span><h2 id="util-t">Contatos e serviços</h2></div><a href="#noticias-cidade">Ver avisos da cidade ${icon("right", 14)}</a></header>
  <div class="util-tools"><label class="util-find">${icon("search", 18)}<span class="sr">Procurar telefone ou serviço</span><input id="util-q" type="search" placeholder="Procurar: farmácia, SAMU, ônibus..." autocomplete="off"></label>
    <div class="seg util-seg" role="group" aria-label="Tipo de serviço">${[["", "Tudo", "grid"], ["policia", "Polícia", "shield"], ["farmacia", "Farmácias", "cross"], ["telefone", "Telefones", "phone"], ["onibus", "Ônibus", "bus"]].map(([v, t, i]) => `<button type="button" data-act="util" data-value="${v}" aria-pressed="${!v}">${icon(i, 16)}${t}</button>`).join("")}</div></div>
  <div class="police" data-seg="policia"><div><span class="kicker">${icon("shield", 14)}Segurança pública · Polícia Militar de Minas Gerais (PMMG)</span><h3>${p.title}</h3><p>${p.text}</p></div>
    <div class="police-btns">${p.buttons.map(([l, n, t]) => `<a class="pbtn ${t}" href="${tel(n)}"><small>${l}</small><b>${n}</b></a>`).join("")}</div></div>
  <div class="util-grid">
    <section class="util-col" data-seg="farmacia"><h3 class="util-title">${UI.catIcon("utilidade", 16, "sm", "cross")}Farmácia em Destaque / Plantão</h3>
      <div class="pharm"><span class="note">${f.note}</span><h4>${f.name}</h4><p>${icon("pin", 16)}${f.address}</p><p>${icon("clock", 16)}${f.schedule}</p>${phoneLink(f.phone, "big")}</div>
      <h4 class="util-sub">Farmácias no centro de ${SITE.city}</h4>${f.list.map(([n, a, t]) => `<div class="util-row"><span><b>${n}</b><small>${a}</small></span>${phoneLink(t)}</div>`).join("")}</section>
    <section class="util-col" data-seg="telefone"><h3 class="util-title">${UI.catIcon("utilidade", 16, "sm", "phone")}Telefones úteis — ${SITE.city} - MG</h3>
      ${u.phones.map(([n, d, t]) => `<div class="util-row"><span><b>${n}</b><small>${d}</small></span>${phoneLink(t)}</div>`).join("")}</section>
    <section class="util-col" data-seg="onibus"><h3 class="util-title">${UI.catIcon("utilidade", 16, "sm", "bus")}Rodoviária e ônibus</h3>
      ${u.buses.map(([r, c, h]) => `<div class="bus"><b>${r}</b><small>${c}</small><span>${h}</span></div>`).join("")}
      <div class="bus"><b>${u.station[0]}</b><small>${u.station[1]}</small></div></section>
  </div><p class="util-none" role="status" hidden>Nada encontrado. Tente outra palavra.</p></section>`;
};

/* Filtra a página de Utilidade Pública enquanto a pessoa digita ou troca o tipo de serviço. */
function utilFilter() {
  const box = document.querySelector(".util"); if (!box) return; const words = norm($("util-q").value).split(/\s+/).filter(Boolean), seg = box.querySelector(".util-seg [aria-pressed=true]").dataset.value;
  const has = (e) => words.every((w) => norm(e.textContent).includes(w)); let any = false;
  box.querySelectorAll("[data-seg]").forEach((s) => {
    let on = !seg || s.dataset.seg === seg; const own = words.length && has(s.querySelector("h3")), items = s.querySelectorAll(".pharm, .util-row, .bus");
    if (items.length) { let left = 0; items.forEach((i) => { const ok = !words.length || own || has(i); i.hidden = !ok; left += ok; }); const sub = s.querySelector(".util-sub"); if (sub) sub.hidden = ![...s.querySelectorAll(".util-row")].some((r) => !r.hidden); on = on && left > 0; } else on = on && (!words.length || has(s));
    s.hidden = !on; any = any || on;
  });
  box.classList.toggle("one", !!seg); box.querySelector(".util-none").hidden = any;
}
const newsView = () => store.get("mc-view") === "grade" ? "grade" : "lista";
const viewSwitch = () => `<div class="seg icons" role="group" aria-label="Modo de exibição">${[["lista", "rows", "Ver em lista"], ["grade", "grid", "Ver em grade"]].map(([v, i, t]) => `<button data-act="view" data-value="${v}" aria-pressed="${newsView() === v}" aria-label="${t}">${icon(i, 18)}</button>`).join("")}</div>`;
const readTime = (t) => `${Math.max(1, Math.round(String(t || "").split(/\s+/).length / 200))} min de leitura`;
const priceOf = (p) => { const n = parseFloat(String(p).replace(/[^\d,]/g, "").replace(",", ".")); return isNaN(n) ? Infinity : n; };
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/* Calendário em faixa: de hoje até o último evento (mínimo de 2 semanas, máximo de 2 meses). */
function dayStrip(list, day) {
  const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.min(60, Math.max(14, Math.round((localDate(list[list.length - 1].date) - t) / 864e5) + 1));
  return `<div class="days" role="group" aria-label="Escolher dia">${Array.from({ length: n }, (_, i) => { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i), iso = isoDay(d), c = list.filter((e) => e.date === iso).length;
    return `<button data-act="filter" data-key="evd" data-value="${iso}" aria-pressed="${iso === day}" ${c ? "" : "disabled"} aria-label="${eventDate(iso)}, ${plural(c, "evento", "eventos")}"><small>${i ? d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "") : "hoje"}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</small>${c ? `<i>${"<u></u>".repeat(Math.min(3, c))}</i>` : ""}</button>`; }).join("")}</div>`;
}

const Pages = {
  inicio() {
    const all = getNews(), hero = all.find((n) => n.featured) || all[0];
    if (!hero) return { nav: "inicio", html: UI.empty("Nenhuma notícia publicada", "As próximas notícias aparecem aqui.") };
    const rest = all.filter((n) => n !== hero);
    return { nav: "inicio", layout: "single home", html: `<div class="d-only">${Home.desktop(hero, rest)}</div><div class="m-only">${Home.mobile(hero, rest)}</div>` };
  },
  noticias(cat) {
    const names = CATEGORIES.map((c) => c.name), active = names.find((n) => catSlug(n) === cat) || "Todas";
    const list = getNews().filter((n) => active === "Todas" || n.category === active);
    return { nav: "noticias", side: active, html: UI.pageHead("Notícias", `O que acontece em ${SITE.city}, bairro a bairro.`, viewSwitch(), "noticias") + UI.chips("cat", ["Todas", ...names], active, "noticias") +
      (list.length ? `<div id="news-list" class="view-${newsView()}">${UI.feed(list.slice(0, state.limit), getAds())}</div>` + moreButton(list.length) : UI.empty(`Nada publicado em ${esc(active)}`, "Escolha outra editoria para continuar lendo.")) };
  },
  noticia(id) {
    const n = DB.get("news", id); if (!n || (n.status === "rascunho" && !isAdmin())) return notFound("noticias");
    const cs = DB.all("comments").filter((c) => c.newsId === id && c.approved).sort(byDate), rel = getNews().filter((x) => x.id !== id).sort((a, b) => (b.category === n.category) - (a.category === n.category) || byDate(a, b)).slice(0, 2);
    return { nav: "noticias", side: n.category, title: n.title, html: `${backLink("noticias", "Notícias")}<article class="card article" data-cat="${catKey(n.category)}">${UI.badge(n.category, "solid", n.category)} ${n.status === "rascunho" ? UI.badge("Rascunho", "draft") : ""}
      <h1>${esc(n.title)}</h1><p class="lead">${esc(n.description)}</p><div class="bar"><div class="meta"><span>Por ${esc(n.author)}</span>${n.fromReader ? UI.badge("Enviado por leitor") : ""}<span>${icon("clock", 15)}${fullDate(n.createdAt)}</span><span>${icon("news", 15)}${readTime(n.body)}</span></div>
      <div class="actions">${isAdmin() ? `<a class="btn sec sm" href="#painel-news-${esc(id)}">${icon("edit", 16)}Editar</a>` : ""}<button class="btn sec sm" data-act="share" data-id="${esc(id)}">${icon("share", 16)}Compartilhar</button></div></div>
      ${UI.cover(n)}<div class="text">${paragraphs(n.body)}</div></article>
      <section class="card comments"><h2>${plural(cs.length, "comentário", "comentários")}</h2>
      ${commentForm(id)}
      ${cs.map((c) => `<div class="comment"><span class="avatar">${esc(initials(c.name))}</span><div><b>${esc(c.name)}</b> · ${timeAgo(c.createdAt)}<p>${esc(c.text)}</p></div>${isAdmin() ? `<button class="icon-btn" data-act="del-comment" data-id="${esc(c.id)}" aria-label="Excluir comentário de ${esc(c.name)}">${icon("trash", 18)}</button>` : ""}</div>`).join("")}</section>
      <div class="section-head"><h2>Leia também</h2></div><div class="feed">${rel.map(UI.newsCard).join("")}</div>` };
  },
  anuncio(id) {
    const a = DB.get("ads", id); if (!a || (a.status === "rascunho" && !isAdmin())) return notFound("inicio");
    return { title: a.headline, html: `${backLink("inicio", "Início")}<article class="card article" data-cat="publicidade"><div class="biz">${UI.logo(a, "lg")}<b>${esc(a.business)}</b>${UI.badge("Patrocinado", "", "publicidade")}</div><h1>${esc(a.headline)}</h1><p class="lead">${esc(a.description)}</p>${UI.cover(a)}<div class="text">${paragraphs(a.body)}</div>
      ${UI.facts([["Telefone", a.phone], ["Endereço", a.address]])}<p style="font-size:var(--fs-sm)">Conteúdo pago, produzido pelo anunciante. Não representa a opinião do ${SITE.name}.</p></article>` };
  },
  eventos() {
    const list = getEvents(), f = state.filters.ev || "Todos", day = list.some((e) => e.date === state.filters.evd) ? state.filters.evd : "", hit = list.filter((e) => (f === "Todos" || e.category === f) && (!day || e.date === day));
    return { nav: "eventos", html: UI.pageHead("Eventos", `Agenda de ${SITE.city} para os próximos dias.`, "", "eventos") + (list.length ? dayStrip(list, day) : "") + (list.length ? UI.chips("ev", ["Todos", ...new Set(list.map((e) => e.category))], f, "eventos") : "") +
      (hit.map(UI.eventCard).join("") || (list.length ? UI.empty("Nada com esses filtros", "Escolha outro dia ou outro tipo de evento.", `<button class="btn sec" data-act="ev-clear">Ver todos os eventos</button>`) : UI.empty("Nenhum evento previsto", "Assim que a agenda for atualizada, os eventos aparecem aqui."))) + UI.promo("evento", "wide") };
  },
  evento(id) {
    const e = DB.get("events", id); if (!e || (e.status === "rascunho" && !isAdmin())) return notFound("eventos");
    return { nav: "eventos", title: e.title, html: `${backLink("eventos", "Eventos")}<article class="card article" data-cat="eventos">${UI.badge(e.category, "solid", "eventos")}<h1>${esc(e.title)}</h1>${UI.cover(e)}<div class="text">${paragraphs(e.description)}</div>${UI.facts([["Data", eventDate(e.date)], ["Horário", e.time], ["Local", e.place], ["Entrada", e.price]])}</article>` };
  },
  utilidade() {
    const list = getNews().filter((n) => n.category === "Comunidade");
    return { nav: "utilidade", title: "Utilidade Pública", html: UI.pageHead("Utilidade Pública", `Telefones, plantões e serviços úteis em ${SITE.city}.`, "", "utilidade") + utilidade() +
      `<div class="section-head"><h2>Histórias da comunidade</h2></div>` + (list.length ? UI.feed(list, getAds()) : UI.empty("Nenhuma história publicada", "As notícias da editoria Comunidade aparecem aqui.")) };
  },
  classificados() {
    const f = state.filters.cl || "Todos", cheap = state.filters.sort === "preco", fav = Fav.all(), all = live("classifieds").sort(byDate);
    const list = all.filter((c) => f === "Todos" || (f === "Salvos" ? fav.includes(c.id) : c.type === f)); if (cheap) list.sort((a, b) => priceOf(a.price) - priceOf(b.price));
    const sort = `<div class="seg" role="group" aria-label="Ordenar">${[["", "Mais recentes"], ["preco", "Menor preço"]].map(([v, t]) => `<button data-act="filter" data-key="sort" data-value="${v}" aria-pressed="${cheap === !!v}">${t}</button>`).join("")}</div>`;
    return { nav: "classificados", html: UI.pageHead("Classificados", "Compra e venda entre moradores da cidade.", "", "classificados") + (all.length ? `<div class="tools-row">${UI.chips("cl", ["Todos", "Salvos", ...new Set(all.map((c) => c.type))], f, "classificados")}${sort}</div>` : "") +
      (list.length ? `<div class="grid">${list.map(UI.classifiedCard).join("")}</div>` : f === "Salvos" ? UI.empty("Você ainda não salvou nada", "Toque no coração de um anúncio para guardar aqui, neste aparelho.") : UI.empty("Nenhum anúncio no momento", "Novos classificados aparecem aqui.")) + UI.promo("classificado", "wide") };
  },
  classificado(id) {
    const c = DB.get("classifieds", id); if (!c || (c.status === "rascunho" && !isAdmin())) return notFound("classificados");
    return { nav: "classificados", title: c.title, html: `${backLink("classificados", "Classificados")}<article class="card article" data-cat="classificados">${UI.badge(c.type, "solid", "classificados")}<h1>${esc(c.title)}</h1><span class="price" style="font-size:var(--fs-2xl)">${esc(c.price)}</span>${UI.cover(c)}<div class="text">${paragraphs(c.description)}</div>${UI.facts([["Bairro", c.neighborhood], ["Contato", c.contact], ["Publicado", timeAgo(c.createdAt)]])}</article>` };
  },
  empregos() {
    const f = state.filters.jb || "Todas", list = live("jobs").sort(byDate);
    return { nav: "empregos", html: UI.pageHead("Empregos", `${plural(list.length, "vaga aberta", "vagas abertas")} em ${SITE.city}.${list.length ? " Toque numa vaga para ver os detalhes." : ""}`, "", "empregos") + (list.length ? UI.chips("jb", ["Todas", ...new Set(list.map((j) => j.type))], f, "empregos") : "") +
      (list.filter((j) => f === "Todas" || j.type === f).map((j, i) => UI.jobCard(j, i === 0)).join("") || UI.empty("Nenhuma vaga aberta", "Novas vagas aparecem aqui.")) + UI.promo("vaga", "wide") };
  },
  busca() {
    const q = norm(state.q).trim(), words = q.split(/\s+/).filter(Boolean), hit = (...f) => words.length && words.every((w) => norm(f.join(" ")).includes(w));
    const groups = [["Notícias", getNews().filter((n) => hit(n.title, n.description, n.body, n.category)), (l) => `<div class="feed">${l.map(UI.newsCard).join("")}</div>`],
      ["Eventos", getEvents().filter((e) => hit(e.title, e.description, e.place, e.category)), (l) => l.map(UI.eventCard).join("")],
      ["Classificados", live("classifieds").filter((c) => hit(c.title, c.description, c.type)), (l) => `<div class="grid">${l.map(UI.classifiedCard).join("")}</div>`],
      ["Empregos", live("jobs").filter((j) => hit(j.title, j.description, j.company)), (l) => l.map(UI.jobCard).join("")]].filter((g) => g[1].length);
    const total = groups.reduce((s, g) => s + g[1].length, 0);
    return { html: UI.pageHead("Busca", q ? `${plural(total, "resultado", "resultados")} para “${esc(state.q)}”` : "Digite um assunto no campo de busca.") +
      (groups.map(([t, l, r]) => `<div class="section-head"><h2>${t}</h2></div>${r(l)}`).join("") || (q ? UI.empty("Nada encontrado", "Confira a grafia ou tente uma palavra mais geral.") : "")) };
  },
  sobre: () => ({ nav: "mais", html: UI.pageHead("Sobre o portal", "") + `<article class="card article"><div class="prose" style="margin:0"><p class="lead">O ${SITE.name} cobre o que muda a vida de quem mora em ${SITE.city}: trânsito, saúde, escola, cultura e economia dos bairros.</p>
    <h2>Como trabalhamos</h2><p>A redação publica as notícias e revisa tudo o que os leitores enviam. Nenhuma notícia ou comentário de leitor aparece sem aprovação, e o que veio de leitor é identificado.</p><h2>Conteúdo patrocinado</h2><p>Anúncios aparecem sempre com o selo ${UI.badge("Patrocinado", "", "publicidade")} e nunca são apresentados como notícia.</p>
    ${contact("Fale com a redação", SITE.newsroomEmail, SITE.newsroomPhone)}</div></article>` }),
  anuncie: () => ({ nav: "mais", html: UI.pageHead("Anuncie no portal", "Divulgue sua empresa para toda a cidade.") + `<div class="grid">${[["news", "Post patrocinado", "Aparece entre as notícias do feed, com selo de identificação e página própria."], ["tag", "Classificados e vagas", "Classificado e vaga você envia pelo site e acompanha em Minha conta."], ["calendar", "Evento em destaque", "Seu evento na agenda da cidade e na lista de próximos eventos."]].map(([i, t, d]) => `<section class="card" style="color:var(--text-2)"><span style="color:var(--primary)">${icon(i, 28)}</span><h2 style="font-size:var(--fs-lg);margin:10px 0 4px">${t}</h2><p style="font-size:var(--fs-sm)">${d}</p></section>`).join("")}</div>
    ${SITE.salesEmail || SITE.salesPhone ? `${UI.promo("anuncio", "wide")}<section class="card"><div class="prose">${contact("Fale com o comercial", SITE.salesEmail, SITE.salesPhone)}</div></section>` : ""}` }),
};
const contact = (title, mail, phone) => mail || phone ? `<h2>${title}</h2><p>${[mail, phone].filter(Boolean).map(esc).join(" · ")}</p>` : "";
const moreButton = (total) => total > state.limit || DB.hasMore() ? `<button class="btn sec more" data-act="more">Carregar mais notícias</button>` : "";

/* ---------- Estrutura comum ---------- */
/* [rota, rótulo, ícone, categoria]. A categoria define a cor do indicador (ver categories.js). */
const NAV = [["inicio", "Início", "home", "inicio"], ["noticias", "Notícias", "news", "noticias"], ["eventos", "Eventos", "calendar", "eventos"], ["utilidade", "Utilidade Pública", "shield", "utilidade"], ["classificados", "Classificados", "tag", "classificados"], ["empregos", "Empregos", "briefcase", "empregos"], ["publicar", "Publicar", "send", "publicar"]];
const MORE = [["sobre", "Sobre o portal", "info"], ["anuncie", "Anuncie aqui", "megaphone"], ["privacidade", "Privacidade", "shield"], ["termos", "Termos de uso", "info"]];
const menuLink = ([h, t, i]) => `<a class="menu-item" href="#${h}">${icon(i, 18)}${t}</a>`;
const sideLink = ([h, t, i, c], on) => `<a class="side-link" href="#${h}"${c ? ` data-cat="${c}"` : ""} ${on ? 'aria-current="page"' : ""}>${c ? UI.catIcon(c, 15, "sm", i) : icon(i, 18)}${t}</a>`;
const logoutItem = `<button class="menu-item" data-act="logout">${icon("logout", 18)}Sair</button>`;
const themeIcons = (n) => `<span class="i-moon">${icon("moon", n)}</span><span class="i-sun">${icon("sun", n)}</span>`;
const themeItem = `<button class="menu-item theme-item" data-act="theme" role="switch" aria-checked="false">${themeIcons(18)}<span>Tema escuro</span><i class="switch" aria-hidden="true"></i></button>`;
const profileItems = () => themeItem + (!state.user ? menuLink(["entrar", "Entrar", "lock"]) + menuLink(["cadastro", "Criar conta", "user"])
  : isAdmin() ? menuLink(["painel", "Painel do administrador", "grid"]) + menuLink(["painel-news-novo", "Nova notícia", "plus"]) + menuLink(["conta", "Minha conta", "user"]) + logoutItem
  : (() => { const c = Mine.counts(), n = (v) => v ? `<span class="count">${v}</span>` : ""; return menuLink(["publicar", "Publicar", "send"]) + menuLink(["conta-solicitacoes", "Solicitações", "inbox"]).replace("</a>", `${n(c.req)}</a>`) + menuLink(["conta-publicacoes", "Minhas publicações", "grid"]).replace("</a>", `${n(c.pub)}</a>`) + menuLink(["conta-dados", "Meus dados", "user"]) + logoutItem; })());

/* Atalhos da ilha do celular. */
const TABBAR = [["inicio", "Início", "home"], ["empregos", "Empregos", "briefcase"], ["publicar", "Publicar", "send"], ["utilidade", "Utilidade", "shield"]];
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const today = () => { const d = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }); return d[0].toUpperCase() + d.slice(1); };
/* Balança um elemento poucas vezes (menos de 5 segundos, como pede a acessibilidade). */
const Wiggle = (el) => { if (still()) return; el.classList.remove("wiggle"); void el.offsetWidth; el.classList.add("wiggle"); clearTimeout(el.wt); el.wt = setTimeout(() => el.classList.remove("wiggle"), 2400); };

const Shell = {
  /* Faixa fina do computador: data, manchete mais lida e redes. */
  topbar() {
    const hot = [...getNews()].sort((a, b) => (b.views || 0) - (a.views || 0))[0], d = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return `<div class="wrap"><span class="tb-date">${icon("calendar", 14)}${d[0].toUpperCase() + d.slice(1)}</span>${hot ? `<a class="tb-hot" href="#noticia-${esc(hot.id)}"><em>Em alta</em>${esc(hot.title)}</a>` : "<span></span>"}
      <span class="tb-social">${instaUrl() ? `<a href="${instaUrl()}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${brandIcon("instagram", 16)}</a>` : ""}<a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da redação">${brandIcon("whatsapp", 16)}</a></span></div>`;
  },
  header(nav) {
    const last = state.seen, news = getNews().slice(0, 4), u = state.user, mine = Mine.counts(), notes = Mine.notes(), mineN = mine.req + mine.pub, unread = news.filter((n) => n.createdAt > last).length + mine.req;
    const greet = nav === "inicio" ? `<a class="greet" href="#${u ? "conta" : "entrar"}"><i class="avatar">${u ? (u.admin ? "AD" : esc(initials(u.name))) : icon("user", 20)}</i><span><b>${hello()}${u && !u.admin ? `, ${esc(u.name.split(" ")[0])}` : ""}</b><small>${today()}</small></span></a>` : "";
    return `<div class="wrap${greet ? " has-greet" : ""}">${greet}<a class="brand" href="#inicio" aria-label="${SITE.name}, início">${BRAND}</a>
    <form class="search" id="search" role="search"><label class="sr" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar notícias, eventos ou assuntos..." value="${esc(state.q)}" autocomplete="off"><button aria-label="Buscar">${icon("search")}</button></form>
    ${u?.admin ? "" : `<a class="cta-pub" href="#publicar"><span>${icon("send", 18)}</span><b>Envie sua notícia<small>Grátis, com revisão da redação</small></b></a>`}
    <div class="header-actions"><button class="icon-btn theme-btn" data-act="theme" aria-label="Alternar tema claro e escuro">${themeIcons(21)}</button><button class="icon-btn only-mobile" data-act="search-toggle" aria-label="Buscar">${icon("search", 22)}</button>
    <div class="pop"><button class="icon-btn" data-act="menu" data-menu="notif" aria-expanded="false" aria-label="Notificações${unread ? `, ${unread} novas` : ""}">${icon("bell", 22)}${unread ? `<span class="dot">${unread}</span>` : ""}</button>
    <div class="menu notif" id="notif" hidden>${notes ? `<div class="menu-head"><b>Suas solicitações</b>Respostas da redação</div>${notes}<a class="menu-more" href="#conta-solicitacoes">Ver todas</a>` : ""}<div class="menu-head"><b>Notificações</b>Últimas publicações do portal</div>${news.map((n) => `<a class="menu-item" href="#noticia-${esc(n.id)}">${UI.img(n.image)}<span>${esc(n.title)}<small>${esc(n.category)} · ${timeAgo(n.createdAt)}</small></span></a>`).join("")}</div></div>
    <div class="pop profile"><button class="profile-btn" data-act="menu" data-menu="profile" aria-expanded="false" aria-label="Perfil"><i class="avatar" style="font-style:normal">${u ? (u.admin ? "AD" : esc(initials(u.name))) : icon("user", 20)}</i><span>${u ? (u.admin ? "Admin" : esc(u.name.split(" ")[0] || "Conta")) : "Visitante"}</span>${icon("down", 16)}${mineN ? `<span class="dot sm" aria-label="${mineN} novidades na sua conta">${mineN}</span>` : ""}</button>
    <div class="menu" id="profile" hidden><div class="menu-head"><b>${u ? esc(u.name) : "Visitante"}</b>${u ? esc(u.email) : "Você está lendo sem conta"}</div>${profileItems()}</div></div></div></div>`;
  },
  nav: (active) => `<div class="wrap"><ul>${NAV.map(([h, t, i, c]) => `<li><a class="nav-item" href="#${h}" data-cat="${c}" ${active === h ? 'aria-current="page"' : ""}>${icon(i, 16)}${t}</a></li>`).join("")}<li class="pop"><button class="nav-item" data-cat="marca" data-act="menu" data-menu="mais" aria-expanded="false" ${active === "mais" ? 'aria-current="page"' : ""}>Mais${icon("down", 16)}</button><div class="menu" id="mais" hidden>${MORE.map(menuLink).join("")}</div></li></ul></div>`,
  footer: () => `<div class="wrap foot-grid"><div class="foot-brand"><a class="brand" href="#inicio">${BRAND}</a><p>Notícias, serviços e oportunidades de ${SITE.city}, feitos por quem vive a cidade.</p>
      <span class="tb-social">${instaUrl() ? `<a href="${instaUrl()}" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${brandIcon("instagram", 18)}</a>` : ""}<a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da redação">${brandIcon("whatsapp", 18)}</a></span></div>
    ${[["Explorar", NAV.slice(0, 6)], ["Participe", [["publicar", "Publicar"], ["publicar-classificado", "Anunciar classificado"], ["publicar-vaga", "Divulgar vaga"], ["anuncie", "Anuncie aqui"]]], ["Portal", [["sobre", "Sobre"], ["privacidade", "Privacidade"], ["termos", "Termos de uso"], [state.user ? "conta" : "entrar", state.user ? "Minha conta" : "Entrar"]]]].map(([t, l]) => `<nav aria-label="${t}"><h2>${t}</h2>${l.map(([h, x]) => `<a href="#${h}">${x}</a>`).join("")}</nav>`).join("")}</div>
    <div class="wrap foot-bottom"><span>© ${new Date().getFullYear()} ${SITE.name}. Todos os direitos reservados.</span><span>Redação: ${esc(SITE.newsroomPhone)}</span></div>`,
  /* Barra do celular: quatro abas fixas na ilha. O menu fica no botão redondo ao lado (Shell.bubble). */
  tabbar: () => TABBAR.map(([h, t, i]) => `<a href="#${h}">${icon(i, 22)}<span>${t}</span></a>`).join(""),
  bubble() { const c = state.user && !state.user.admin ? Mine.counts() : { req: 0, pub: 0 }, n = c.req + c.pub, b = $("bubble");
    b.innerHTML = `${icon("grid", 22)}<span>Menu</span>${n ? `<i class="dot">${n}</i>` : ""}`; b.setAttribute("aria-label", `Abrir menu${n ? `, ${n} novidades na sua conta` : ""}`);
    if (n > (Shell.bubble.n ?? n)) Wiggle(b); Shell.bubble.n = n; },
  left: (side) => `<aside class="side" aria-label="Editorias"><nav class="card side-nav"><h2>Editorias</h2>${CATEGORIES.map((c) => sideLink([`noticias-${catSlug(c.name)}`, c.name, c.icon, catKey(c.name)], c.name === side)).join("")}</nav>
    ${UI.promo("anuncio", "slim")}
    <section class="card about">${CITY_ART}<div><h2>${SITE.city}</h2>Notícias locais feitas por quem vive a cidade.<br><a href="#sobre">Sobre o portal</a></div></section></aside>`,
  right: () => `<aside class="side" aria-label="Destaques"><section class="card"><h2 class="side-title">Principais Notícias</h2>${getNews().length ? UI.rank(getNews().sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3)) : "As mais lidas aparecem aqui."}</section>
    <section class="card"><h2 class="side-title">Próximos Eventos<a href="#eventos">Ver todos</a></h2>${getEvents().slice(0, 3).map(UI.eventMini).join("") || "Nenhum evento previsto."}</section>
    <section class="promo big">${UI.badge("Publicidade", "", "publicidade")}<h2>Sua marca em destaque na cidade</h2><p>Banners e posts patrocinados para o comércio local, sempre identificados.</p><a class="btn sec sm" href="#anuncie">Ver formatos</a></section></aside>`,
  /* Menu completo em folha que sobe de baixo (perto do polegar). */
  drawer: (active) => `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="grab" data-grab><span class="handle" aria-hidden="true"></span></div>
    <header class="sheet-head" data-grab><h2 id="sheet-t">Menu</h2><button class="icon-btn" data-act="drawer-close" aria-label="Fechar menu">${icon("x", 22)}</button></header>
    <div class="sheet-body"><nav class="s-grid" aria-label="Seções">${NAV.map(([h, t, i, c]) => `<a class="s-tile" href="#${h}" data-cat="${c}" ${h === active ? 'aria-current="page"' : ""}>${UI.catIcon(c, 22, "", i)}<span>${t}</span></a>`).join("")}<a class="s-tile" href="#busca" data-cat="marca" data-act="search-open">${UI.catIcon("marca", 22, "", "search")}<span>Buscar</span></a></nav>
    <h2>Editorias</h2><div class="s-chips">${CATEGORIES.map((c) => `<a class="s-chip" href="#noticias-${catSlug(c.name)}" data-cat="${catKey(c.name)}"><i></i>${c.name}</a>`).join("")}</div>
    <h2>${state.user ? "Sua conta" : "Acesso"}</h2><div class="s-list">${profileItems()}</div>
    <h2>Portal</h2><div class="s-list">${MORE.map(menuLink).join("")}</div></div></div>`,
};

/* Endereço antigo da aba continua funcionando. */
Pages.comunidade = Pages.utilidade;
