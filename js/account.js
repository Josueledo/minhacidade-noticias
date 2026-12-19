/* Conta do leitor: cadastro, login, envio de notícias, privacidade e exclusão dos dados. */
const STATUS = { pendente: ["Em análise", "draft"], aprovada: ["Publicada", "ok"], recusada: ["Não publicada", "ads"] };
const passOk = (p) => p.length >= 8 && /[A-Za-zÀ-ÿ]/.test(p) && /\d/.test(p);
const input = (id, label, type, auto, hint = "") => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${auto}">${hint ? `<small>${hint}</small>` : ""}</div>`;
const authCard = (title, text, form) => ({ layout: "single", title, html: `<section class="card login"><h1>${title}</h1><p>${text}</p>${form}</section>` });

/* O que falta para a pessoa poder enviar conteúdo. Devolve "" quando está tudo certo. */
function accountGate(what) {
  const u = state.user;
  if (!u) return UI.empty(`Entre para ${what}`, "É rápido e gratuito: só pedimos nome e e-mail.", `<div class="actions" style="justify-content:center"><a class="btn" href="#cadastro">Criar conta</a><a class="btn sec" href="#entrar">Já tenho conta</a></div>`);
  if (!u.verified && !u.admin) return UI.empty("Confirme seu e-mail", `Enviamos um link para ${esc(u.email)}. Abra o link e volte aqui. Confira também o spam.`, `<div class="actions" style="justify-content:center"><button class="btn" data-act="check-verified">Já confirmei</button><button class="btn sec" data-act="resend">Enviar de novo</button></div>`);
  if (!u.hasProfile && !u.admin) return UI.empty("Complete seu cadastro", "Falta informar seu nome e aceitar os termos.", `<a class="btn" href="#conta">Completar cadastro</a>`);
  return "";
}
const commentForm = (id) => {
  if (isAdmin()) return "";
  if (!state.user) return `<p style="margin-bottom:12px"><a href="#entrar">Entre</a> ou <a href="#cadastro">crie uma conta</a> para comentar.</p>`;
  if (!state.user.verified || !state.user.hasProfile) return `<p style="margin-bottom:12px">Para comentar, <a href="#conta">confirme seu e-mail e complete o cadastro</a>.</p>`;
  return `<form class="form" id="comment-form" data-id="${esc(id)}" novalidate style="margin-bottom:16px"><div class="field"><label for="c-text">Comentar como ${esc(state.user.name)}</label><textarea id="c-text" rows="3" maxlength="500"></textarea></div><p class="err" role="alert" hidden></p><div class="actions" style="align-items:center"><button class="btn">Enviar comentário</button><small>O comentário aparece depois de aprovado pela redação.</small></div></form>`;
};
const consent = `<label class="check"><input type="checkbox" id="s-ok"><span>Tenho 18 anos ou mais e aceito os <a href="./#termos" target="_blank" rel="noopener">Termos de uso</a> e a <a href="./#privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>`;

const READER_FIELDS = () => [F("title", "Título", "text", { max: 110 }), F("description", "Resumo", "area", { rows: 2, max: 220 }), F("category", "Editoria", "select", { options: cats }), F("image", "Foto", "image"),
  F("body", "O que aconteceu", "area", { rows: 8, max: 8000, hint: "Conte o quê, onde, quando e quem. Separe os parágrafos com uma linha em branco." }),
  F("rights", "A foto é minha ou tenho autorização para usá-la, e as informações são verdadeiras.", "check")];

Object.assign(Pages, {
  entrar: () => authCard("Entrar", "Use o e-mail e a senha da sua conta.", `<form class="form" id="login-form" novalidate>${input("l-email", "E-mail", "email", "username")}${input("l-pass", "Senha", "password", "current-password")}
    <label class="check"><input type="checkbox" id="l-keep"><span>Manter conectado neste aparelho</span></label><p class="err" role="alert" hidden></p><button class="btn">Entrar</button>
    <div class="actions" style="justify-content:space-between"><button type="button" class="link" data-act="reset-pass">Esqueci minha senha</button><a class="link" style="display:flex;align-items:center" href="#cadastro">Criar conta</a></div></form>`),
  cadastro: () => authCard("Criar conta", "Para enviar notícias e comentar no portal.", `<form class="form" id="signup-form" novalidate>${input("s-name", "Nome que aparece no portal", "text", "name")}${input("s-email", "E-mail", "email", "email", "Nunca é mostrado no portal.")}${input("s-pass", "Senha", "password", "new-password", "Pelo menos 8 caracteres, com letras e números.")}
    ${consent}<p class="err" role="alert" hidden></p><button class="btn">Criar conta</button><p style="font-size:var(--fs-sm)">Já tem conta? <a href="#entrar">Entrar</a></p></form>`),

  publicar() {
    const head = UI.pageHead("Envie sua notícia", "Viu algo importante na cidade? Conte para a gente. A redação revisa, pode editar o texto e publica se for aprovado.");
    if (isAdmin()) return { nav: "publicar", html: head + UI.empty("Você é administrador", "Suas notícias são publicadas direto pelo painel.", `<a class="btn" href="#painel-news-novo">Nova notícia</a>`) };
    const gate = accountGate("enviar uma notícia"); if (gate) return { nav: "publicar", html: head + gate };
    if (state.draft?.route !== "publicar") state.draft = { type: "news", id: "novo", route: "publicar", reader: true, v: { title: "", description: "", category: cats[0], image: "", photo: "", body: "", rights: false, author: state.user.name, createdAt: Date.now() } };
    const v = state.draft.v;
    return { nav: "publicar", html: head + `<form class="card form" id="editor" novalidate>${READER_FIELDS().map((f) => Admin.field(f, v[f.key])).join("")}<p class="err" role="alert" hidden></p><div class="actions" style="align-items:center"><button class="btn">${icon("send", 18)}Enviar para aprovação</button><small>Assinada como ${esc(state.user.name)}.</small></div></form>
      <div class="section-head"><h2>Como pode ficar</h2></div><div class="preview" style="position:static"><div id="preview">${Admin.preview()}</div></div>` };
  },

  conta() {
    const u = state.user; if (!u) return Pages.entrar();
    const head = UI.pageHead("Minha conta", esc(u.email));
    if (u.admin) return { html: head + `<section class="card"><div class="prose"><p>Você entra como <b>administrador</b>. Por segurança, o acesso é encerrado depois de 1 hora sem uso.</p><div class="actions"><button class="btn sec" data-act="reset-mine">Trocar minha senha</button></div></div></section>` };
    if (!u.verified) return { html: head + accountGate("") };
    if (!u.hasProfile) return { html: head + `<form class="card form" id="profile-form" novalidate><div class="field"><label for="s-name">Nome que aparece no portal</label><input id="s-name" maxlength="40" autocomplete="name"></div>${consent}<p class="err" role="alert" hidden></p><div><button class="btn">Salvar</button></div></form>` };
    const subs = DB.mine().sort(byDate);
    return { html: head + `<section class="card"><h2 class="side-title">Minhas notícias<a href="#publicar">Enviar outra</a></h2>${subs.map((s) => { const [t, c] = STATUS[s.status] || STATUS.pendente; return `<div class="sub-row">${UI.img(s.image)}<div><b>${s.newsId ? `<a href="#noticia-${esc(s.newsId)}">${esc(s.title)}</a>` : esc(s.title)}</b><div class="meta"><span>${timeAgo(s.createdAt)}</span>${UI.badge(t, c)}</div>${s.reason ? `<p>Motivo: ${esc(s.reason)}</p>` : ""}</div><button class="icon-btn" data-act="del-sub" data-id="${esc(s.id)}" aria-label="Excluir envio">${icon("trash", 18)}</button></div>`; }).join("") || "Você ainda não enviou notícias."}</section>
      <form class="card form" id="name-form" novalidate><h2 class="side-title" style="margin:0">Meus dados</h2><div class="field"><label for="p-name">Nome que aparece no portal</label><input id="p-name" maxlength="40" value="${esc(u.name)}" autocomplete="name"></div><p class="err" role="alert" hidden></p><div class="actions"><button class="btn">Salvar nome</button><button type="button" class="btn sec" data-act="reset-mine">Trocar senha</button></div></form>
      <section class="card"><h2 class="side-title">Privacidade</h2><p style="font-size:var(--fs-sm);margin-bottom:14px">Você pode baixar tudo o que guardamos sobre você ou excluir sua conta a qualquer momento. Veja a <a href="#privacidade">Política de Privacidade</a>.</p><div class="actions"><button class="btn sec" data-act="export-data">${icon("download", 18)}Baixar meus dados</button><button class="btn danger" data-act="delete-account">Excluir minha conta</button></div></section>` };
  },

  privacidade: () => ({ nav: "mais", title: "Política de Privacidade", html: UI.pageHead("Política de Privacidade", `Vale a partir de ${SITE.termsDate}.`) + `<article class="card article"><div class="prose" style="margin:0">
    <p class="lead">Coletamos o mínimo para o portal funcionar. Não vendemos dados, não usamos cookies de publicidade e não criamos perfil de quem lê.</p>
    <h2>Quem cuida dos dados</h2><p>O ${esc(SITE.name)}, portal de notícias de ${esc(SITE.city)}, é o controlador dos dados. Para qualquer assunto de privacidade, fale pelo telefone ou WhatsApp ${esc(SITE.newsroomPhone)}${SITE.newsroomEmail ? ` ou pelo e-mail ${esc(SITE.newsroomEmail)}` : ""}.</p>
    <h2>Se você só lê o portal</h2><p>Contamos visitas, leituras por editoria e se o acesso veio de celular ou computador. São totais do dia, sem nome, endereço IP, localização ou identificador seu no nosso banco. Seu navegador guarda apenas preferências do próprio portal, como as notificações já vistas.</p>
    <h2>Se você cria uma conta</h2><p>Guardamos nome, e-mail, data do cadastro, a versão dos termos que você aceitou, o horário do seu último envio (para evitar spam) e o que você envia: notícias, fotos e comentários. A senha fica protegida no serviço de login do Google e nós não temos acesso a ela.</p>
    <h2>Para que usamos</h2><p>Para manter sua conta, analisar e publicar o que você envia (execução do serviço que você pediu) e para proteger o portal contra abuso e fraude (legítimo interesse). Também podemos guardar informações quando a lei exigir.</p>
    <h2>O que fica público</h2><p>Seu nome e o conteúdo de notícias e comentários aprovados. Seu e-mail nunca é mostrado. As fotos são convertidas antes do envio, o que remove dados ocultos como a localização de onde foram tiradas.</p>
    <h2>Com quem compartilhamos</h2><p>Usamos o Firebase, do Google, para login e banco de dados, e o GitHub Pages para hospedar o site. Eles tratam dados técnicos, como o endereço IP, para entregar e proteger o serviço, e mantêm servidores fora do Brasil, inclusive nos Estados Unidos. Ao tocar em WhatsApp ou Instagram, valem as regras desses aplicativos.</p>
    <h2>Por quanto tempo</h2><p>Enquanto sua conta existir. Ao excluir a conta, apagamos na hora seu cadastro, envios e comentários. Notícias já publicadas continuam no portal como conteúdo jornalístico, e você pode pedir a retirada do seu nome.</p>
    <h2>Seus direitos</h2><p>A Lei Geral de Proteção de Dados (Lei 13.709/2018) garante acesso, correção, portabilidade, eliminação, informação e oposição. Em <a href="#conta">Minha conta</a> você mesmo corrige o nome, baixa seus dados e exclui a conta. Para os demais pedidos, fale com a gente. Você também pode recorrer à Autoridade Nacional de Proteção de Dados (ANPD).</p>
    <h2>Menores de idade</h2><p>O cadastro é só para maiores de 18 anos. Não publicamos foto ou nome de criança ou adolescente enviado por leitor sem autorização do responsável.</p></div></article>` }),
  termos: () => ({ nav: "mais", title: "Termos de uso", html: UI.pageHead("Termos de uso", `Valem a partir de ${SITE.termsDate}.`) + `<article class="card article"><div class="prose" style="margin:0">
    <h2>Enviar notícias e comentários</h2><p>Você responde pelo que envia. Mande informações verdadeiras e fotos suas ou com autorização de uso. Não são aceitos ofensa, discriminação, ameaça, exposição da vida privada, propaganda disfarçada, conteúdo sexual ou ilegal.</p>
    <h2>Revisão</h2><p>Tudo passa pela redação, que pode aprovar, recusar ou editar título, texto e foto antes de publicar. O envio não garante publicação nem gera pagamento. O conteúdo aprovado é identificado como enviado por leitor.</p>
    <h2>Autorização</h2><p>Ao enviar, você continua dono do conteúdo e autoriza o portal a publicá-lo, adaptá-lo e divulgá-lo em suas páginas e redes, sem custo.</p>
    <h2>Sua conta</h2><p>Não compartilhe sua senha nem crie conta em nome de outra pessoa. Contas usadas para abuso podem ser bloqueadas.</p>
    <h2>Anúncios</h2><p>Conteúdo pago leva sempre o selo Patrocinado. Produtos, vagas e serviços anunciados são responsabilidade de quem anuncia.</p>
    <h2>Pedir correção ou remoção</h2><p>Se uma publicação tem erro ou atinge você, fale pelo WhatsApp ${esc(SITE.newsroomPhone)} com o link da página.</p></div></article>` }),
});

const Reader = {
  async send() {
    const form = $("editor"), v = state.draft.v, t = (k) => String(v[k] || "").trim();
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    const bad = t("title").length < 10 ? ["title", "Escreva um título com pelo menos 10 letras."] : t("description").length < 10 ? ["description", "Escreva um resumo com pelo menos 10 letras."] : !v.image ? ["image", "Escolha uma foto."] : t("body").length < 50 ? ["body", "Conte um pouco mais: o texto precisa de pelo menos 50 letras."] : !v.rights ? ["rights", "Confirme que você pode usar a foto e que as informações são verdadeiras."] : null;
    if (bad) { fail(form, bad[1]); $(`f-${bad[0]}`)?.setAttribute("aria-invalid", "true"); $(`f-${bad[0]}`)?.focus(); return; }
    const btn = form.querySelector(".actions .btn"); if (btn.disabled) return; btn.disabled = true;
    try { await DB.submit({ title: t("title"), description: t("description"), body: t("body"), category: v.category, image: v.image, photo: v.photo }, state.user); }
    catch (e) { btn.disabled = false; return fail(form, e.code === "permission-denied" ? "Não foi possível enviar. Se você acabou de mandar outra notícia, espere 5 minutos e tente de novo." : "Não foi possível enviar. Confira a internet e tente de novo."); }
    state.draft = null; toast("Notícia enviada para aprovação"); go("conta");
  },
};

/* Compartilhar: WhatsApp, Instagram (imagem pronta para story) e link. */
const newsUrl = (id) => `${location.origin}${location.pathname}#noticia-${id}`;
async function storyImage(n) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), im = new Image(); c.width = 1080; c.height = 1920;
  g.fillStyle = "#14213D"; g.fillRect(0, 0, 1080, 1920);
  try { im.src = (await DB.photo(n.id).catch(() => null)) || n.image; await im.decode(); const k = Math.max(1080 / im.width, 1150 / im.height), w = im.width * k, h = im.height * k; g.save(); g.beginPath(); g.rect(0, 0, 1080, 1150); g.clip(); g.drawImage(im, (1080 - w) / 2, (1150 - h) / 2, w, h); g.restore(); } catch (e) { /* segue sem foto */ }
  await document.fonts.load("700 60px Inter").catch(() => {});
  g.font = "600 34px Inter, Arial"; const bw = g.measureText(n.category).width + 56; g.fillStyle = "#0862C9"; g.beginPath(); g.roundRect(80, 1215, bw, 66, 33); g.fill(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(n.category, 108, 1249);
  let size = 72, lines; do { g.font = `700 ${size}px Inter, Arial`; lines = []; let l = ""; for (const w of n.title.split(/\s+/)) { if (l && g.measureText(`${l} ${w}`).width > 920) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } lines.push(l); size -= 4; } while (lines.length > 5 && size > 44);
  lines.forEach((l, i) => g.fillText(l, 80, 1350 + i * (size + 4) * 1.18));
  g.font = "700 40px Inter, Arial"; g.fillText(SITE.name, 80, 1780); g.font = "400 32px Inter, Arial"; g.fillStyle = "#BBD5F5"; g.fillText("Leia a notícia completa no portal", 80, 1832);
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(new File([b], `noticia-${n.id}.jpg`, { type: "image/jpeg" })) : no(new Error("imagem")), "image/jpeg", 0.9));
}
function shareBox(n) {
  const d = $("dialog"), url = newsUrl(n.id), story = storyImage(n); story.catch(() => {});
  d.innerHTML = `<form method="dialog"><h2>Compartilhar</h2><p>${esc(n.title)}</p><div class="share"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(`*${n.title}*\n\n${n.description}\n\n${url}`)}" target="_blank" rel="noopener noreferrer">${brandIcon("whatsapp")}WhatsApp</a>
    <button type="button" class="btn" id="sh-insta">${brandIcon("instagram")}Instagram</button><button type="button" class="btn sec" id="sh-link">${icon("link")}Copiar link</button></div><p id="sh-note" class="note" hidden></p><div class="actions"><button class="btn sec">Fechar</button></div></form>`;
  const note = (t) => { $("sh-note").textContent = t; $("sh-note").hidden = false; }, copy = () => navigator.clipboard.writeText(url).then(() => true, () => false);
  $("sh-link").onclick = async () => note(await copy() ? "Link copiado." : url);
  $("sh-insta").onclick = async () => {
    let file; try { file = await story; } catch (e) { return note("Não foi possível criar a imagem."); }
    const copied = await copy();
    if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [file] }); return note(copied ? "No Instagram, use a figurinha Link e cole o endereço, que já está copiado." : `Link da notícia: ${url}`); } catch (e) { if (e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    note(`Imagem baixada${copied ? " e link copiado" : ""}. Publique a imagem no story e cole o link na figurinha Link.`);
  };
  d.onclose = null; d.showModal();
}
