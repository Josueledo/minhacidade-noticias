/* Identidade visual por categoria. ÚNICO lugar com as cores das categorias.
   Para criar uma categoria nova: adicione uma entrada aqui, use data-cat="chave" no HTML
   (ou UI.badge/UI.catIcon com a chave) e, se for uma aba, inclua em NAV (pages.js).
   O CSS lê as variáveis --cat, --cat-light e --cat-dark geradas abaixo; não há hex nas folhas de estilo. */
const CATEGORY_THEME = {
  /* Abas do menu */
  inicio:        { name: "Início",            color: "#121A33", light: "#ECE9F2", dark: "#121A33", icon: "home" },
  noticias:      { name: "Notícias",          color: "#2346D6", light: "#E7ECFC", dark: "#1B37AA", icon: "news" },
  eventos:       { name: "Eventos",           color: "#7552B8", light: "#F0EAFE", dark: "#54388B", icon: "calendar" },
  utilidade:     { name: "Utilidade Pública", color: "#26945F", light: "#E6F5EC", dark: "#176A40", icon: "shield" },
  classificados: { name: "Classificados",     color: "#087F8C", light: "#E4F5F5", dark: "#075C65", icon: "tag" },
  empregos:      { name: "Empregos",          color: "#E99A25", light: "#FFF4E1", dark: "#A9630C", icon: "briefcase" },
  publicar:      { name: "Publicar",          color: "#D6336C", light: "#FDECF2", dark: "#A61E4D", icon: "send" },
  publicidade:   { name: "Publicidade",       color: "#121A33", light: "#ECE9F2", dark: "#121A33", icon: "megaphone" },
  marca:         { name: "Portal",            color: "#2346D6", light: "#E7ECFC", dark: "#1B37AA", icon: "info" },
  /* Editorias de notícia: cada uma com a sua cor */
  cidade:        { name: "Cidade",            color: "#1769AA", light: "#E8F2FC", dark: "#104C80", icon: "city" },
  transito:      { name: "Trânsito",          color: "#E8590C", light: "#FFF0E6", dark: "#A63E06", icon: "car" },
  saude:         { name: "Saúde",             color: "#E03131", light: "#FFECEC", dark: "#A61E1E", icon: "health" },
  educacao:      { name: "Educação",          color: "#4263EB", light: "#EDF1FF", dark: "#2F45B5", icon: "school" },
  esporte:       { name: "Esporte",           color: "#5C940D", light: "#F1F8E4", dark: "#3E6508", icon: "sport" },
  cultura:       { name: "Cultura",           color: "#AE3EC9", light: "#F8EBFC", dark: "#7A2490", icon: "culture" },
  economia:      { name: "Economia",          color: "#B7791F", light: "#FDF5E3", dark: "#7C5110", icon: "money" },
  comunidade:    { name: "Comunidade",        color: "#0C8599", light: "#E3F6F9", dark: "#08606F", icon: "users" },
};
/* Converte nomes ("Trânsito", "Patrocinado") na chave da categoria. */
const CATEGORY_ALIAS = { patrocinado: "publicidade" };
const catSlugKey = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const catKey = (text, fallback = "noticias") => { const k = catSlugKey(text); return Object.hasOwn(CATEGORY_THEME, text) ? text : Object.hasOwn(CATEGORY_THEME, k) ? k : CATEGORY_ALIAS[k] || fallback; };

/* Gera as variáveis CSS a partir da configuração acima. */
(() => {
  const css = Object.entries(CATEGORY_THEME).map(([k, c]) => `[data-cat="${k}"]{--cat:${c.color};--cat-light:${c.light};--cat-dark:${c.dark}}`).join("");
  const s = document.createElement("style"); s.id = "category-theme"; s.textContent = css; document.head.appendChild(s);
})();
