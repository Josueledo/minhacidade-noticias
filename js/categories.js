/* Identidade visual por categoria. ÚNICO lugar com as cores das categorias.
   Para criar uma categoria nova: adicione uma entrada aqui, use data-cat="chave" no HTML
   (ou UI.badge/UI.catIcon com a chave) e, se for uma aba, inclua em NAV (pages.js).
   O CSS lê as variáveis --cat, --cat-light e --cat-dark geradas abaixo; não há hex nas folhas de estilo. */
const CATEGORY_THEME = {
  noticias:      { name: "Notícias",      color: "#1769AA", light: "#E8F2FC", dark: "#104C80", icon: "news" },
  classificados: { name: "Classificados", color: "#087F8C", light: "#E4F5F5", dark: "#075C65", icon: "tag" },
  empregos:      { name: "Empregos",      color: "#E99A25", light: "#FFF4E1", dark: "#A9630C", icon: "briefcase" },
  eventos:       { name: "Eventos",       color: "#7552B8", light: "#F0EAFE", dark: "#54388B", icon: "calendar" },
  comunidade:    { name: "Comunidade",    color: "#26945F", light: "#E6F5EC", dark: "#176A40", icon: "users" },
  publicidade:   { name: "Publicidade",   color: "#142B4A", light: "#E9EEF5", dark: "#0D1D33", icon: "megaphone" },
  /* Itens de navegação sem categoria própria usam a cor da marca. */
  marca:         { name: "Portal",        color: "#0862C9", light: "#E7F0FC", dark: "#064A9B", icon: "home" },
};
/* Nomes de editorias/tipos que pertencem a uma categoria diferente de "noticias". */
const CATEGORY_ALIAS = { comunidade: "comunidade", patrocinado: "publicidade", publicidade: "publicidade" };
const catKey = (text, fallback = "noticias") => Object.hasOwn(CATEGORY_THEME, text) ? text : CATEGORY_ALIAS[String(text || "").toLowerCase()] || fallback;

/* Gera as variáveis CSS a partir da configuração acima. */
(() => {
  const css = Object.entries(CATEGORY_THEME).map(([k, c]) => `[data-cat="${k}"]{--cat:${c.color};--cat-light:${c.light};--cat-dark:${c.dark}}`).join("");
  const s = document.createElement("style"); s.id = "category-theme"; s.textContent = css; document.head.appendChild(s);
})();
