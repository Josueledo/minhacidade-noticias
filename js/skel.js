/* Esqueleto de carregamento (skeleton screen): blocos no formato da tela que vem, com um brilho passando.
   Este arquivo é pequeno e carrega antes do Firebase, então o formato do portal aparece na hora,
   enquanto o resto ainda baixa. Depois, app.js usa o mesmo Skel ao abrir uma tela que precisa de dados. */
const BRAND = `<span class="wordmark"><small>Central</small>Carlos <i>Chagas</i></span>`;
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
