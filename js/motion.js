/* Movimento do portal: gota da barra do celular, pílulas dos menus e animações de rolagem.
   Quem ativou "reduzir movimento" no aparelho vê tudo parado, já no lugar final. */
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Gota (barra do celular) ----------
   Duas bolas com mola: a da frente sai na hora e a de trás demora. Entre elas há um "pescoço"
   líquido que estica, rompe quando fica longo e se junta de novo na chegada. */
const Drop = (() => {
  const R = 22, NECK = 92, HOME = { inicio: 0, empregos: 1, publicar: 2, utilidade: 3 };
  let at = -1, raf = 0, last = 0, Y = 30;
  const a = { x: 0, v: 0 }, b = { x: 0, v: 0 }, s = { x: R, v: 0 };
  const el = (id) => document.getElementById(id), n1 = (v) => v.toFixed(1);
  const circle = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`;
  function neck(x1, y1, r1, x2, y2, r2) {
    const d = Math.hypot(x2 - x1, y2 - y1), v = .5; if (d > NECK || d <= Math.abs(r1 - r2) + .5) return "";
    const u1 = d < r1 + r2 ? Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d)) : 0, u2 = d < r1 + r2 ? Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d)) : 0;
    const t = Math.atan2(y2 - y1, x2 - x1), m = Math.acos((r1 - r2) / d), P = Math.PI, w = (x, y, g, r) => [x + Math.cos(g) * r, y + Math.sin(g) * r];
    const g1 = t + u1 + (m - u1) * v, g2 = t - u1 - (m - u1) * v, g3 = t + P - u2 - (P - u2 - m) * v, g4 = t - P + u2 + (P - u2 - m) * v;
    const p1 = w(x1, y1, g1, r1), p2 = w(x1, y1, g2, r1), p3 = w(x2, y2, g3, r2), p4 = w(x2, y2, g4, r2);
    const k = Math.min(v * 2.4, Math.hypot(p1[0] - p3[0], p1[1] - p3[1]) / (r1 + r2)) * Math.min(1, d * 2 / (r1 + r2)), f = (p) => `${n1(p[0])} ${n1(p[1])}`;
    return `M${f(p1)}C${f(w(...p1, g1 - P / 2, r1 * k))} ${f(w(...p3, g3 + P / 2, r2 * k))} ${f(p3)}L${f(p4)}C${f(w(...p4, g4 - P / 2, r2 * k))} ${f(w(...p2, g2 + P / 2, r1 * k))} ${f(p2)}Z`;
  }
  function paint() {
    const d = Math.abs(a.x - b.x), r1 = Math.max(8, s.x), r2 = Math.max(6, s.x - d * .15), y1 = Y + Math.min(3, d * .03), y2 = Y + Math.min(6, d * .06);
    el("drop-path").setAttribute("d", circle(a.x, y1, r1) + (d > .6 ? circle(b.x, y2, r2) + neck(a.x, y1, r1, b.x, y2, r2) : ""));
  }
  /* Centro do ícone da aba: a gota fica sempre na mesma altura dos ícones. */
  const target = () => { const t = el("tabs").children[at]; if (!t) return 0; const bar = el("tabbar").getBoundingClientRect(), r = t.querySelector(".ic").getBoundingClientRect(); Y = r.top - bar.top + r.height / 2; return r.left - bar.left + r.width / 2; };
  const spring = (o, to, k, c, dt) => { o.v += ((to - o.x) * k - o.v * c) * dt; o.x += o.v * dt; };
  function step(now) {
    const x = target(), dt = 1 / 240; let left = Math.min(.05, (now - last) / 1000 || .016); last = now;
    for (; left > 0; left -= dt) {
      spring(a, x, 230, 25, dt); spring(b, a.x, 130, 19, dt);
      spring(s, Math.abs(x - a.x) > 10 ? R - 6 : R, 420, 15, dt); /* murcha na viagem e balança ao chegar */
    }
    if (Math.abs(x - a.x) + Math.abs(x - b.x) + Math.abs(R - s.x) + Math.abs(a.v) * .02 + Math.abs(b.v) * .02 + Math.abs(s.v) * .02 < .25) { set(); return; }
    paint(); raf = requestAnimationFrame(step);
  }
  function set() { cancelAnimationFrame(raf); raf = 0; a.x = b.x = target(); a.v = b.v = s.v = 0; s.x = R; paint(); }
  function to(i) {
    [...el("tabs").children].forEach((t, k) => t.classList.toggle("on", k === i));
    const first = at < 0 || !el("tabs").offsetWidth; if (i === at && !first) return; at = i;
    if (first || still()) return set();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }
  addEventListener("resize", () => { if (at >= 0) set(); });
  return { to, nav: (nav) => to(HOME[nav] ?? 4), set, busy: () => !!raf };
})();

/* ---------- Pílula dos menus (computador e gaveta) ----------
   Desliza do item anterior ao novo, esticando no caminho. */
const Pill = {
  was: null,
  glide(el, from, to, axis) {
    Object.assign(el.style, { left: `${to.l}px`, top: `${to.t}px`, width: `${to.w}px`, height: `${to.h}px` });
    if (still()) return;
    if (!from) { el.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.34,1.4,.5,1)" }); return; }
    const p = (o) => ({ left: `${o.l}px`, top: `${o.t}px`, width: `${o.w}px`, height: `${o.h}px` }), l = Math.min(from.l, to.l), t = Math.min(from.t, to.t);
    const mid = axis === "x" ? { l, t: to.t + 4, w: Math.max(from.l + from.w, to.l + to.w) - l, h: to.h - 8 } : { l: to.l + 8, t, w: to.w - 16, h: Math.max(from.t + from.h, to.t + to.h) - t };
    el.animate([p(from), { ...p(mid), offset: .45 }, p(to)], { duration: 460, easing: "cubic-bezier(.3,.9,.3,1)" });
  },
  /* Menu do computador: o HTML é refeito a cada página, então guardamos a posição anterior. */
  nav() {
    const ul = document.querySelector("#nav ul"), on = ul?.querySelector(".nav-item[aria-current]"); if (!on || !ul.offsetWidth) { Pill.was = null; return; }
    const u = ul.getBoundingClientRect(), r = on.getBoundingClientRect(), to = { l: r.left - u.left, t: r.top - u.top, w: r.width, h: r.height }, li = document.createElement("li");
    li.className = "nav-pill"; li.setAttribute("aria-hidden", "true"); li.dataset.cat = on.dataset.cat; ul.prepend(li);
    const same = Pill.was && Math.abs(Pill.was.l - to.l) < 1; Pill.glide(li, Pill.was || to, to, "x"); if (same || !Pill.was) li.getAnimations().forEach((x) => x.finish()); Pill.was = to;
  },
  box: (a) => ({ l: a.offsetLeft, t: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight }),
  drawer() {
    const nav = document.querySelector("#drawer nav"), on = nav.querySelector(".side-link[aria-current]"), i = document.createElement("i"); i.className = "dr-pill"; nav.append(i);
    if (on) { i.dataset.cat = on.dataset.cat || "marca"; Object.assign(i.style, (({ l, t, w, h }) => ({ left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` }))(Pill.box(on))); } else i.hidden = true;
  },
  pick(link) {
    const nav = link.parentElement, i = nav.querySelector(".dr-pill"), on = nav.querySelector(".side-link[aria-current]"); if (!i || on === link) return false;
    on?.removeAttribute("aria-current"); link.setAttribute("aria-current", "page"); i.hidden = false; i.dataset.cat = link.dataset.cat || "marca"; Pill.glide(i, on && Pill.box(on), Pill.box(link), "y"); return true;
  },
};

/* ---------- Rolagem ---------- */
const Scroll = (() => {
  const PICK = "#main .card, #main .sec-title, #main .section-head, #main .ov, #main .top-lead, #main .pv-row, #main .promo, #main .stay, #main .police, #main .pharm, #main .util-row, #main .util-title, #main .bus, #main .m-tiles, .footer nav, .foot-brand";
  const done = (e) => e.classList.remove("rv", "in", "rv-l", "rv-r", "rv-z");
  let pending = new Set(), io = null;
  const show = (els) => els.sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top || x.getBoundingClientRect().left - y.getBoundingClientRect().left).forEach((e, i) => {
    pending.delete(e); io?.unobserve(e); e.style.setProperty("--rd", `${Math.min(i, 6) * 65}ms`); e.classList.add("in"); setTimeout(() => done(e), 700 + Math.min(i, 6) * 65);
  });
  /* Só esconde o que está abaixo da dobra: o que já aparece na tela nunca pisca. */
  function reveal() {
    io?.disconnect(); pending.forEach(done); pending = new Set(); if (still()) return;
    io = new IntersectionObserver((es) => show(es.filter((e) => e.isIntersecting).map((e) => e.target)), { rootMargin: "0px 0px -30px 0px" });
    const all = [...document.querySelectorAll(PICK)].filter((e) => !e.parentElement.closest(PICK) && !e.closest(".m-carousel, .form")), fold = innerHeight;
    all.map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.height && r.top > fold - 20).forEach(([e, r]) => {
      e.classList.add("rv"); if (e.matches(".ov, .top-lead, .stay")) e.classList.add("rv-z"); else if (e.matches(".pv-row")) e.classList.add("rv-r"); else if (e.matches(".m-row, .news, .job, .event, .sec-title")) e.classList.add("rv-l");
      pending.add(e); io.observe(e);
    });
  }
  let y0 = 0, acc = 0, tick = false;
  function frame() {
    tick = false; const y = Math.max(0, scrollY), max = document.documentElement.scrollHeight - innerHeight, h = document.getElementById("header"), top = document.getElementById("totop"), bar = document.getElementById("readbar");
    /* No celular o topo some ao descer e volta ao subir. */
    const dy = y - y0; y0 = y; acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    const busy = h.contains(document.activeElement) || h.querySelector(".search.open, .menu:not([hidden])");
    if (y < 90 || busy || innerWidth > 767) h.classList.remove("up"); else if (acc > 24) h.classList.add("up"); else if (acc < -16) h.classList.remove("up");
    top.classList.toggle("show", y > 700); top.style.setProperty("--p", max > 0 ? Math.min(1, y / max) : 0);
    const text = document.querySelector("#main .article .text"), art = bar.dataset.on === "1" && text;
    if (art) { const r = text.getBoundingClientRect(); bar.style.transform = `scaleX(${Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height))})`; } else bar.style.transform = "scaleX(0)";
    if (!still()) document.querySelectorAll("#main .hero, #main .m-banner, #main .page-head[data-cat], #main .media.cover").forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) e.style.setProperty("--py", `${(Math.max(0, 80 - r.top) * .16).toFixed(1)}px`); });
    if (max - y < 4 && pending.size) show([...pending]);
  }
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  return { reveal, frame };
})();

/* ---------- Filtros ----------
   Os cards deslizam para o novo lugar quando a lista muda (sem suporte no navegador, só troca). */
async function morph(update) {
  if (!document.startViewTransition || still()) return update();
  const tag = (on) => { [...document.querySelectorAll("#main [data-vt]")].slice(0, 24).forEach((e) => { e.style.viewTransitionName = on ? `v-${e.dataset.vt.replace(/[^\w-]/g, "_")}` : ""; }); ["header", "tabbar"].forEach((id) => { document.getElementById(id).style.viewTransitionName = on ? `v-${id}` : ""; }); };
  tag(true); const t = document.startViewTransition(async () => { await update(); tag(true); });
  try { await t.finished; } catch (e) { /* outra troca começou no meio */ } tag(false);
}

/* ---------- Início no computador ----------
   Passar o mouse numa manchete da faixa mostra a notícia no destaque grande. */
(() => {
  let timer, base = null;
  const swap = (html) => { const box = document.querySelector(".top-lead .hero"); if (!box) return; box.outerHTML = html; const n = document.querySelector(".top-lead .hero"); n.classList.add("swap"); const im = n.querySelector("img[data-full]"); DB.photo(im.dataset.full).then((s) => { if (s) im.src = s; }).catch(() => {}); };
  document.addEventListener("mouseover", (e) => {
    const c = e.target.closest?.(".strip-card"), inStrip = e.target.closest?.(".strip"); if (!c && !inStrip && base === null) return;
    clearTimeout(timer);
    if (c) timer = setTimeout(() => { const n = DB.get("news", c.hash.slice(9)), box = document.querySelector(".top-lead .hero"); if (!n || !box || c.classList.contains("on")) return; if (base === null) base = box.querySelector("img").dataset.full; document.querySelectorAll(".strip-card.on").forEach((x) => x.classList.remove("on")); c.classList.add("on"); swap(Home.hero(n)); }, 140);
    else if (!inStrip) timer = setTimeout(() => { const n = DB.get("news", base); base = null; document.querySelectorAll(".strip-card.on").forEach((x) => x.classList.remove("on")); if (n) swap(Home.hero(n)); }, 350);
  });
  addEventListener("hashchange", () => { clearTimeout(timer); base = null; });
})();
/* Bolinhas do banner do celular. */
document.addEventListener("scroll", (e) => { const s = e.target; if (!s.classList?.contains("m-slides")) return; const i = Math.round(s.scrollLeft / s.clientWidth); [...s.nextElementSibling.children].forEach((d, k) => { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); }, { capture: true, passive: true });
