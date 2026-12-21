/* Tema claro/escuro. Usa a escolha salva; sem escolha, segue o aparelho.
   Carrega no <head> para a página já abrir no tema certo, sem piscar. */
const Theme = (() => {
  const KEY = "mc-theme", root = document.documentElement;
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const system = () => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const apply = (t) => { root.dataset.theme = t; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#0B1220" : "#0862C9"; };
  const get = () => root.dataset.theme;
  const sync = () => document.querySelectorAll('[data-act="theme"][role="switch"]').forEach((b) => b.setAttribute("aria-checked", get() === "dark"));
  const toggle = () => {
    const next = get() === "dark" ? "light" : "dark";
    root.classList.add("theming"); clearTimeout(toggle.t); toggle.t = setTimeout(() => root.classList.remove("theming"), 500);
    apply(next); try { localStorage.setItem(KEY, next); } catch (e) { /* sem armazenamento: vale só nesta visita */ } sync();
  };
  apply(["light", "dark"].includes(read()) ? read() : system());
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (!["light", "dark"].includes(read())) { apply(system()); sync(); } });
  return { get, toggle, sync };
})();
