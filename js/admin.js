/* Painel do administrador. Cada tipo de conteúdo é descrito por um esquema; lista e formulário são os mesmos para todos. */
const cats = CATEGORIES.map((c) => c.name);
const F = (key, label, type = "text", extra = {}) => ({ key, label, type, required: true, ...extra });
const NO_PHOTO = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 240"><path fill="#F0F3F9" d="M0 0h380v240H0z"/><path fill="none" stroke="#94A3B8" stroke-width="8" stroke-linejoin="round" d="M140 80h100v80H140zM140 145l32-30 25 24 16-14 27 25"/></svg>');
const SCHEMA = {
  news: { title: "Notícias", one: "notícia", neu: "Nova notícia", icon: "news", name: "title", route: "noticia", card: UI.newsCard, sub: (x) => `${x.category} · ${timeAgo(x.createdAt)}`,
    fields: [F("title", "Título", "text", { max: 110 }), F("description", "Resumo", "area", { rows: 2, max: 220, hint: "Aparece no card e no topo da notícia." }), [F("category", "Editoria", "select", { options: cats }), F("author", "Autor", "text", { max: 60 })], F("image", "Imagem", "image"), F("body", "Texto da notícia", "area", { rows: 10, hint: "Separe os parágrafos com uma linha em branco." }), F("featured", "Usar como destaque principal da página inicial", "check", { required: false })] },
  ads: { title: "Patrocinados", one: "anúncio patrocinado", neu: "Novo patrocinado", icon: "megaphone", name: "headline", route: "anuncio", card: UI.adCard, sub: (x) => x.business,
    fields: [[F("business", "Empresa", "text", { max: 50 }), F("color", "Cor da marca", "color")], F("headline", "Chamada do anúncio", "text", { max: 90 }), F("description", "Descrição curta", "area", { rows: 2, max: 180 }), F("image", "Imagem", "image"), F("cta", "Texto do botão", "text", { max: 24 }), F("body", "Texto completo", "area", { rows: 5 }), [F("phone", "Telefone"), F("address", "Endereço")]] },
  events: { title: "Eventos", one: "evento", neu: "Novo evento", icon: "calendar", name: "title", route: "evento", card: UI.eventCard, sub: (x) => `${eventDate(x.date)}, ${x.time} · ${x.place}`,
    fields: [F("title", "Nome do evento", "text", { max: 90 }), [F("date", "Data", "date"), F("time", "Horário", "time")], [F("place", "Local"), F("price", "Entrada", "text", { max: 30 })], F("category", "Categoria", "select", { options: cats }), F("image", "Imagem", "image"), F("description", "Descrição", "area", { rows: 4 })] },
  classifieds: { title: "Classificados", one: "classificado", neu: "Novo classificado", icon: "tag", name: "title", route: "classificado", card: UI.classifiedCard, sub: (x) => `${x.type} · ${x.price}`,
    fields: [F("title", "Título", "text", { max: 80 }), [F("price", "Preço", "text", { max: 30 }), F("type", "Tipo", "select", { options: ["Imóveis", "Veículos", "Móveis", "Eletrônicos", "Serviços e outros"] })], F("image", "Imagem", "image"), F("description", "Descrição", "area", { rows: 4 }), [F("neighborhood", "Bairro"), F("contact", "Contato")]] },
  jobs: { title: "Empregos", one: "vaga", neu: "Nova vaga", icon: "briefcase", name: "title", route: null, card: UI.jobCard, sub: (x) => `${x.company} · ${x.salary}`,
    fields: [F("title", "Cargo", "text", { max: 80 }), [F("company", "Empresa"), F("type", "Contratação", "select", { options: ["CLT", "Estágio", "Meio período", "Temporário", "PJ"] })], [F("salary", "Salário"), F("neighborhood", "Bairro")], F("description", "Descrição da vaga", "area", { rows: 4 }), F("contact", "E-mail ou telefone para contato")] },
};

const Admin = {
  side: (type) => `<aside class="side" aria-label="Painel"><nav class="card side-nav"><h2>Painel</h2>${Object.entries(SCHEMA).map(([k, s]) => sideLink([`painel-${k}`, s.title, s.icon], k === type)).join("")}${sideLink(["painel-comments", "Comentários", "comment"], type === "comments")}${SITE.demo ? `<button class="side-link" data-act="reset">${icon("reset", 18)}Restaurar demo</button>` : ""}<button class="side-link" data-act="logout">${icon("logout", 18)}Sair</button></nav></aside>`,

  list(type) {
    const s = SCHEMA[type], list = DB.all(type).sort(type === "events" ? (a, b) => a.date.localeCompare(b.date) : byDate);
    return UI.pageHead(s.title, "Crie, edite e remova o conteúdo do portal.", `<a class="btn" href="#painel-${type}-novo">${icon("plus", 18)}${s.neu}</a>`) +
      `<div class="stats">${Object.entries(SCHEMA).map(([k, x]) => `<a class="card stat" href="#painel-${k}"><strong>${live(k).length}</strong>${x.title}</a>`).join("")}</div>` +
      (list.length ? `<div class="card rows">${list.map((x) => `<div class="adm-row ${x.image ? "" : "noimg"}">${x.image ? UI.img(x.image) : ""}<div><h3>${esc(x[s.name])}</h3><div class="meta">${esc(s.sub(x))}</div></div>
        <div>${x.status === "rascunho" ? UI.badge("Rascunho", "draft") : UI.badge(x.featured ? "Destaque" : "Publicado", x.featured ? "" : "ok")}</div>
        <div class="tools">${s.route ? `<a class="icon-btn" href="#${s.route}-${esc(x.id)}" aria-label="Ver" title="Ver">${icon("eye", 18)}</a>` : ""}<a class="icon-btn" href="#painel-${type}-${esc(x.id)}" aria-label="Editar" title="Editar">${icon("edit", 18)}</a><button class="icon-btn del" data-act="del" data-store="${type}" data-id="${esc(x.id)}" aria-label="Excluir" title="Excluir">${icon("trash", 18)}</button></div></div>`).join("")}</div>`
        : UI.empty("Nada por aqui ainda", "Comece criando a primeira publicação.", `<a class="btn" href="#painel-${type}-novo">${s.neu}</a>`));
  },

  comments() {
    const list = DB.all("comments").filter((c) => !c.approved).sort(byDate);
    return UI.pageHead("Comentários", "Aprove o que pode aparecer nas notícias.") + (list.length ? `<div class="card comments">${list.map((c) => `<div class="comment"><span class="avatar">${esc(initials(c.name))}</span><div><b>${esc(c.name)}</b> · ${timeAgo(c.createdAt)}<p>${esc(c.text)}</p><a href="#noticia-${esc(c.newsId)}">${esc(DB.get("news", c.newsId)?.title || "Ver notícia")}</a></div>
      <div class="actions"><button class="btn sm" data-act="approve" data-id="${esc(c.id)}">Aprovar</button><button class="btn sec sm" data-act="del-comment" data-id="${esc(c.id)}">Excluir</button></div></div>`).join("")}</div>` : UI.empty("Nenhum comentário pendente", "Os novos comentários aparecem aqui para aprovação."));
  },

  blank(type) {
    const v = { status: "publicado", createdAt: Date.now(), views: 0 };
    SCHEMA[type].fields.flat().forEach((f) => { v[f.key] = f.type === "select" ? f.options[0] : f.type === "check" ? false : f.type === "color" ? "#0862C9" : ""; });
    if (type === "news") v.author = "Redação"; if (type === "ads") v.cta = "Saiba mais"; return v;
  },

  field(f, v) {
    const id = `f-${f.key}`, at = `id="${id}" name="${f.key}" ${f.max ? `maxlength="${f.max}"` : ""}`;
    if (f.type === "check") return `<label class="check"><input type="checkbox" ${at} ${v ? "checked" : ""}>${f.label}</label>`;
    if (f.type === "image") return `<div class="field"><span class="lbl">${f.label}</span><div class="drop" id="drop"><img id="img-prev" src="${esc(v || NO_PHOTO)}" alt="Imagem escolhida"><div><p>Arraste uma foto ou escolha um arquivo do seu aparelho.</p><label class="btn sec sm" for="f-file">${icon("image", 18)}Escolher foto</label><input class="sr" type="file" id="f-file" accept="image/*"></div></div>
      ${GALLERY.length ? `<small>Ou use uma foto da galeria da demonstração:</small><div class="gallery">${GALLERY.map((g) => `<button type="button" data-act="pick" data-src="${g}" aria-pressed="${g === v}" aria-label="${g.slice(4, -4)}"><img src="${g}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}</div>`;
    const input = f.type === "area" ? `<textarea ${at} rows="${f.rows || 4}">${esc(v)}</textarea>` : f.type === "select" ? `<select ${at}>${f.options.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>` : `<input type="${f.type}" ${at} value="${esc(v)}">`;
    return `<div class="field"><label for="${id}">${f.label}</label>${input}${f.hint ? `<small>${f.hint}</small>` : ""}</div>`;
  },

  editor(type, id) {
    const s = SCHEMA[type], isNew = id === "novo", saved = isNew ? null : DB.get(type, id);
    if (!isNew && !saved) return notFound(`painel-${type}`).html;
    if (!state.draft || state.draft.type !== type || state.draft.id !== id) state.draft = { type, id, v: { ...(saved || Admin.blank(type)) } };
    const v = state.draft.v;
    return backLink(`painel-${type}`, s.title) + UI.pageHead(isNew ? s.neu : `Editar ${s.one}`, "") + `<div class="editor"><form class="card form" id="editor" novalidate>
      ${s.fields.map((f) => Array.isArray(f) ? `<div class="row">${f.map((x) => Admin.field(x, v[x.key])).join("")}</div>` : Admin.field(f, v[f.key])).join("")}<p class="err" role="alert" hidden></p>
      <div class="actions"><button class="btn" data-status="publicado">${icon("check", 18)}${isNew || v.status === "rascunho" ? "Publicar" : "Salvar alterações"}</button><button class="btn sec" data-status="rascunho">Salvar como rascunho</button></div></form>
      <div class="preview"><h2>Prévia no portal</h2><div id="preview">${Admin.preview()}</div></div></div>`;
  },

  preview() {
    const { type, v } = state.draft, s = SCHEMA[type], x = { id: "previa", ...v, image: v.image || NO_PHOTO };
    s.fields.flat().forEach((f) => { if (!x[f.key] && f.type !== "check") x[f.key] = f.type === "date" ? Admin.today() : f.label; });
    return s.card(x);
  },
  today: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; },

  async save(status) {
    const { type, id, v } = state.draft, s = SCHEMA[type], form = document.getElementById("editor"), err = form.querySelector(".err");
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    const btns = form.querySelectorAll(".actions .btn"); if (btns[0].disabled) return;
    const need = status === "rascunho" ? s.fields.flat().filter((f) => f.key === s.name || f.type === "date") : s.fields.flat().filter((f) => f.required);
    const miss = need.filter((f) => !String(v[f.key] ?? "").trim());
    if (miss.length) {
      err.textContent = `Preencha: ${miss.map((f) => f.label.toLowerCase()).join(", ")}.`; err.hidden = false;
      miss.forEach((f) => document.getElementById(`f-${f.key}`)?.setAttribute("aria-invalid", "true"));
      (document.getElementById(`f-${miss[0].key}`) || document.getElementById("drop")).focus?.(); return;
    }
    const item = { ...v, id: id === "novo" ? type[0] + Date.now().toString(36) : id, status, image: v.image || undefined };
    const wasDraft = id !== "novo" && DB.get(type, id)?.status === "rascunho";
    if (id === "novo" || (wasDraft && status === "publicado")) item.createdAt = Date.now();
    btns.forEach((b) => { b.disabled = true; });
    try {
      const others = type === "news" && item.featured && status === "publicado" ? DB.all("news").filter((n) => n.featured && n.id !== item.id) : [];
      await DB.save(type, item, others);
    } catch (e) { err.textContent = e.code === "permission-denied" ? "O banco recusou a gravação. Saia e entre de novo no painel." : "Não foi possível salvar. Confira a internet e tente de novo."; err.hidden = false; btns.forEach((b) => { b.disabled = false; }); return; }
    state.draft = null; toast(status === "rascunho" ? "Rascunho salvo" : "Publicado no portal"); go(`painel-${type}`);
  },
};

/* Reduz a foto enviada: uma versão grande para a página e uma leve para os cards. */
async function readImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const make = (side, quality) => {
      const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", quality);
    };
    /* Cada documento do Firestore aceita até 1 MB, então a foto grande encolhe até caber. */
    let photo = make(1400, 0.82); for (const [s, q] of [[1280, 0.75], [1100, 0.68], [900, 0.6], [700, 0.5]]) { if (photo.length < 700000) break; photo = make(s, q); }
    return { photo, thumb: make(560, 0.7) };
  } finally { URL.revokeObjectURL(url); }
}
