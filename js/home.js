/* Página inicial. No computador segue o modelo de portal (faixa de manchetes, destaque com agenda ao lado,
   "Não perca" em mosaico e mais lidas). No celular segue o modelo de app (saudação, busca, banner,
   atalhos, carrossel de destaques e lista com filtros). As duas versões usam os mesmos dados. */
const secTitle = (t, href, more = "Ver todas") => `<div class="sec-title"><h2>${t}</h2>${href ? `<a href="#${href}">${more}${icon("right", 14)}</a>` : ""}</div>`;
const instaUrl = () => SITE.instagram ? `https://www.instagram.com/${SITE.instagram}/` : "";
/* Banners do carrossel do topo. Para trocar, ponha as imagens em img/banners (1600 e 800 px de largura). */
const BANNERS = [
  { img: "promocoes", href: "classificados", alt: "Novidades da semana: promoções perto de você. Veja o que o comércio lançou." },
  { img: "avaliacoes", href: "conta", alt: "Peça avaliações aos seus clientes! As lojas mais bem avaliadas ganham destaque no ranking." },
];
const Home = {
  /* Carrossel de banners + chamada para cadastro: abrem a página inicial no computador e no celular. */
  top() {
    const p = BANNERS, many = p.length > 1;
    return `<div class="home-top"><section class="hb" aria-roledescription="carrossel" aria-label="Novidades do portal"><div class="hb-track" tabindex="0" aria-live="off">${p.map((x, i) => `<a class="hb-slide" href="#${x.href}" aria-label="${esc(x.alt)}" role="group" aria-roledescription="banner"><img src="img/banners/${x.img}-800.jpg" srcset="img/banners/${x.img}-800.jpg 800w, img/banners/${x.img}-1600.jpg 1600w" sizes="(max-width: 767px) 100vw, 1200px" alt="${esc(x.alt)}" width="1600" height="770" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></a>`).join("")}</div>
      ${many ? `<div class="hb-dots">${p.map((x, i) => `<button data-act="hb" data-i="${i}" ${i ? "" : 'aria-current="true"'} aria-label="Banner ${i + 1} de ${p.length}"></button>`).join("")}</div><button class="hb-arrow prev" data-act="hb-step" data-d="-1" aria-label="Banner anterior">${icon("left", 20)}</button><button class="hb-arrow next" data-act="hb-step" data-d="1" aria-label="Próximo banner">${icon("right", 20)}</button>` : ""}</section>
      ${state.user ? (state.user.admin ? "" : `<a class="join-cta" href="#publicar">${CACA("j")}<span><b>Publique no portal</b><small>Mande notícias, eventos, vagas e classificados de ${esc(SITE.city)}.</small></span><span class="go">Publicar<i>${icon("right", 16)}</i></span></a>`)
        : `<a class="join-cta" href="#cadastro">${CACA("j")}<span><b>Cadastre-se grátis e saia na frente</b><small>Publique notícias, eventos, vagas e classificados de ${esc(SITE.city)}.</small></span><span class="go">Criar conta<i>${icon("right", 16)}</i></span></a>`}</div>`;
  },
  msearch: () => `<div class="m-search"><button class="m-field" data-act="search-toggle" aria-label="Buscar">${icon("search", 18)}<span>Buscar notícias, eventos...</span></button><a class="m-filter" href="#noticias" aria-label="Ver por editoria">${icon("grid", 20)}</a></div>`,
  /* ---------- Computador ---------- */
  desktop(hero, rest) {
    const strip = rest.slice(0, 4), dont = rest.slice(4, 9), more = rest.slice(9, 9 + state.limit), top = [...getNews()].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
    return `${strip.length ? `<div class="strip">${strip.map((n) => `<a class="card strip-card" href="#noticia-${esc(n.id)}" data-cat="${catKey(n.category)}">${UI.img(n.image)}<span><b>${esc(n.title)}</b><small>${esc(n.category)} · ${timeAgo(n.createdAt)}</small></span></a>`).join("")}</div>` : ""}
      <div class="top-lead">${Home.hero(hero)}${Home.agenda()}</div>
      <div class="dm"><section>${secTitle("Não perca", "noticias")}${dont.length ? `<div class="bento n${dont.length}">${dont.map((n, i) => Home.overlay(n, i === 0)).join("")}</div>` : UI.empty("Mais notícias em breve", "As próximas publicações aparecem aqui.")}</section>
        <section class="card tops"><h2 class="side-title">Mais lidas<a href="#noticias">Ver todas</a></h2>${top.map((n, i) => `<a class="top-row" href="#noticia-${esc(n.id)}"><b>${i + 1}</b><span>${esc(n.title)}<small>${timeAgo(n.createdAt)}</small></span>${UI.img(n.image)}</a>`).join("")}</section></div>
      ${Home.more(more, rest.length > 9 + state.limit || DB.hasMore())}${Home.stay()}`;
  },
  hero: (n) => `<section class="hero lead-hero" style="--bg:url('${esc(n.image)}')"><img src="${esc(n.image)}" data-full="${esc(n.id)}" alt="">
    ${UI.badge(n.category, "solid", n.category)}<h1><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h1><p>${esc(n.description)}</p>
    <span class="btn light sm">Ler notícia completa ${icon("right", 16)}</span></section>`,
  /* Painel escuro ao lado do destaque: próximos eventos ou, sem eventos, os telefones de emergência. */
  agenda() {
    const ev = getEvents().slice(0, 5);
    if (ev.length) return `<aside class="agenda"><div class="agenda-head"><h2>Agenda da cidade</h2><a href="#eventos">Ver todos</a></div>${ev.map((e) => { const d = localDate(e.date); return `<a class="agenda-row" href="#evento-${esc(e.id)}"><span><small>${d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")} · ${esc(e.category)}</small><b>${esc(e.title)}</b></span><strong>${esc(e.time)}</strong></a>`; }).join("")}</aside>`;
    return `<aside class="agenda"><div class="agenda-head"><h2>Emergência</h2><a href="#utilidade">Utilidade pública</a></div>${UTILITY.police.buttons.map(([l, n]) => `<a class="agenda-row" href="${tel(n)}"><span><small>Polícia Militar</small><b>${esc(l)}</b></span><strong>${esc(n)}</strong></a>`).join("")}</aside>`;
  },
  overlay: (n, big) => `<article class="ov${big ? " big" : ""}" data-cat="${catKey(n.category)}">${UI.media(n.image, "ov-img")}<div>${UI.badge(n.category, "solid", n.category)}<h3><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h3><small>${timeAgo(n.createdAt)}</small></div></article>`,
  more(list, hasMore) {
    const ads = getAds(); if (!list.length && !ads.length) return "";
    if (!list.length) return `<section>${secTitle("Patrocinado", "anuncie", "Anuncie aqui")}<div class="feed">${ads.slice(0, 2).map(UI.adCard).join("")}</div></section>`;
    const [first, ...others] = list, rows = [...others.map((n) => ({ n })), ...ads.slice(0, 2).map((a) => ({ a }))];
    return `<section>${secTitle("Mais notícias", "noticias")}<div class="pv">${Home.overlay(first, true)}<div class="pv-list">${rows.map(({ n, a }) => n
      ? `<a class="pv-row" href="#noticia-${esc(n.id)}">${UI.media(n.image, "pv-img")}<span>${UI.badge(n.category, "", n.category)}<b>${esc(n.title)}</b><small>${timeAgo(n.createdAt)}</small></span></a>`
      : `<a class="pv-row" href="#anuncio-${esc(a.id)}">${UI.media(a.image, "pv-img")}<span>${UI.badge("Patrocinado", "", "publicidade")}<b>${esc(a.headline)}</b><small>${esc(a.business)}</small></span></a>`).join("")}</div></div>${hasMore ? `<button class="btn sec more" data-act="more">Carregar mais notícias</button>` : ""}</section>`;
  },
  stay() {
    const u = state.user, cta = u ? `<a class="btn" href="#publicar">${icon("send", 18)}Enviar notícia</a>` : `<a class="btn" href="#cadastro">Criar conta grátis</a>`;
    return `<section class="stay"><span class="stay-art" aria-hidden="true">${icon("mail", 34)}</span><div><h2>Fique por dentro</h2><p>${instaUrl() ? `Siga o ${esc(SITE.name)} no Instagram e mande` : "Mande"} o que acontece no seu bairro pelo site.</p></div>
      <div class="actions">${instaUrl() ? `<a class="btn sec" href="${instaUrl()}" target="_blank" rel="noopener noreferrer">${brandIcon("instagram", 18)}Seguir no Instagram</a>` : ""}${cta}</div></section>`;
  },

  /* ---------- Celular ---------- */
  mobile(hero, rest) {
    const slides = [hero, ...rest.slice(0, 3)], highlights = rest.length > 4 ? rest.slice(3, 9) : rest.slice(0, 6), list = rest.slice(0, state.limit), ads = getAds();
    const tiles = [["noticias", "Notícias", "news"], ["eventos", "Eventos", "calendar"], ["classificados", "Classificados", "tag"]];
    return `<div class="m-top"><div class="m-slides" tabindex="0" aria-label="Destaques, deslize para o lado">${slides.map((n, i) => `<a class="m-banner" href="#noticia-${esc(n.id)}" style="--bg:url('${esc(n.image)}')"><img src="${esc(n.image)}" alt=""><span class="m-banner-body">${UI.badge(i ? n.category : "Destaque", "solid", n.category)}<b>${esc(n.title)}</b><span class="btn light sm">Ler agora</span></span></a>`).join("")}</div>
      <div class="m-dots">${slides.length > 1 ? slides.map((n, i) => `<button data-act="slide" data-i="${i}" ${i ? "" : 'aria-current="true"'} aria-label="Destaque ${i + 1}"></button>`).join("") : ""}</div></div>
      <div class="m-tiles">${tiles.map(([h, t, i, tag]) => `<a class="m-tile" href="#${h}" data-cat="${h}">${tag ? `<em>${tag}</em>` : ""}${UI.catIcon(h, 20, "", i)}<span>${t}</span></a>`).join("")}</div>
      ${highlights.length ? `${secTitle("Destaques", "noticias")}<div class="m-carousel">${highlights.map((n) => `<article class="card m-card" data-cat="${catKey(n.category)}">${UI.media(n.image, "m-card-img")}<div>${UI.badge(n.category, "", n.category)}<h3><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h3><small>${icon("clock", 13)}${timeAgo(n.createdAt)}</small></div></article>`).join("")}</div>` : ""}
      ${secTitle("Últimas notícias", "noticias")}${UI.chips("cat", ["Todas", ...CATEGORIES.map((c) => c.name)], "Todas", "noticias")}
      <div class="m-list">${list.map((n, i) => Home.row(n) + (i === 1 && ads[0] ? Home.adRow(ads[0]) : "")).join("")}</div>${rest.length > state.limit || DB.hasMore() ? `<button class="btn sec more" data-act="more">Carregar mais</button>` : ""}${Home.stay()}`;
  },
  row: (n) => `<article class="card m-row" data-cat="${catKey(n.category)}">${UI.media(n.image, "m-row-img")}<div>${UI.badge(n.category, "", n.category)}<h3><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h3><small>${icon("clock", 13)}${timeAgo(n.createdAt)} · ${plural(commentCount(n), "comentário", "comentários")}</small></div><button class="icon-btn sq" data-act="share" data-id="${esc(n.id)}" aria-label="Compartilhar">${icon("share", 16)}</button></article>`,
  adRow: (a) => `<article class="card m-row" data-cat="publicidade">${UI.media(a.image, "m-row-img")}<div>${UI.badge("Patrocinado", "", "publicidade")}<h3><a href="#anuncio-${esc(a.id)}">${esc(a.headline)}</a></h3><small>${esc(a.business)}</small></div></article>`,
};
