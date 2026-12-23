/* Componentes reutilizáveis: funções que recebem dados e devolvem HTML. */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const plural = (n, one, many) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;
const initials = (s) => String(s || "").split(/\s+/).filter((w) => /^[A-Za-zÀ-ÿ]/.test(w) && w.length > 2).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
const paragraphs = (t) => String(t || "").split(/\n+/).filter((p) => p.trim()).map((p) => `<p>${esc(p)}</p>`).join("");
const timeAgo = (t) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 6e4));
  if (m < 1) return "Agora"; if (m < 60) return `Há ${m} min`; if (m < 1440) return `Há ${Math.floor(m / 60)} h`;
  return m < 2880 ? "Ontem" : new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
};
const fullDate = (t) => new Date(t).toLocaleString("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const localDate = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const eventDate = (s) => localDate(s).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const commentCount = (n) => n.comments || 0;

const waLink = (text) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
const PROMOS = {
  anuncio: ["Anuncie aqui!", "Divulgue sua empresa para toda a cidade.", "Quero anunciar", "#publicar-anuncio"],
  classificado: ["Anuncie seu classificado", "Quer vender, alugar ou trocar? Envie pelo site e acompanhe a aprovação em Minha conta.", "Anunciar classificado", "#publicar-classificado"],
  vaga: ["Divulgue sua vaga", "Sua empresa está contratando? Envie a vaga e publicamos depois de revisar.", "Divulgar vaga", "#publicar-vaga"],
  evento: ["Divulgue seu evento", "Envie os dados e ele entra na agenda da cidade depois da revisão.", "Divulgar evento", "#publicar-evento"],
};

/* Classificados salvos: ficam só no navegador da pessoa. */
const Fav = {
  all() { try { const l = JSON.parse(localStorage.getItem("mc-fav") || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
  has: (id) => Fav.all().includes(id),
  toggle(id) { const l = Fav.all(), on = !l.includes(id); try { localStorage.setItem("mc-fav", JSON.stringify(on ? [id, ...l].slice(0, 200) : l.filter((x) => x !== id))); } catch (e) { /* sem armazenamento */ } return on; },
};
const UI = {
  /* Card azul. Tudo é enviado dentro do site; um link externo (WhatsApp) também funciona. */
  promo: (kind, cls = "") => { const [t, d, b, url] = PROMOS[kind], wa = !url.startsWith("#"); return `<section class="promo ${cls}"><div><h2>${t}</h2><p>${d}</p></div><a class="btn sec sm" href="${esc(url)}" ${wa ? `target="_blank" rel="noopener noreferrer"` : ""}>${wa ? brandIcon("whatsapp", 16) : ""}${b}</a></section>`; },
  img: (src, cls = "", alt = "") => `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`,
  /* Foto inteira, sem corte: a própria imagem desfocada preenche as laterais (ver .media no CSS). */
  media: (src, cls = "", full = "") => `<span class="media ${cls}" style="--bg:url('${esc(src)}')"><img src="${esc(src)}"${full ? ` data-full="${esc(full)}"` : ""} alt="" loading="lazy"></span>`,
  cover: (x) => UI.media(x.image, "cover", x.id),
  /* Selo com a cor da categoria. cat = chave de CATEGORY_THEME (sem ela, usa a cor da marca). */
  badge: (text, cls = "", cat = "") => `<span class="badge ${cls}"${cat ? ` data-cat="${catKey(cat)}"` : ""}>${esc(text)}</span>`,
  /* Quadrado colorido com o ícone da categoria. */
  catIcon: (cat, size = 18, cls = "", name = "") => { const k = catKey(cat); return `<span class="cat-icon ${cls}" data-cat="${k}" aria-hidden="true">${icon(name || CATEGORY_THEME[k].icon, size)}</span>`; },
  logo: (ad, cls = "") => `<span class="logo ${cls}" style="background:${/^#[0-9a-f]{6}$/i.test(ad.color) ? ad.color : "#121A33"}" aria-hidden="true">${esc(initials(ad.business))}</span>`,
  date: (s) => { const d = localDate(s); return `<span class="date" data-cat="eventos"><strong>${d.getDate()}</strong>${d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>`; },
  empty: (title, text, action = "") => `<div class="card empty"><h2>${title}</h2><p>${text}</p>${action}</div>`,
  pageHead: (title, text, action = "", cat = "") => `<header class="page-head"${cat ? ` data-cat="${catKey(cat)}"` : ""}><div class="${cat ? "with-icon" : ""}">${cat ? UI.catIcon(cat, 22, "lg") : ""}<div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div></div>${action}${cat ? `<span class="ph-art" aria-hidden="true">${icon(CATEGORY_THEME[catKey(cat)].icon, 150)}</span>` : ""}</header>`,
  chips: (key, items, active, cat = "") => `<div class="chips" role="group"${cat ? ` data-cat="${catKey(cat)}"` : ""} aria-label="Filtros">${items.map((c) => `<button class="chip" data-act="filter" data-key="${key}" data-value="${esc(c)}" aria-pressed="${c === active}">${esc(c)}</button>`).join("")}</div>`,

  hero: (n) => `<section class="hero" style="--bg:url('${esc(n.image)}')"><img src="${esc(n.image)}" data-full="${esc(n.id)}" alt="">
    ${UI.badge(n.category, "solid", n.category)}<h1><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h1><p>${esc(n.description)}</p>
    <div class="meta"><span>${icon("clock", 14)}${timeAgo(n.createdAt)}</span><span>${icon("comment", 14)}${plural(commentCount(n), "comentário", "comentários")}</span></div></section>`,

  newsCard: (n) => `<article class="card news" data-cat="${catKey(n.category)}"><div class="news-body">${UI.badge(n.category, "", n.category)}
    <h3><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a></h3><p class="desc">${esc(n.description)}</p>
    <div class="meta"><span>${icon("clock", 14)}${timeAgo(n.createdAt)}</span><span>${icon("comment", 14)}${plural(commentCount(n), "comentário", "comentários")}</span>
    <button data-act="share" data-id="${esc(n.id)}">${icon("share", 14)}Compartilhar</button></div></div>${UI.media(n.image, "news-img")}</article>`,

  adCard: (a) => `<article class="card news sponsored" data-cat="publicidade" aria-label="Conteúdo patrocinado"><div class="news-body">
    <div class="biz">${UI.logo(a)}<b>${esc(a.business)}</b>${UI.badge("Patrocinado", "", "publicidade")}</div>
    <h3><a href="#anuncio-${esc(a.id)}">${esc(a.headline)}</a></h3><p class="desc">${esc(a.description)}</p>
    <a class="btn sm" href="#anuncio-${esc(a.id)}">${esc(a.cta || "Saiba mais")}</a></div>${UI.media(a.image, "news-img")}</article>`,

  eventCard: (e) => `<article class="card event" data-cat="eventos"${e.id ? ` data-vt="${esc(e.id)}"` : ""}>${UI.date(e.date)}<div>${UI.badge(e.category, "", "eventos")} ${UI.when(e.date)}<h3><a href="#evento-${esc(e.id)}">${esc(e.title)}</a></h3><p>${esc(e.description)}</p>
    <div class="meta"><span>${icon("clock", 15)}${esc(e.time)}</span><span>${icon("pin", 15)}${esc(e.place)}</span><span>${icon("ticket", 15)}${esc(e.price)}</span></div></div>${UI.media(e.image, "news-img")}</article>`,
  /* "Hoje", "Amanhã", "Em 5 dias". */
  when: (s) => { const t = new Date(); t.setHours(0, 0, 0, 0); const d = Math.round((localDate(s) - t) / 864e5); return d < 0 || isNaN(d) ? "" : `<span class="when${d < 2 ? " soon" : ""}">${d === 0 ? "Hoje" : d === 1 ? "Amanhã" : `Em ${d} dias`}</span>`; },
  eventMini: (e) => `<a class="mini" href="#evento-${esc(e.id)}">${UI.date(e.date)}<span><b>${esc(e.title)}</b>${esc(e.time)} · ${esc(e.place)}</span></a>`,
  classifiedCard: (c) => `<article class="card tile" data-cat="classificados"${c.id ? ` data-vt="${esc(c.id)}"` : ""}>${UI.media(c.image, "tile-img")}${c.id ? `<button class="fav" data-act="fav" data-id="${esc(c.id)}" aria-pressed="${Fav.has(c.id)}" aria-label="Salvar ${esc(c.title)}">${icon("heart", 19)}</button>` : ""}<div>${UI.badge(c.type, "", "classificados")}<h3><a href="#classificado-${esc(c.id)}">${esc(c.title)}</a></h3><span class="price">${esc(c.price)}</span>
    <div class="meta"><span>${icon("pin", 14)}${esc(c.neighborhood)}</span><span>${icon("clock", 14)}${timeAgo(c.createdAt)}</span></div></div></article>`,
  /* A vaga abre e fecha ao toque. Sem o segundo parâmetro (prévia, busca), já vem aberta. */
  jobCard: (j, open) => { const mail = /^\S+@\S+\.\S+$/.test(String(j.contact).trim()), num = String(j.contact || "").replace(/\D/g, ""), on = open !== false;
    return `<article class="card job" data-cat="empregos"${j.id ? ` data-vt="${esc(j.id)}"` : ""}><button type="button" class="job-head" data-act="job" aria-expanded="${on}"><span><span class="job-t">${esc(j.title)}</span><span class="meta"><span>${icon("city", 15)}${esc(j.company)}</span><span>${icon("pin", 15)}${esc(j.neighborhood)}</span><span>${icon("money", 15)}${esc(j.salary)}</span></span></span>${UI.badge(j.type, "", "empregos")}<i class="job-arrow">${icon("down", 20)}</i></button>
    <div class="job-more"><div><p>${esc(j.description)}</p><p>Currículos para <b>${esc(j.contact)}</b></p><div class="actions">${mail ? `<a class="btn sm" href="mailto:${esc(String(j.contact).trim())}?subject=${encodeURIComponent(`Vaga: ${j.title || ""}`)}">${icon("mail", 16)}Enviar currículo</a>` : num.length >= 10 && num.length <= 13 ? `<a class="btn sm" href="tel:+${num.length > 11 ? num : `55${num}`}">${icon("phone", 16)}Ligar</a>` : ""}<button type="button" class="btn sec sm" data-act="copy" data-text="${esc(j.contact)}">${icon("copy", 16)}Copiar contato</button></div></div></div></article>`; },

  /* Intercala um patrocinado a cada três notícias. */
  feed: (news, ads) => { let k = 0; const at = Math.min(2, news.length - 1); return `<div class="feed">${news.map((n, i) => UI.newsCard(n) + (i % 3 === 1 && ads[k] ? UI.adCard(ads[k++]) : "") + (i === at ? UI.promo("anuncio", "wide only-small") : "")).join("")}</div>`; },
  rank: (items) => `<ol class="rank" style="list-style:none;margin:0;padding:0">${items.map((n, i) => `<li><b>${i + 1}</b><a href="#noticia-${esc(n.id)}">${esc(n.title)}</a>${UI.img(n.image)}</li>`).join("")}</ol>`,
  facts: (list) => `<div class="facts">${list.map(([k, v]) => `<div>${k}<b>${esc(v)}</b></div>`).join("")}</div>`,
};

const CITY_ART = `<svg viewBox="0 0 180 96" aria-hidden="true"><path fill="#E7ECFC" d="M0 0h180v96H0z"/><circle cx="142" cy="24" r="10" fill="#fff"/><path fill="#C9D3FF" d="M0 60 34 38l30 20 34-26 40 28 42-18v54H0z"/><path fill="#93A7FF" d="M14 52h20v44H14zM112 44h22v52h-22zM148 56h20v40h-20z"/><path fill="#2346D6" d="M40 62h22v34H40zM90 58h18v38H90z"/><path fill="#1B37AA" d="M66 50h20v46H66zM66 50l10-18 10 18z"/><path fill="#fff" d="M73 76a3 3 0 0 1 6 0v20h-6zM74 57h4v6h-4zM45 68h4v5h-4zM53 68h4v5h-4zM45 78h4v5h-4zM53 78h4v5h-4zM95 64h3v5h-3zM101 64h3v5h-3zM95 74h3v5h-3zM101 74h3v5h-3zM118 52h3v5h-3zM125 52h3v5h-3zM118 62h3v5h-3zM125 62h3v5h-3zM19 60h3v5h-3zM26 60h3v5h-3zM153 64h3v5h-3zM160 64h3v5h-3z"/><path fill="#121A33" d="M0 92h180v4H0z"/></svg>`;
const BRAND = `<span class="wordmark">Carlos <i>Chagas</i><em aria-hidden="true"></em></span>`;
