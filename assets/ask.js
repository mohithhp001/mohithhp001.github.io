import { Finqa } from "./finqa.js";
const form = document.getElementById("ask"), box = document.getElementById("q"), out = document.getElementById("a");
let ready;
const load = () => (ready ??= fetch("assets/finqa.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(rows => new Finqa(rows)).catch(() => { ready = undefined; throw 0; }));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

async function ask(q) {
  if (!ready) out.replaceChildren(el("p", "wait", "Loading both reports, about 1 MB."));
  let f; try { f = await load(); } catch { out.replaceChildren(el("p", "wait", "The reports did not load. Check your connection and ask again.")); return; }
  const t = performance.now(), a = f.answer(q), ms = performance.now() - t;
  if (!a.ok) { out.replaceChildren(el("p", "quote", a.text), el("p", "src", "FINQA declines when it can’t find evidence.")); return; }
  const p = el("p", "quote"), at = a.figure ? a.text.indexOf(a.figure) : -1;
  if (at < 0) p.append("“" + a.text + "”"); else p.append("“" + a.text.slice(0, at), el("mark", "", a.figure), a.text.slice(at + a.figure.length) + "”");
  const more = el("details"); more.append(el("summary", "", "Read the passage"), el("p", "", a.passage));
  out.replaceChildren(p, el("p", "src", `HDFC Bank annual report, FY20${a.year - 1}-${a.year}. Searched ${f.rows.length.toLocaleString("en-IN")} passages in ${Math.max(1, Math.round(ms))} ms.`), more);
}
form.addEventListener("submit", e => { e.preventDefault(); if (box.value.trim()) ask(box.value.trim()); });
document.getElementById("eg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { box.value = b.textContent; ask(b.textContent); } });
box.addEventListener("focus", () => load().catch(() => {}), { once: true });
form.hidden = false;
