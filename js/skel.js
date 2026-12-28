/* Esqueleto de carregamento (skeleton screen): blocos no formato da tela que vem, com um brilho passando.
   Este arquivo é pequeno e carrega antes do Firebase, então o formato do portal aparece na hora,
   enquanto o resto ainda baixa. Depois, app.js usa o mesmo Skel ao abrir uma tela que precisa de dados. */
/* Cacá, o mascote do portal (o mesmo do vídeo), em versão parada para a marca. */
const CACA = (id = "c") => `<svg class="caca" viewBox="-190 -190 380 460" aria-hidden="true"><defs><linearGradient id="cb${id}" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#4A8FF0"/><stop offset=".55" stop-color="#1F5FC8"/><stop offset="1" stop-color="#173E7A"/></linearGradient></defs>
<path d="M-170 0A170 170 0 1 1 170 0C170 98 74 166 32 226Q0 264 -32 226C-74 166 -170 98 -170 0Z" fill="url(#cb${id})" stroke="#fff" stroke-width="13" stroke-linejoin="round" paint-order="stroke"/>
<path d="M-128 -62A142 142 0 0 1 -44 -136" stroke="#fff" stroke-width="17" stroke-linecap="round" fill="none" opacity=".5"/>
<circle cy="-4" r="124" fill="#fff"/><ellipse cx="-80" cy="28" rx="21" ry="14" fill="#FF9DB0" opacity=".9"/><ellipse cx="80" cy="28" rx="21" ry="14" fill="#FF9DB0" opacity=".9"/>
<g fill="#13294B"><ellipse cx="-46" cy="-16" rx="17" ry="24"/><ellipse cx="46" cy="-16" rx="17" ry="24"/></g><g fill="#fff"><circle cx="-40" cy="-25" r="6.5"/><circle cx="52" cy="-25" r="6.5"/></g>
<path d="M-34 36Q0 70 34 36" stroke="#13294B" stroke-width="10" stroke-linecap="round" fill="none"/>
<g transform="translate(0 150)"><path d="M0 0L-52 -26Q-62 0 -52 26ZM0 0L52 -26Q62 0 52 26Z" fill="#F26B3A" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><circle r="15" fill="#FFC845" stroke="#fff" stroke-width="6"/></g></svg>`;
const BRAND = `<span class="brand-mark">${CACA("b")}</span><span class="wordmark"><small>Central</small>Carlos <i>Chagas</i></span>`;
const Skel = (() => {
  const b = (cls, w) => `<span class="sk ${cls}"${w ? ` style="width:${w}"` : ""}></span>`;
  const lines = (n, last = "60%") => Array.from({ length: n }, (_, i) => b("sk-line", i === n - 1 ? last : "")).join("");
  const rep = (n, s) => Array.from({ length: n }, () => s).join("");
  const row = () => `<div class="card sk-row">${b("sk-img")}<div class="sk-col">${b("sk-pill")}${lines(2)}${b("sk-line sm", "35%")}</div></div>`;
  const home = () => `<div class="d-only">
      <div class="sk-strip">${rep(4, `<div class="card sk-strip-card">${b("sk-thumb")}<div class="sk-col">${lines(2, "70%")}</div></div>`)}</div>
      <div class="sk-lead">${b("sk-hero")}<div class="sk-agenda">${b("sk-line lg", "50%")}${rep(4, `<div class="sk-col">${b("sk-line sm", "40%")}${b("sk-line")}</div>`)}</div></div>
      <div class="feed">${row()}${row()}</div></div>
    <div class="m-only">${b("sk-search")}${b("sk-banner")}<div class="sk-tiles">${rep(3, b("sk-tile"))}</div>
      ${b("sk-line lg", "38%")}<div class="sk-carousel">${rep(2, `<div class="card sk-mcard">${b("sk-mimg")}<div class="sk-col">${b("sk-pill")}${lines(2)}</div></div>`)}</div>${row()}${row()}</div>`;
  const list = () => `<div class="sk-col sk-head">${b("sk-line xl", "45%")}${b("sk-line", "70%")}</div><div class="sk-chips">${rep(5, b("sk-chip"))}</div><div class="feed">${rep(4, row())}</div>`;
  const article = () => `<div class="card sk-article">${b("sk-pill")}${b("sk-line xl")}${b("sk-line xl", "70%")}${b("sk-line sm", "30%")}${b("sk-cover")}${lines(5, "50%")}</div>`;
  const form = () => `<div class="card sk-article">${b("sk-line xl", "50%")}${b("sk-line", "80%")}${rep(4, `<div class="sk-col">${b("sk-line sm", "25%")}${b("sk-field")}</div>`)}${b("sk-btn")}</div>`;
  const pick = (name) => !name || name === "inicio" ? "home" : ["noticia", "anuncio", "evento", "classificado", "vaga", "sobre", "privacidade", "termos"].includes(name) ? "article" : ["publicar", "entrar", "cadastro", "conta", "painel"].includes(name) ? "form" : "list";
  const kinds = { home, list, article, form };
  return {
    kind: pick,
    main: (name) => `<main class="main" id="main" aria-busy="true"><span class="sr">Carregando</span>${kinds[pick(name)]()}</main>`,
    head: () => `<div class="wrap sk-headbar"><a class="brand" href="#inicio">${BRAND}</a>${b("sk-searchbar")}<span class="sk-gap"></span>${b("sk-circle")}${b("sk-circle")}</div>`,
  };
})();

/* Primeira pintura, antes do Firebase: só cabeçalho e conteúdo, no formato da tela pedida. */
(() => {
  const name = (location.hash.slice(1) || "inicio").split("-")[0], kind = Skel.kind(name), l = document.getElementById("layout"), h = document.getElementById("header");
  if (h && !h.innerHTML) h.innerHTML = Skel.head();
  if (l && !l.innerHTML) { l.className = `wrap layout ${kind === "home" ? "single home" : "single"}`; l.innerHTML = Skel.main(name); }
})();
