// FINQA in the browser: keyword search (BM25), a year filter and quoted answers.
// A port of github.com/mohithhp001/FINQA_rag_ft without its dense index. No model and no server.
const ALIASES = [
  [/\bgnpas?\b|gross npas?\b|gross non-\s?performing assets?/, "gross npa gnpa"],
  [/\bnnpas?\b|net npas?\b|net non-\s?performing assets?/, "net npa nnpa"],
  [/\bnii\b/, "net interest income"], [/\bnim\b/, "net interest margin"],
  [/\bpat\b|profit after tax|net profit/, "profit after tax pat"],
  [/\bcar\b|\bcrar\b|capital adequacy/, "capital adequacy car"],
  [/\broe\b/, "return on equity"], [/\broa\b|return on average assets/, "return on assets"],
  [/cost[- ]to[- ]income/, "cost to income"],
];
const COMMON = new Set("a an and are as at be been by did do does for from had has have how in is it its many me much of on or our per that the their this to was we were what when which who will with you your".split(" "));
const FILLER = new Set([...COMMON, ..."bank fy hdfc march year during report reported tell about".split(" ")]);
const PERCENT = /\d+(?:\.\d+)?\s?(?:%|per cent)/;
const AMOUNT = /(?:₹|`|rs\.?)\s?[\d,]*\d(?:\.\d+)?|\b\d{1,3}(?:,\d{2,3})+(?:\.\d+)?/i;
const SUBSIDIARY = /HDFC (?:Life|ERGO|AMC|Securities|Credila)|HDB|HDFCSL|HDBFSL|its subsidiar/i;
const YEAR = /(?:fy\s?)?(?:20)?(\d{2})\s?[-–/]\s?(?:20)?(\d{2})\b|fy\s?(?:20)?(\d{2})\b|march\s+(?:31,?\s+)?20(\d{2})/gi;

const expand = t => { t = t.toLowerCase(); for (const [p, full] of ALIASES) if (p.test(t)) t += " " + full; return t; };
const words = t => (expand(t).match(/[a-z0-9]+(?:[.,]\d+)*/g) || []).filter(w => !COMMON.has(w) && w.length > 1);
const terms = t => new Set((expand(t).match(/[a-z]{2,}/g) || []).filter(w => !FILLER.has(w)));

export function yearsIn(q) {
  const found = new Set();
  for (const [, a, b, fy, march] of q.matchAll(YEAR)) {
    if (a && +b === (+a + 1) % 100) found.add(+b); else if (fy || march) found.add(+(fy || march));
  }
  return found;
}

export class Finqa {
  constructor(rows) {
    this.rows = rows; this.post = new Map(); this.len = new Float32Array(rows.length);
    rows.forEach(([, title, text], i) => {
      const count = new Map(); let n = 0;
      for (const w of words(title + " " + text)) { count.set(w, (count.get(w) || 0) + 1); n++; }
      this.len[i] = n;
      for (const [w, c] of count) { let p = this.post.get(w); if (!p) this.post.set(w, p = []); p.push(i, c); }
    });
    this.avg = this.len.reduce((a, b) => a + b, 0) / rows.length;
    this.years = new Set(rows.map(r => r[0]));
  }
  search(q, k = 20) {
    const N = this.rows.length, score = new Float64Array(N), want = [...yearsIn(q)].filter(y => this.years.has(y));
    for (const w of new Set(words(q))) {
      const p = this.post.get(w); if (!p) continue;
      const df = p.length / 2, idf = Math.log(1 + (N - df + .5) / (df + .5));
      for (let j = 0; j < p.length; j += 2) { const i = p[j], c = p[j + 1]; score[i] += idf * c * 2.2 / (c + 1.2 * (.4 + .6 * this.len[i] / this.avg)); }
    }
    const hits = []; for (let i = 0; i < N; i++) if (score[i] > 0 && (!want.length || want.includes(this.rows[i][0]))) hits.push(i);
    return hits.sort((a, b) => score[b] - score[a]).slice(0, k);
  }
  leadIn(i) { let s = ""; for (let j = Math.max(0, i - 4); j <= i; j++) if (this.rows[j][0] === this.rows[i][0]) s += " " + this.rows[j][2]; return s; }
  answer(q) {
    const asked = yearsIn(q);
    if (asked.size && ![...asked].some(y => this.years.has(y))) return { ok: false, text: "These reports cover FY2023-24 and FY2024-25 only." };
    const want = terms(q), kind = /ratio|margin|npa|per ?cent|return on|\bnim\b|\broe\b|\broa\b/i.test(q) ? PERCENT
      : /how (?:many|much)|income|profit|deposits|advances|dividend|revenue|total/i.test(q) ? AMOUNT : null;
    let best = null;
    if (want.size) this.search(q).forEach((id, rank) => {
      const text = this.rows[id][2], w = text.split(" "), other = SUBSIDIARY.test(this.leadIn(id)) && !SUBSIDIARY.test(q);
      const found = w.map(x => [...terms(x)].some(t => want.has(t)));
      const cover = s => { const t = terms(s); let n = 0; for (const x of want) if (t.has(x)) n++; return n / want.size; };
      found.forEach((hit, i) => {
        if (!hit) return;
        const ahead = w.slice(i, i + 26); let quote = ahead.join(" "), c, gap = 0, figure = "";
        if (kind) {
          const m = quote.match(kind); if (!m) return;
          const before = quote.slice(0, m.index).split(" ").filter(Boolean).length; let last = 0;
          for (let j = 0; j < before; j++) if (found[i + j]) last = j;
          c = cover(ahead.slice(0, before + 1).join(" ")); gap = before - last; figure = m[0];
          quote = w.slice(Math.max(0, i - 4), i + before + 10).join(" ");
        } else c = cover(quote);
        const s = c - .02 * gap - .01 * rank - (other ? .3 : 0) - (kind === AMOUNT && !quote.includes("₹") ? .1 : 0);
        if (c >= .6 && (!best || s > best.s)) best = { s, quote, figure, id };
      });
    });
    if (!best) return { ok: false, text: "The reports do not appear to answer that." };
    const [year, , passage] = this.rows[best.id];
    return { ok: true, text: best.quote, figure: best.figure, year, passage };
  }
}
