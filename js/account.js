/* Conta do leitor: cadastro, login, envio de notícias, privacidade e exclusão dos dados. */
const digits = (v) => String(v).replace(/\D/g, "").slice(0, 11);
const maskCpf = (v) => digits(v).replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
const hideCpf = (v) => v ? `***.${v.slice(3, 6)}.${v.slice(6, 9)}-**` : "";
const cpfOk = (c) => /^\d{11}$/.test(c) && !/^(\d)\1+$/.test(c) && [9, 10].every((n) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); return s * 10 % 11 % 10 === +c[n]; });
const cpfField = `<div class="field"><label for="s-cpf">CPF</label><input id="s-cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00"><small>Identifica quem é responsável pelo que envia. Nunca é mostrado no portal.</small></div>`;

/* O que o leitor pode enviar pelo site. A chave é a coleção onde o conteúdo aprovado é publicado. */
const KINDS = {
  news: { slug: "noticia", label: "Notícia", icon: "news", title: "Envie sua notícia", text: "Viu algo importante na cidade? Conte para a gente.", list: "noticias" },
  events: { slug: "evento", label: "Evento", icon: "calendar", title: "Divulgue seu evento", text: "Coloque festa, jogo, curso ou feira na agenda da cidade.", list: "eventos" },
  classifieds: { slug: "classificado", label: "Classificado", icon: "tag", title: "Anuncie seu classificado", text: "Quer vender, alugar ou trocar? Envie seu anúncio.", list: "classificados" },
  jobs: { slug: "vaga", label: "Vaga", icon: "briefcase", title: "Divulgue sua vaga", text: "Sua empresa está contratando? Envie a vaga.", list: "empregos" },
  ads: { slug: "anuncio", label: "Anúncio", icon: "megaphone", title: "Anuncie sua empresa", text: "O anúncio é pago. Analisamos seu pedido e falamos com você pelo telefone informado para combinar os valores antes de publicar.", list: "inicio" },
};
const kindOf = (x) => KINDS[x.kind] ? x.kind : "news";
const subTitle = (x) => x[SCHEMA[kindOf(x)].name];
const STATUS = { pendente: ["Em análise", "draft"], aprovada: ["Publicado", "ok"], recusada: ["Não publicado", "ads"] };
const passOk = (p) => p.length >= 8 && /[A-Za-zÀ-ÿ]/.test(p) && /\d/.test(p);
const input = (id, label, type, auto, hint = "") => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${auto}">${hint ? `<small>${hint}</small>` : ""}</div>`;
const authCard = (title, text, form) => ({ layout: "single", title, html: `<section class="card login"><h1>${title}</h1><p>${text}</p>${form}</section>` });

/* Aviso de spam: os e-mails de confirmação e de nova senha às vezes caem na caixa de spam. */
const spamTip = (what = "o e-mail") => `<span class="spam-tip" role="note">${icon("mail", 20)}<span><b>Não chegou em 2 minutos? Olhe a caixa de Spam ou Lixo eletrônico.</b>Se ${what} estiver lá, toque em "Não é spam" para que os próximos cheguem na sua caixa de entrada.</span></span>`;

/* Navegador de dentro do Instagram, Facebook ou WhatsApp: o Google não deixa entrar por ele. */
const inApp = () => /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent);
const googleBtn = (label) => inApp()
  ? `<p class="gbox">${GOOGLE_G}<span>Para ${label.toLowerCase()} com Google, abra o site no Chrome ou no Safari. No Instagram ou WhatsApp, toque nos <b>três pontinhos</b> e em <b>Abrir no navegador</b>.</span></p>`
  : `<button type="button" class="btn gbtn" data-act="google">${GOOGLE_G}${label} com Google</button>`;
const orLine = `<div class="or"><span>ou com e-mail e senha</span></div>`;

/* Botão que abre o e-mail da pessoa já na busca ou na pasta de spam, para quem não sabe procurar. */
function mailApp(email) {
  const d = (email.split("@")[1] || "").toLowerCase();
  if (/^(gmail|googlemail)\.com$/.test(d)) return ["Abrir o Gmail", "https://mail.google.com/mail/u/0/#search/in%3Aanywhere+%22Carlos+Chagas%22"];
  if (/^(hotmail|outlook|live|msn)\.(com|com\.br)$/.test(d)) return ["Abrir o Outlook", "https://outlook.live.com/mail/0/junkemail"];
  if (/^(yahoo|ymail)\.com(\.br)?$/.test(d)) return ["Abrir o Yahoo Mail", "https://mail.yahoo.com/"];
  if (/^(icloud|me|mac)\.com$/.test(d)) return ["Abrir o iCloud Mail", "https://www.icloud.com/mail"];
  if (/^(uol|bol)\.com\.br$/.test(d)) return ["Abrir o e-mail UOL", "https://email.uol.com.br/"];
  return null;
}
/* Tela de confirmação pensada para quem não tem costume: passos curtos, botão que abre o e-mail
   e a tela muda sozinha quando o link é tocado (app.js confere a cada poucos segundos). */
function verifyCard(u) {
  const app = mailApp(u.email), sent = state.mailTo && state.mailTo !== u.email ? state.mailTo : u.email;
  return `<section class="card verify" data-verify-wait><span class="verify-art" aria-hidden="true">${icon("mail", 30)}</span>
    <h2>Falta só confirmar seu e-mail</h2><p>Mandamos um link para <b>${esc(sent)}</b>.${sent !== u.email ? " Ao tocar nele, seu e-mail será trocado e confirmado." : ""}</p>
    <ol class="verify-steps"><li><span><b>Abra seu e-mail</b>${app ? ` no ${esc(app[0].replace("Abrir o ", ""))}` : ""}.</span></li>
      <li><span><b>Procure a mensagem da Central Carlos Chagas.</b> Se não estiver na caixa de entrada, olhe a pasta <b>Spam</b> ou <b>Lixo eletrônico</b>.</span></li>
      <li><span><b>Toque no link</b> da mensagem. Esta tela muda sozinha quando der certo.</span></li></ol>
    ${/@(gmail|googlemail)\.com$/i.test(u.email) && !inApp() ? `<div class="gquick"><b>Usa Gmail? Pule esta etapa.</b><span>Entre com a sua conta Google e a confirmação é feita na hora.</span>${googleBtn("Continuar")}</div>` : ""}
    <div class="actions verify-actions">${app ? `<a class="btn" href="${app[1]}" target="_blank" rel="noopener noreferrer">${icon("mail", 18)}${esc(app[0])}</a>` : ""}
      <button class="btn ${app ? "sec" : ""}" data-act="resend">Enviar o link de novo</button><button class="btn sec" data-act="change-email">Errei o e-mail</button></div>
    <p class="verify-wait"><span class="spin" aria-hidden="true"></span>Esperando você tocar no link…</p>
    <p class="verify-help">Não chegou depois de 5 minutos, nem no spam? Fale com a redação no <a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp ${esc(SITE.newsroomPhone)}</a>.</p></section>`;
}

/* O que falta para a pessoa poder enviar conteúdo. Devolve "" quando está tudo certo. */
function accountGate(what) {
  const u = state.user;
  if (!u) return UI.empty(`Entre para ${what}`, "Criar a conta é rápido e gratuito.", `<div class="actions" style="justify-content:center"><a class="btn" href="#cadastro">Criar conta</a><a class="btn sec" href="#entrar">Já tenho conta</a></div>`);
  if (!u.verified && !u.admin) return verifyCard(u);
  if (!u.hasProfile && !u.admin) return UI.empty("Complete seu cadastro", "Falta informar seu nome e CPF e aceitar os termos.", `<a class="btn" href="#conta">Completar cadastro</a>`);
  return "";
}
const commentForm = (id) => {
  if (isAdmin()) return "";
  if (!state.user) return `<p style="margin-bottom:12px"><a href="#entrar">Entre</a> ou <a href="#cadastro">crie uma conta</a> para comentar.</p>`;
  if (!state.user.verified || !state.user.hasProfile) return `<p style="margin-bottom:12px">Para comentar, <a href="#conta">confirme seu e-mail e complete o cadastro</a>.</p>`;
  return `<form class="form" id="comment-form" data-id="${esc(id)}" novalidate style="margin-bottom:16px"><div class="field"><label for="c-text">Comentar como ${esc(state.user.name)}</label><textarea id="c-text" rows="3" maxlength="500"></textarea></div><p class="err" role="alert" hidden></p><div class="actions" style="align-items:center"><button class="btn">Enviar comentário</button><small>O comentário aparece depois de aprovado pela redação.</small></div></form>`;
};
const consent = `<label class="check"><input type="checkbox" id="s-ok"><span>Tenho 18 anos ou mais e aceito os <a href="./#termos" target="_blank" rel="noopener">Termos de uso</a> e a <a href="./#privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>`;

/* Campos do formulário do leitor: os mesmos do painel, sem o que só a redação decide. */
const readerFields = (kind) => [...(kind === "news" ? [F("title", "Título", "text", { max: 110 }), F("description", "Resumo", "area", { rows: 2, max: 220 }), F("category", "Editoria", "select", { options: cats }), F("byline", "Autor", "text", { max: 60, required: false, hint: "Nome que aparece como autor da notícia. Deixe em branco para usar o nome da sua conta." }), F("image", "Foto", "image"),
  F("body", "O que aconteceu", "area", { rows: 8, max: 8000, hint: "Conte o quê, onde, quando e quem. Separe os parágrafos com uma linha em branco." })] : SCHEMA[kind].fields),
  F("rights", kind === "jobs" ? "A vaga é real e tenho autorização para divulgá-la." : "A foto é minha ou tenho autorização para usá-la, e as informações são verdadeiras.", "check")];

Object.assign(Pages, {
  entrar: () => authCard("Entrar", "O jeito mais fácil é com a sua conta Google.", `${googleBtn("Entrar")}${orLine}<form class="form" id="login-form" novalidate>${input("l-email", "E-mail", "email", "username")}${input("l-pass", "Senha", "password", "current-password")}
    <label class="check"><input type="checkbox" id="l-keep"><span>Manter conectado neste aparelho</span></label><p class="err" role="alert" hidden></p><button class="btn">Entrar</button>
    <div class="actions" style="justify-content:space-between"><button type="button" class="link" data-act="reset-pass">Esqueci minha senha</button><a class="link" style="display:flex;align-items:center" href="#cadastro">Criar conta</a></div></form>`),
  cadastro: () => authCard("Criar conta", "Para publicar e comentar no portal. Com o Google é na hora, sem precisar confirmar e-mail.", `${googleBtn("Continuar")}${orLine}<form class="form" id="signup-form" novalidate>${input("s-name", "Nome que aparece no portal", "text", "name")}${cpfField}${input("s-email", "E-mail", "email", "email", "Nunca é mostrado no portal.")}${input("s-pass", "Senha", "password", "new-password", "Pelo menos 8 caracteres, com letras e números.")}
    ${consent}<p class="err" role="alert" hidden></p><button class="btn">Criar conta</button><p style="font-size:var(--fs-sm)">Já tem conta? <a href="#entrar">Entrar</a></p></form>`),

  publicar(slug) {
    const kind = Object.keys(KINDS).find((k) => KINDS[k].slug === slug);
    if (!kind) return { nav: "publicar", html: UI.pageHead("Publicar", "Escolha o que você quer enviar. A redação revisa, pode editar o texto e publica se for aprovado. Acompanhe tudo em Minha conta.", "", "publicar") + `<div class="grid choose">${Object.values(KINDS).map((k) => `<article class="card tile" data-cat="${{ noticia: "noticias", evento: "eventos", vaga: "empregos", classificado: "classificados", anuncio: "publicidade" }[k.slug] || "publicar"}"><div><span class="cat-icon lg" aria-hidden="true">${icon(k.icon, 22)}</span><h3><a href="#publicar-${k.slug}">${k.label}</a></h3><p>${k.slug === "anuncio" ? "Divulgue sua empresa no feed, com selo de patrocinado." : k.text}</p></div></article>`).join("")}</div>` };
    const K = KINDS[kind], head = backLink("publicar", "Publicar") + UI.pageHead(K.title, `${K.text}${kind === "ads" ? "" : " A redação revisa antes de publicar."}`, "", { news: "noticias", events: "eventos", jobs: "empregos", classifieds: "classificados", ads: "publicidade" }[kind]);
    if (isAdmin()) return { nav: "publicar", html: head + UI.empty("Você é administrador", "Você publica direto pelo painel, sem aprovação.", `<a class="btn" href="#painel-${kind}-novo">${SCHEMA[kind].neu}</a>`) };
    const gate = accountGate("publicar"); if (gate) return { nav: "publicar", html: head + gate };
    const route = `publicar-${slug}`;
    if (state.draft?.route !== route) state.draft = { type: kind, id: "novo", route, reader: true, v: { ...Admin.blank(kind), photo: "", rights: false, ...(kind === "news" ? { author: state.user.name } : {}) } };
    const v = state.draft.v, fields = readerFields(kind).map((f) => Array.isArray(f) ? `<div class="row">${f.map((x) => Admin.field(x, v[x.key])).join("")}</div>` : Admin.field(f, v[f.key])).join("");
    return { nav: "publicar", html: head + `<form class="card form" id="editor" novalidate><div class="fill" id="fill"><span></span><i><b></b></i></div>${fields}<p class="err" role="alert" hidden></p><div class="actions" style="align-items:center"><button class="btn">${icon("send", 18)}Enviar para aprovação</button><small>Enviado pela conta de ${esc(state.user.name)}.</small></div></form>
      <div class="section-head"><h2>Como pode ficar</h2></div><div class="preview" style="position:static"><div id="preview">${Admin.preview()}</div></div>` };
  },

  conta(tab) {
    const u = state.user; if (!u) return Pages.entrar();
    const head = UI.pageHead("Minha conta", esc(u.email));
    if (u.admin) return { html: head + `<section class="card"><div class="prose"><p>Você entra como <b>administrador</b>. Por segurança, o acesso é encerrado depois de 1 hora sem uso.</p><div class="actions"><button class="btn sec" data-act="reset-mine">Trocar minha senha</button></div></div></section>` };
    if (!u.verified) return { html: head + accountGate("") };
    if (!u.hasProfile) return { html: head + `<form class="card form" id="profile-form" novalidate><div class="field"><label for="s-name">Nome que aparece no portal</label><input id="s-name" maxlength="40" value="${esc(u.name)}" autocomplete="name"></div>${cpfField}${consent}<p class="err" role="alert" hidden></p><div><button class="btn">Salvar</button></div></form>` };
    tab = ACC_TABS.some((t) => t[0] === tab) ? tab : "solicitacoes";
    Mine.mark(tab);
    const body = tab === "publicacoes" ? Mine.pubTab() : tab === "dados" ? Mine.dataTab() : Mine.reqTab();
    return { title: "Minha conta", html: Mine.hero() + Mine.tabs(tab) + body };
  },

  privacidade: () => ({ nav: "mais", title: "Política de Privacidade", html: UI.pageHead("Política de Privacidade", `Vale a partir de ${SITE.termsDate}.`) + `<article class="card article"><div class="prose" style="margin:0">
    <p class="lead">Coletamos o mínimo para o portal funcionar. Não vendemos dados, não usamos cookies de publicidade e não criamos perfil de quem lê.</p>
    <h2>Quem cuida dos dados</h2><p>O ${esc(SITE.name)}, portal de notícias de ${esc(SITE.city)}, é o controlador dos dados. Para qualquer assunto de privacidade, fale pelo telefone ou WhatsApp ${esc(SITE.newsroomPhone)}${SITE.newsroomEmail ? ` ou pelo e-mail ${esc(SITE.newsroomEmail)}` : ""}.</p>
    <h2>Se você só lê o portal</h2><p>Contamos visitas, leituras por editoria e se o acesso veio de celular ou computador. São totais do dia, sem nome, endereço IP, localização ou identificador seu no nosso banco. Seu navegador guarda apenas preferências do próprio portal, como as notificações já vistas, o tema e os classificados que você salvou.</p>
    <h2>Se você cria uma conta</h2><p>Guardamos nome, CPF, e-mail, data do cadastro, a versão dos termos que você aceitou, o horário do seu último envio (para evitar spam) e o que você envia: notícias, eventos, vagas, anúncios, fotos e comentários. O CPF serve só para identificar quem é responsável por cada envio. Ele nunca aparece no portal nem no painel da redação, e só é consultado se houver abuso, disputa ou ordem de autoridade. A senha fica protegida no serviço de login do Google e nós não temos acesso a ela.</p>
    <h2>Para que usamos</h2><p>Para manter sua conta, analisar e publicar o que você envia (execução do serviço que você pediu) e para proteger o portal contra abuso e fraude (legítimo interesse). Também podemos guardar informações quando a lei exigir.</p>
    <h2>O que fica público</h2><p>O conteúdo aprovado e, em notícias e comentários, seu nome. Em eventos, vagas e anúncios aparecem os contatos que você preencher. Seu e-mail de login e seu CPF nunca são mostrados. As fotos são convertidas antes do envio, o que remove dados ocultos como a localização de onde foram tiradas.</p>
    <h2>Com quem compartilhamos</h2><p>Usamos o Firebase, do Google, para login e banco de dados, e o GitHub Pages para hospedar o site. Eles tratam dados técnicos, como o endereço IP, para entregar e proteger o serviço, e mantêm servidores fora do Brasil, inclusive nos Estados Unidos. Ao tocar em WhatsApp ou Instagram, valem as regras desses aplicativos.</p>
    <h2>Por quanto tempo</h2><p>Enquanto sua conta existir. Ao excluir a conta, apagamos na hora seu cadastro, envios e comentários. O que já foi publicado continua no portal, e você pode pedir a retirada do conteúdo ou do seu nome.</p>
    <h2>Seus direitos</h2><p>A Lei Geral de Proteção de Dados (Lei 13.709/2018) garante acesso, correção, portabilidade, eliminação, informação e oposição. Em <a href="#conta">Minha conta</a> você mesmo corrige o nome, baixa seus dados e exclui a conta. Para os demais pedidos, fale com a gente. Você também pode recorrer à Autoridade Nacional de Proteção de Dados (ANPD).</p>
    <h2>Menores de idade</h2><p>O cadastro é só para maiores de 18 anos. Não publicamos foto ou nome de criança ou adolescente enviado por leitor sem autorização do responsável.</p></div></article>` }),
  termos: () => ({ nav: "mais", title: "Termos de uso", html: UI.pageHead("Termos de uso", `Valem a partir de ${SITE.termsDate}.`) + `<article class="card article"><div class="prose" style="margin:0">
    <h2>Enviar conteúdo</h2><p>Você responde pelo que envia. Mande informações verdadeiras e fotos suas ou com autorização de uso. Não são aceitos ofensa, discriminação, ameaça, exposição da vida privada, propaganda disfarçada, conteúdo sexual ou ilegal.</p>
    <h2>Revisão</h2><p>Tudo passa pela redação, que pode aprovar, recusar ou editar título, texto e foto antes de publicar. O envio não garante publicação nem gera pagamento. Notícia aprovada é identificada como enviada por leitor. Anúncios são pagos, e o valor é combinado antes da publicação.</p>
    <h2>Autorização</h2><p>Ao enviar, você continua dono do conteúdo e autoriza o portal a publicá-lo, adaptá-lo e divulgá-lo em suas páginas e redes, sem custo.</p>
    <h2>Sua conta</h2><p>Use seu próprio nome e CPF. Não compartilhe sua senha nem crie conta em nome de outra pessoa. Contas usadas para abuso podem ser bloqueadas.</p>
    <h2>Anúncios</h2><p>Conteúdo pago leva sempre o selo Patrocinado. Produtos, vagas e serviços anunciados são responsabilidade de quem anuncia.</p>
    <h2>Pedir correção ou remoção</h2><p>Se uma publicação tem erro ou atinge você, fale pelo WhatsApp ${esc(SITE.newsroomPhone)} com o link da página.</p></div></article>` }),
});

/* Barra "campos preenchidos" do formulário de envio. */
function fillBar() {
  const box = $("fill"); if (!box || !state.draft) return; const f = readerFields(state.draft.type).flat(), v = state.draft.v, n = f.filter((x) => x.type === "check" ? v[x.key] : String(v[x.key] || "").trim()).length;
  box.querySelector("span").textContent = n === f.length ? "Tudo preenchido. Pode enviar!" : `${n} de ${f.length} campos preenchidos`; box.querySelector("b").style.width = `${n / f.length * 100}%`; box.classList.toggle("ok", n === f.length);
}
const Reader = {
  async send() {
    const form = $("editor"), v = state.draft.v, t = (k) => String(v[k] || "").trim();
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    const kind = state.draft.type, fields = readerFields(kind).flat(), short = (k, n, m) => t(k) && t(k).length < n ? [k, m] : null, empty = fields.find((f) => f.type !== "check" && f.required !== false && !t(f.key));
    const bad = (empty && [empty.key, empty.type === "image" ? "Escolha uma foto." : `Preencha: ${empty.label.toLowerCase()}.`])
      || (kind === "news" && (short("byline", 2, "Escreva o nome do autor com pelo menos 2 letras.") || short("title", 10, "Escreva um título com pelo menos 10 letras.") || short("description", 10, "Escreva um resumo com pelo menos 10 letras.") || short("body", 50, "Conte um pouco mais: o texto precisa de pelo menos 50 letras.")))
      || (kind === "events" && t("date") < Admin.today() && ["date", "A data do evento já passou."]) || (!v.rights && ["rights", "Marque a confirmação no fim do formulário."]);
    if (bad) { fail(form, bad[1]); $(`f-${bad[0]}`)?.setAttribute("aria-invalid", "true"); $(`f-${bad[0]}`)?.focus(); return; }
    const btn = form.querySelector(".actions .btn"); if (btn.disabled) return; btn.disabled = true;
    const data = { ...Object.fromEntries(fields.filter((f) => f.key !== "rights" && t(f.key)).map((f) => [f.key, t(f.key)])), kind, photo: v.photo };
    /* Enquanto as regras novas (campo de autor) não estiverem publicadas no Firebase, o autor vai no fim do texto. */
    try { await DB.submit(data, state.user).catch(async (e) => { if (e.code !== "permission-denied" || !data.byline) throw e; const { byline, ...rest } = data; await DB.submit({ ...rest, body: `${rest.body}\n\nAutor: ${byline}` }, state.user); }); }
    catch (e) { btn.disabled = false; return fail(form, e.code === "permission-denied" ? "Não foi possível enviar. Se você acabou de enviar outro conteúdo, espere 5 minutos e tente de novo." : "Não foi possível enviar. Confira a internet e tente de novo."); }
    state.draft = null; toast("Enviado para aprovação"); go("conta-solicitacoes");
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


/* ---------- Minha conta: solicitações, publicações e avisos ----------
   Cada envio e comentário guarda reviewedAt quando a redação decide. O que foi decidido
   depois da última visita à aba é "novo" e soma nos avisos do sino, do perfil e das abas. */
const ACC_TABS = [["solicitacoes", "Solicitações", "inbox", "Solicitações"], ["publicacoes", "Minhas publicações", "grid", "Publicações"], ["dados", "Meus dados", "user", "Dados"]];
const KIND_CAT = { news: "noticias", events: "eventos", jobs: "empregos", classifieds: "classificados", ads: "publicidade", comment: "comunidade" };
const REQ_FILTERS = ["Todos", "Em análise", "Publicado", "Não publicado"];
const Mine = {
  key: () => `mc-acc-${state.user.uid}`,
  seen() { try { return JSON.parse(store.get(Mine.key())) || {}; } catch (e) { return {}; } },
  /* Ao abrir a aba, o que era novo continua destacado até o fim da visita. */
  mark(tab) {
    if (tab === "dados") return; const map = { solicitacoes: "req", publicacoes: "pub" }[tab], s = Mine.seen();
    state.accNew = state.accNew || { req: new Set(), pub: new Set() };
    Mine.fresh(map).forEach((x) => state.accNew[map].add(x.id));
    s[map] = Date.now(); store.set(Mine.key(), JSON.stringify(s));
  },
  isNew: (map, id) => !!state.accNew?.[map]?.has(id),

  /* Envios e comentários num formato só. */
  requests() {
    if (!state.user || state.user.admin) return [];
    const subs = DB.mine().map((x) => { const k = kindOf(x), r = SCHEMA[k].route; return { id: x.id, kind: k, label: KINDS[k].label, title: subTitle(x), image: x.image, status: x.status || "pendente", createdAt: x.createdAt, reviewedAt: x.reviewedAt, reason: x.reason, href: x.newsId ? `#${r ? `${r}-${x.newsId}` : KINDS[k].list}` : "", del: "del-sub" }; });
    const coms = DB.myComments().map((c) => ({ id: c.id, kind: "comment", label: "Comentário", title: `“${c.text}”`, on: DB.get("news", c.newsId)?.title, status: c.approved ? "aprovada" : c.rejected ? "recusada" : "pendente", createdAt: c.createdAt, reviewedAt: c.reviewedAt, href: c.approved ? `#noticia-${c.newsId}` : "", del: "del-my-comment" }));
    return [...subs, ...coms].sort((a, b) => (b.reviewedAt || b.createdAt) - (a.reviewedAt || a.createdAt));
  },
  published: () => DB.mine().filter((x) => x.status === "aprovada" && x.newsId).sort((a, b) => (b.reviewedAt || b.createdAt) - (a.reviewedAt || a.createdAt)),
  /* Decididos depois da última visita: "req" conta tudo, "pub" só o que foi ao ar. */
  fresh(map) {
    if (!state.user || state.user.admin) return [];
    const t = Mine.seen()[map] || 0, list = map === "pub" ? Mine.published().map((x) => ({ ...x, status: "aprovada" })) : Mine.requests();
    return list.filter((x) => x.status !== "pendente" && x.reviewedAt > t);
  },
  counts: () => ({ req: Mine.fresh("req").length, pub: Mine.fresh("pub").length }),

  hero() {
    const u = state.user, list = Mine.requests(), n = (st) => list.filter((x) => x.status === st).length;
    const stat = (v, t, st) => `<button class="acc-stat" data-act="acc-filter" data-value="${t}" data-st="${st}"><b>${v}</b><span>${t}</span></button>`;
    return `<section class="card acc-hero"><div class="acc-who"><span class="avatar lg">${esc(initials(u.name))}</span><div><h1>Olá, ${esc(u.name.split(" ")[0])}</h1><p>O que você enviou e o que já está no ar.</p></div><a class="btn" href="#publicar">${icon("send", 18)}Publicar</a></div>
      <div class="acc-stats">${stat(n("pendente"), "Em análise", "draft")}${stat(n("aprovada"), "Publicado", "ok")}${stat(n("recusada"), "Não publicado", "ads")}</div></section>`;
  },
  tabs(active) {
    const c = Mine.counts(), num = { solicitacoes: c.req, publicacoes: c.pub };
    return `<nav class="acc-tabs" aria-label="Minha conta">${ACC_TABS.map(([k, t, i, sh]) => `<a href="#conta-${k}" ${k === active ? 'aria-current="page"' : ""}>${icon(i, 18)}<span class="long">${t}</span><span class="short">${sh}</span>${num[k] && k !== active ? `<span class="count" aria-label="${num[k]} novidades">${num[k]}</span>` : ""}</a>`).join("")}</nav>`;
  },
  thumb: (x) => x.image ? `<span class="acc-thumb">${UI.img(x.image)}</span>` : `<span class="acc-thumb ico">${UI.catIcon(KIND_CAT[x.kind], 22, "lg", x.kind === "comment" ? "comment" : KINDS[x.kind]?.icon)}</span>`,

  reqTab() {
    const all = Mine.requests(), f = REQ_FILTERS.includes(state.filters.req) ? state.filters.req : "Todos", match = { "Em análise": "pendente", Publicado: "aprovada", "Não publicado": "recusada" }[f];
    const list = match ? all.filter((x) => x.status === match) : all;
    if (!all.length) return UI.empty("Nenhuma solicitação ainda", "Quando você enviar uma notícia, evento, vaga, classificado, anúncio ou comentário, acompanha a análise da redação por aqui.", `<a class="btn" href="#publicar">Publicar agora</a>`);
    return `<div class="acc-bar"><h2>Solicitações</h2><small>Notícias, eventos, vagas, classificados, anúncios e comentários enviados para a redação.</small></div>${UI.chips("req", REQ_FILTERS, f)}
      <div class="acc-list">${list.map((x) => { const [t, c] = STATUS[x.status] || STATUS.pendente, nw = Mine.isNew("req", x.id); return `<article class="card acc-card${nw ? " is-new" : ""}" data-cat="${KIND_CAT[x.kind]}">${Mine.thumb(x)}
        <div class="acc-body"><div class="acc-top">${UI.badge(x.label, "", KIND_CAT[x.kind])}${nw ? `<span class="new-pill">Novo</span>` : ""}</div>
        <h3>${x.href ? `<a href="${esc(x.href)}">${esc(x.title)}</a>` : esc(x.title)}</h3>${x.on ? `<p class="acc-on">Na notícia: ${esc(x.on)}</p>` : ""}
        <div class="meta"><span>${icon("clock", 15)}Enviado ${timeAgo(x.createdAt).toLowerCase()}</span>${x.reviewedAt ? `<span>${x.status === "aprovada" ? "Aprovado" : "Analisado"} ${timeAgo(x.reviewedAt).toLowerCase()}</span>` : ""}</div>
        ${Mine.steps(x.status)}${x.status === "recusada" ? `<p class="acc-reason">${x.reason ? `Motivo: ${esc(x.reason)}` : "A redação não informou o motivo."}</p>` : ""}</div>
        <div class="acc-side">${UI.badge(t, c)}${x.kind === "comment" && x.status === "aprovada" ? "" : `<button class="icon-btn" data-act="${x.del}" data-id="${esc(x.id)}" aria-label="Excluir" title="Excluir">${icon("trash", 18)}</button>`}</div></article>`; }).join("") || `<div class="card empty"><p>Nada com a situação “${esc(f)}”.</p></div>`}</div>`;
  },
  /* Linha do tempo curta: enviado, em análise, resultado. */
  steps(st) {
    const done = st === "pendente" ? 1 : 2, end = st === "recusada" ? "Não publicado" : "Publicado";
    return `<ol class="acc-steps" data-st="${st}">${["Enviado", "Em análise", end].map((t, i) => `<li class="${i <= done ? "on" : ""}">${t}</li>`).join("")}</ol>`;
  },

  pubTab() {
    const all = Mine.published().map((x) => { const k = kindOf(x), live = DB.get(k, x.newsId); return { x, k, live }; });
    if (!all.length) return UI.empty("Nada publicado ainda", "O que a redação aprovar aparece aqui, com link para a página no portal.", `<a class="btn" href="#publicar">Publicar agora</a>`);
    const labels = { news: "Notícias", events: "Eventos", jobs: "Vagas", classifieds: "Classificados", ads: "Anúncios" }, kinds = Object.keys(labels).filter((k) => all.some((i) => i.k === k));
    const f = ["Todos", ...kinds.map((k) => labels[k])].includes(state.filters.pub) ? state.filters.pub : "Todos", list = f === "Todos" ? all : all.filter((i) => labels[i.k] === f);
    return `<div class="acc-bar"><h2>Minhas publicações</h2><small>O que foi aprovado e está ou esteve no portal.</small></div>${UI.chips("pub", ["Todos", ...kinds.map((k) => labels[k])], f)}
      <div class="acc-grid">${list.map(({ x, k, live }) => {
        const s = SCHEMA[k], d = live || x, gone = !live, ended = k === "events" && live && live.date < Admin.today(), nw = Mine.isNew("pub", x.id);
        const [t, c] = gone ? ["Retirado do portal", "ads"] : ended ? ["Encerrado", "draft"] : ["No ar", "ok"];
        const info = { news: () => `${esc(d.category || "")} · ${plural(d.views || 0, "leitura", "leituras")}`, events: () => `${eventDate(d.date)}, ${esc(d.time)}`, jobs: () => `${esc(d.company)} · ${esc(d.type)}`, classifieds: () => `${esc(d.price)} · ${esc(d.neighborhood)}`, ads: () => esc(d.business) }[k]();
        const href = gone ? "" : s.route ? `#${s.route}-${x.newsId}` : `#${KINDS[k].list}`;
        return `<article class="card acc-pub${nw ? " is-new" : ""}" data-cat="${KIND_CAT[k]}">${d.image ? UI.media(d.image, "acc-pub-img") : `<span class="acc-pub-img ico">${UI.catIcon(KIND_CAT[k], 30, "lg", KINDS[k].icon)}</span>`}
          <div class="acc-pub-body"><div class="acc-top">${UI.badge(KINDS[k].label, "", KIND_CAT[k])}${UI.badge(t, c)}${nw ? `<span class="new-pill">Novo</span>` : ""}</div>
          <h3>${href ? `<a href="${esc(href)}">${esc(d[s.name])}</a>` : esc(d[s.name])}</h3><div class="meta"><span>${info}</span></div>
          <div class="meta"><span>${icon("check", 15)}Publicado ${timeAgo(x.reviewedAt || d.createdAt || x.createdAt).toLowerCase()}</span></div></div></article>`;
      }).join("") || `<div class="card empty"><p>Nada em “${esc(f)}”.</p></div>`}</div>`;
  },

  dataTab() {
    const u = state.user;
    return `<form class="card form" id="name-form" novalidate><h2 class="side-title" style="margin:0">Meus dados</h2><div class="field"><label for="p-name">Nome que aparece no portal</label><input id="p-name" maxlength="40" value="${esc(u.name)}" autocomplete="name"></div><p style="font-size:var(--fs-sm)">CPF: ${hideCpf(u.cpf)}. Para corrigir, fale com a redação.</p><p class="err" role="alert" hidden></p><div class="actions"><button class="btn">Salvar nome</button><button type="button" class="btn sec" data-act="reset-mine">Trocar senha</button></div></form>
      <section class="card"><h2 class="side-title">Privacidade</h2><p style="font-size:var(--fs-sm);margin-bottom:14px">Você pode baixar tudo o que guardamos sobre você ou excluir sua conta a qualquer momento. Veja a <a href="#privacidade">Política de Privacidade</a>.</p><div class="actions"><button class="btn sec" data-act="export-data">${icon("download", 18)}Baixar meus dados</button><button class="btn danger" data-act="delete-account">Excluir minha conta</button></div></section>`;
  },

  /* Avisos para o sino: o que mudou desde a última visita às abas. */
  notes() {
    const fem = ["news", "jobs"], word = (x) => (x.status === "aprovada" ? "publicad" : "não publicad") + (fem.includes(x.kind) ? "a" : "o");
    return Mine.fresh("req").slice(0, 5).map((x) => `<a class="menu-item" href="#conta-solicitacoes">${UI.catIcon(x.status === "aprovada" ? "utilidade" : "saude", 18, "", x.status === "aprovada" ? "check" : "x")}<span>${esc(x.label)} ${word(x)}<small>${esc(x.title.slice(0, 70))} · ${timeAgo(x.reviewedAt)}</small></span></a>`).join("");
  },
};
