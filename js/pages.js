/* Páginas do portal. Cada função devolve { html, nav, layout }. */
const live = (s) => DB.all(s).filter((x) => x.status !== "rascunho");
const byDate = (a, b) => b.createdAt - a.createdAt;
const getNews = () => live("news").sort(byDate);
const getAds = () => live("ads").sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
const getEvents = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return live("events").filter((e) => localDate(e.date) >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); };
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const catSlug = (s) => norm(s).replace(/[^a-z]+/g, "-");
const backLink = (href, text) => `<a class="back" href="#${href}">${icon("left", 18)}${text}</a>`;
const notFound = (href) => ({ html: UI.empty("Conteúdo não encontrado", "Ele pode ter sido removido ou ainda não foi publicado.", `<a class="btn" href="#${href}">Voltar</a>`), nav: href });

const Pages = {
  inicio() {
    const all = getNews(), hero = all.find((n) => n.featured) || all[0], rest = all.filter((n) => n !== hero), shown = rest.slice(0, state.limit);
    return { nav: "inicio", html: (hero ? UI.hero(hero) : "") + `<div class="section-head"><h2>Últimas notícias</h2><a href="#noticias">Ver todas</a></div>` +
      (shown.length ? UI.feed(shown, getAds()) : UI.empty("Nenhuma notícia publicada", "As próximas notícias aparecem aqui.")) + moreButton(rest.length) };
  },
  noticias(cat) {
    const names = CATEGORIES.map((c) => c.name), active = names.find((n) => catSlug(n) === cat) || "Todas";
    const list = getNews().filter((n) => active === "Todas" || n.category === active);
    return { nav: "noticias", side: active, html: UI.pageHead("Notícias", `O que acontece em ${SITE.city}, bairro a bairro.`) + UI.chips("cat", ["Todas", ...names], active) +
      (list.length ? UI.feed(list.slice(0, state.limit), getAds()) + moreButton(list.length) : UI.empty(`Nada publicado em ${esc(active)}`, "Escolha outra editoria para continuar lendo.")) };
  },
  noticia(id) {
    const n = DB.get("news", id); if (!n || (n.status === "rascunho" && !state.user)) return notFound("noticias");
    const cs = DB.all("comments").filter((c) => c.newsId === id && c.approved).sort(byDate), rel = getNews().filter((x) => x.id !== id).sort((a, b) => (b.category === n.category) - (a.category === n.category) || byDate(a, b)).slice(0, 2);
    return { nav: "noticias", side: n.category, title: n.title, html: `${backLink("noticias", "Notícias")}<article class="card article">${UI.badge(n.category, "solid")} ${n.status === "rascunho" ? UI.badge("Rascunho", "draft") : ""}
      <h1>${esc(n.title)}</h1><p class="lead">${esc(n.description)}</p><div class="bar"><div class="meta"><span>Por ${esc(n.author)}</span><span>${icon("clock", 15)}${fullDate(n.createdAt)}</span></div>
      <div class="actions">${state.user ? `<a class="btn sec sm" href="#painel-news-${esc(id)}">${icon("edit", 16)}Editar</a>` : ""}<button class="btn sec sm" data-act="share" data-id="${esc(id)}">${icon("share", 16)}Compartilhar</button></div></div>
      ${UI.cover(n)}<div class="text">${paragraphs(n.body)}</div></article>
      <section class="card comments"><h2>${plural(cs.length, "comentário", "comentários")}</h2>
      <form class="form" id="comment-form" data-id="${esc(id)}" novalidate style="margin-bottom:16px"><div class="field"><label for="c-name">Seu nome</label><input id="c-name" maxlength="40" autocomplete="name"></div><div class="field"><label for="c-text">Comentário sobre esta notícia</label><textarea id="c-text" rows="3" maxlength="500"></textarea></div><p class="err" role="alert" hidden></p><div class="actions" style="align-items:center"><button class="btn">Enviar comentário</button><small>O comentário aparece depois de aprovado pela redação.</small></div></form>
      ${cs.map((c) => `<div class="comment"><span class="avatar">${esc(initials(c.name))}</span><div><b>${esc(c.name)}</b> · ${timeAgo(c.createdAt)}<p>${esc(c.text)}</p></div>${state.user ? `<button class="icon-btn" data-act="del-comment" data-id="${esc(c.id)}" aria-label="Excluir comentário de ${esc(c.name)}">${icon("trash", 18)}</button>` : ""}</div>`).join("")}</section>
      <div class="section-head"><h2>Leia também</h2></div><div class="feed">${rel.map(UI.newsCard).join("")}</div>` };
  },
  anuncio(id) {
    const a = DB.get("ads", id); if (!a || (a.status === "rascunho" && !state.user)) return notFound("inicio");
    return { title: a.headline, html: `${backLink("inicio", "Início")}<article class="card article"><div class="biz">${UI.logo(a, "lg")}<b>${esc(a.business)}</b>${UI.badge("Patrocinado", "ads")}</div><h1>${esc(a.headline)}</h1><p class="lead">${esc(a.description)}</p>${UI.cover(a)}<div class="text">${paragraphs(a.body)}</div>
      ${UI.facts([["Telefone", a.phone], ["Endereço", a.address]])}<p style="font-size:var(--fs-sm)">Conteúdo pago, produzido pelo anunciante. Não representa a opinião do MinhaCidade Notícias.</p></article>` };
  },
  eventos() {
    const f = state.filters.ev || "Todos", list = getEvents();
    return { nav: "eventos", html: UI.pageHead("Eventos", `Agenda de ${SITE.city} para os próximos dias.`) + UI.chips("ev", ["Todos", ...new Set(list.map((e) => e.category))], f) +
      (list.filter((e) => f === "Todos" || e.category === f).map(UI.eventCard).join("") || UI.empty("Nenhum evento previsto", "Assim que a agenda for atualizada, os eventos aparecem aqui.")) };
  },
  evento(id) {
    const e = DB.get("events", id); if (!e || (e.status === "rascunho" && !state.user)) return notFound("eventos");
    return { nav: "eventos", title: e.title, html: `${backLink("eventos", "Eventos")}<article class="card article">${UI.badge(e.category, "solid")}<h1>${esc(e.title)}</h1>${UI.cover(e)}<div class="text">${paragraphs(e.description)}</div>${UI.facts([["Data", eventDate(e.date)], ["Horário", e.time], ["Local", e.place], ["Entrada", e.price]])}</article>` };
  },
  comunidade() {
    const list = getNews().filter((n) => n.category === "Comunidade");
    return { nav: "comunidade", html: UI.pageHead("Comunidade", "Iniciativas dos moradores e serviços úteis no dia a dia.") +
      `<section class="card"><h2 class="side-title">Telefones úteis</h2><div class="services">${[["190", "Polícia Militar"], ["192", "SAMU"], ["193", "Bombeiros"], ["199", "Defesa Civil"], ["180", "Central da Mulher"], ["188", "CVV, apoio emocional"]].map(([a, b]) => `<div><strong>${a}</strong>${b}</div>`).join("")}</div></section>
      <div class="section-head"><h2>Histórias da comunidade</h2></div>` + (list.length ? UI.feed(list, getAds()) : UI.empty("Nenhuma história publicada", "As notícias da editoria Comunidade aparecem aqui.")) };
  },
  classificados() {
    const f = state.filters.cl || "Todos", list = live("classifieds").sort(byDate);
    return { nav: "classificados", html: UI.pageHead("Classificados", "Compra e venda entre moradores da cidade.") + UI.chips("cl", ["Todos", ...new Set(list.map((c) => c.type))], f) +
      (list.length ? `<div class="grid">${list.filter((c) => f === "Todos" || c.type === f).map(UI.classifiedCard).join("")}</div>` : UI.empty("Nenhum anúncio no momento", "Novos classificados aparecem aqui.")) };
  },
  classificado(id) {
    const c = DB.get("classifieds", id); if (!c || (c.status === "rascunho" && !state.user)) return notFound("classificados");
    return { nav: "classificados", title: c.title, html: `${backLink("classificados", "Classificados")}<article class="card article">${UI.badge(c.type, "solid")}<h1>${esc(c.title)}</h1><span class="price" style="font-size:var(--fs-2xl)">${esc(c.price)}</span>${UI.cover(c)}<div class="text">${paragraphs(c.description)}</div>${UI.facts([["Bairro", c.neighborhood], ["Contato", c.contact], ["Publicado", timeAgo(c.createdAt)]])}</article>` };
  },
  empregos() {
    const f = state.filters.jb || "Todas", list = live("jobs").sort(byDate);
    return { nav: "empregos", html: UI.pageHead("Empregos", `${plural(list.length, "vaga aberta", "vagas abertas")} em ${SITE.city}.`) + UI.chips("jb", ["Todas", ...new Set(list.map((j) => j.type))], f) +
      (list.filter((j) => f === "Todas" || j.type === f).map(UI.jobCard).join("") || UI.empty("Nenhuma vaga aberta", "Novas vagas aparecem aqui.")) };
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
  sobre: () => ({ nav: "mais", html: UI.pageHead("Sobre o portal", "") + `<article class="card article"><div class="prose" style="margin:0"><p class="lead">O MinhaCidade Notícias cobre o que muda a vida de quem mora em ${SITE.city}: trânsito, saúde, escola, cultura e economia dos bairros.</p>
    <h2>Como trabalhamos</h2><p>Todas as notícias são publicadas pela redação. Moradores podem comentar em cada reportagem, e os comentários passam por aprovação.</p><h2>Conteúdo patrocinado</h2><p>Anúncios aparecem sempre com o selo ${UI.badge("Patrocinado", "ads")} e nunca são apresentados como notícia.</p>
    ${contact("Fale com a redação", SITE.newsroomEmail, SITE.newsroomPhone)}</div></article>` }),
  anuncie: () => ({ nav: "mais", html: UI.pageHead("Anuncie no portal", "Divulgue sua empresa para toda a cidade.") + `<div class="grid">${[["news", "Post patrocinado", "Aparece entre as notícias do feed, com selo de identificação e página própria."], ["image", "Banner lateral", "Espaço fixo na coluna direita, visível em todas as páginas no computador."], ["calendar", "Evento em destaque", "Seu evento na agenda da cidade e na lista de próximos eventos."]].map(([i, t, d]) => `<section class="card" style="color:var(--text-2)"><span style="color:var(--primary)">${icon(i, 28)}</span><h2 style="font-size:var(--fs-lg);margin:10px 0 4px">${t}</h2><p style="font-size:var(--fs-sm)">${d}</p></section>`).join("")}</div>
    ${SITE.salesEmail || SITE.salesPhone ? `<section class="card"><div class="prose">${contact("Fale com o comercial", SITE.salesEmail, SITE.salesPhone)}</div></section>` : ""}` }),
  entrar: () => ({ layout: "single", title: "Entrar", html: `<section class="card login"><h1>Acesso da redação</h1><p>Entre para publicar e editar o conteúdo do portal.</p>
    <form class="form" id="login-form" novalidate><div class="field"><label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username"></div><div class="field"><label for="l-pass">Senha</label><input id="l-pass" type="password" autocomplete="current-password"></div><p class="err" role="alert" hidden></p><button class="btn">Entrar</button>
    ${SITE.demo ? `<div class="demo">Acesso da demonstração:<br><b>${DEMO_USER.email}</b> · senha <b>${DEMO_USER.password}</b><br><button type="button" data-act="demo-login">Preencher automaticamente</button></div>` : `<button type="button" class="link" data-act="reset-pass">Esqueci minha senha</button>`}</form></section>` }),
};
const contact = (title, mail, phone) => mail || phone ? `<h2>${title}</h2><p>${[mail, phone].filter(Boolean).map(esc).join(" · ")}</p>` : "";
const moreButton = (total) => total > state.limit || DB.hasMore() ? `<button class="btn sec more" data-act="more">Carregar mais notícias</button>` : "";

/* ---------- Estrutura comum ---------- */
const NAV = [["inicio", "Início", "home"], ["noticias", "Notícias", "news"], ["eventos", "Eventos", "calendar"], ["comunidade", "Comunidade", "users"], ["classificados", "Classificados", "tag"], ["empregos", "Empregos", "briefcase"]];
const MORE = [["sobre", "Sobre o portal", "info"], ["anuncie", "Anuncie aqui", "megaphone"]];
const menuLink = ([h, t, i]) => `<a class="menu-item" href="#${h}">${icon(i, 18)}${t}</a>`;
const sideLink = ([h, t, i], on) => `<a class="side-link" href="#${h}" ${on ? 'aria-current="page"' : ""}>${icon(i, 18)}${t}</a>`;
const profileItems = () => state.user ? `${menuLink(["painel", "Painel do administrador", "grid"])}${menuLink(["painel-news-novo", "Nova notícia", "plus"])}<button class="menu-item" data-act="logout">${icon("logout", 18)}Sair</button>` : menuLink(["entrar", "Entrar como administrador", "lock"]);

const Shell = {
  header() {
    const last = state.seen, news = getNews().slice(0, 4), unread = news.filter((n) => n.createdAt > last).length, u = state.user;
    return `<div class="wrap"><button class="icon-btn only-mobile" data-act="drawer" aria-label="Abrir menu">${icon("menu", 24)}</button><a class="brand" href="#inicio" aria-label="MinhaCidade Notícias, início">${BRAND}</a>
    <form class="search" id="search" role="search"><label class="sr" for="q">Buscar</label><input id="q" type="search" placeholder="Buscar notícias, eventos ou assuntos..." value="${esc(state.q)}" autocomplete="off"><button aria-label="Buscar">${icon("search")}</button></form>
    <div class="header-actions"><button class="icon-btn only-mobile" data-act="search-toggle" aria-label="Buscar">${icon("search", 22)}</button>
    <div class="pop"><button class="icon-btn" data-act="menu" data-menu="notif" aria-expanded="false" aria-label="Notificações${unread ? `, ${unread} novas` : ""}">${icon("bell", 22)}${unread ? `<span class="dot">${unread}</span>` : ""}</button>
    <div class="menu notif" id="notif" hidden><div class="menu-head"><b>Notificações</b>Últimas publicações do portal</div>${news.map((n) => `<a class="menu-item" href="#noticia-${esc(n.id)}">${UI.img(n.image)}<span>${esc(n.title)}<small>${esc(n.category)} · ${timeAgo(n.createdAt)}</small></span></a>`).join("")}</div></div>
    <div class="pop profile"><button class="profile-btn" data-act="menu" data-menu="profile" aria-expanded="false" aria-label="Perfil"><i class="avatar" style="font-style:normal">${u ? "AD" : icon("user", 20)}</i><span>${u ? "Admin" : "Visitante"}</span>${icon("down", 16)}</button>
    <div class="menu" id="profile" hidden><div class="menu-head"><b>${u ? esc(u.name) : "Visitante"}</b>${u ? esc(u.email) : "Você está lendo sem conta"}</div>${profileItems()}</div></div></div></div>`;
  },
  nav: (active) => `<div class="wrap"><ul>${NAV.map(([h, t]) => `<li><a class="nav-item" href="#${h}" ${active === h ? 'aria-current="page"' : ""}>${t}</a></li>`).join("")}<li class="pop"><button class="nav-item" data-act="menu" data-menu="mais" aria-expanded="false" ${active === "mais" ? 'aria-current="page"' : ""}>Mais${icon("down", 16)}</button><div class="menu" id="mais" hidden>${MORE.map(menuLink).join("")}</div></li></ul></div>`,
  left: (side) => `<aside class="side" aria-label="Editorias"><nav class="card side-nav"><h2>Editorias</h2>${CATEGORIES.map((c) => sideLink([`noticias-${catSlug(c.name)}`, c.name, c.icon], c.name === side)).join("")}</nav>
    <section class="promo"><h2>Anuncie aqui!</h2><p>Divulgue sua empresa para toda a cidade.</p><a class="btn sec sm" href="#anuncie">Quero anunciar</a></section>
    <section class="card about">${CITY_ART}<div><h2>${SITE.city}</h2>Notícias locais feitas por quem vive a cidade.<br><a href="#sobre">Sobre o portal</a></div></section></aside>`,
  right: () => `<aside class="side" aria-label="Destaques"><section class="card"><h2 class="side-title">Principais Notícias</h2>${getNews().length ? UI.rank(getNews().sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3)) : "As mais lidas aparecem aqui."}</section>
    <section class="card"><h2 class="side-title">Próximos Eventos<a href="#eventos">Ver todos</a></h2>${getEvents().slice(0, 3).map(UI.eventMini).join("") || "Nenhum evento previsto."}</section>
    <section class="promo big">${UI.badge("Publicidade")}<h2>Sua marca em destaque na cidade</h2><p>Banners e posts patrocinados para o comércio local, sempre identificados.</p><a class="btn sec sm" href="#anuncie">Ver formatos</a></section></aside>`,
  drawer: (active) => `<div role="dialog" aria-label="Menu" aria-modal="true"><header><a class="brand" href="#inicio">${BRAND}</a><button class="icon-btn" data-act="drawer-close" aria-label="Fechar menu">${icon("x", 24)}</button></header><nav>${NAV.map((n) => sideLink(n, n[0] === active)).join("")}${MORE.map((n) => sideLink(n)).join("")}
    <h2>Editorias</h2>${CATEGORIES.map((c) => sideLink([`noticias-${catSlug(c.name)}`, c.name, c.icon])).join("")}<h2>${state.user ? "Administrador" : "Redação"}</h2>${profileItems()}</nav></div>`,
};
