// "process" slayt tipleri (blueprint stiliyle): surec dokumani sunumu.
// Metinler sunumun index.html dosyasindaki deck-data blogunda durur; bu dosya herkese aciktir, buraya isim/metin yazmayin.
// Tipler: p-flow (numarali kutu + ok akisi), p-notes (kural / acik nokta / oneri kartlari), p-table (tablo + istege bagli kartlar),
//         p-map (surec haritasi), p-cards (numarali kartlar + alt serit), p-raci (kim neyi yapar), p-glossary (sozluk)
// Yazida **kalin** kullanilabilir; satir sonu icin \n.
import React from "react";
import { interpolate } from "remotion";
import {
  html, C, HEAD, BODY, clamp, useSpring,
  Frame, Footer, Kicker, RiseText, Fade, registerSlideTypes,
} from "./slides.js";

const INK = "#14182B", MUTE = "#5A6072", RULE = "#DCE1F2", PAPER = "#FFFFFF", PALE = "#F3F5FF";
const GREEN_D = "#00965A", AMBER_D = "#B26B00";
const PAD = { position: "absolute", left: 120, right: 120, top: 66, bottom: 124, display: "flex", flexDirection: "column" };
const KINDS = {
  rules: { c: C.blue, bg: PALE, label: "Rules" },
  open: { c: AMBER_D, bg: "#FFF7E8", label: "Open points · to be closed" },
  proposal: { c: GREEN_D, bg: "#EAFBF3", label: "Proposed addition · not in the source" },
  info: { c: "#3A4263", bg: "#F5F6FA", label: "" },
};

// **kalin** ve satir sonu destekli metin
function Rich({ text }) {
  return String(text ?? "").split(/(\*\*[^*]+\*\*|\n)/).map((p, i) =>
    p === "\n" ? html`<br key=${i} />`
      : p.startsWith("**") && p.endsWith("**") ? html`<b key=${i} style=${{ fontWeight: 600 }}>${p.slice(2, -2)}</b>` : p);
}
function Pop({ delay = 0, x = 0, y = 26, style, children }) {
  const p = useSpring(delay, { damping: 20, stiffness: 120, mass: 0.7 });
  return html`<div style=${{ opacity: Math.min(1, p), transform: `translate(${(1 - p) * x}px, ${(1 - p) * y}px)`, ...style }}>${children}</div>`;
}

// Yazi boyunu slayta sigan en buyuk degere ayarlar (kutu eklenince yazi kendiliginden kuculur, hicbir sey kesilmez)
function useFit(max, min = 15) {
  const ref = React.useRef(null);
  const [st, set] = React.useState({ size: max, pass: 0 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const over = (n) => n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1;
    // offset degerleri giris animasyonunun kaydirmalarindan etkilenmez (scrollHeight etkilenir)
    const tall = [...el.children].some((c) => c.offsetTop + c.offsetHeight > el.clientHeight + 1);
    if (st.size > min && (tall || [...el.querySelectorAll("[data-fit]")].some(over))) set({ ...st, size: st.size - 0.5 });
  }, [st]);
  // yazi tipleri sonradan yuklenirse bir kez daha olc
  React.useEffect(() => { let on = true; document.fonts?.ready.then(() => on && set({ size: max, pass: 1 })); return () => { on = false; }; }, [max]);
  return [ref, st.size];
}

// Baslik: kod + baslik + amac + kunye seridi
function Head({ s, dark, size = 58 }) {
  const soft = dark ? "rgba(255,255,255,.82)" : MUTE;
  return html`<div style=${{ flexShrink: 0 }}>
    <${Kicker} text=${s.kicker} delay=${2} />
    <${RiseText} text=${s.title} delay=${5} stagger=${2} style=${{ marginTop: 20, font: `600 ${s.titleSize || size}px/1.06 ${HEAD}`, letterSpacing: "-0.035em" }} />
    ${s.lead && html`<${Fade} delay=${12} style=${{ marginTop: 14, font: `400 25px/1.4 ${BODY}`, color: soft, textWrap: "pretty" }}><${Rich} text=${s.lead} /><//>`}
    ${s.profile && html`<${Fade} delay=${16} style=${{ marginTop: 18, display: "flex", gap: 44, alignItems: "flex-start", borderTop: `1.5px solid ${dark ? "rgba(255,255,255,.3)" : RULE}`, paddingTop: 14 }}>
      ${s.profile.map(([k, v], i) => html`<div key=${i} style=${{ flex: `${Math.min(4, Math.max(1.1, v.length / 34))} 1 0`, minWidth: 0 }}>
        <div style=${{ font: `600 15px/1 ${BODY}`, letterSpacing: "0.16em", textTransform: "uppercase", color: dark ? C.greenLight : C.blue }}>${k}</div>
        <div style=${{ marginTop: 8, font: `400 20px/1.35 ${BODY}`, color: dark ? C.white : INK }}><${Rich} text=${v} /></div>
      </div>`)}
    <//>`}
  </div>`;
}

// ---------- kutu ve ok ----------
function Arrow({ dir, delay }) {
  const p = useSpring(delay, { damping: 200 });
  const rot = { right: 0, down: 90, left: 180 }[dir];
  return html`<div style=${{ display: "grid", placeItems: "center", opacity: p }}>
    <svg width="42" height="27" viewBox="0 0 46 30" style=${{ transform: `rotate(${rot}deg)`, overflow: "visible" }}>
      <path d="M2 15 H40" stroke=${C.greenLight} strokeWidth="4" strokeDasharray="40" strokeDashoffset=${40 * (1 - p)} />
      <path d="M29 4 L42 15 L29 26" fill="none" stroke=${C.greenLight} strokeWidth="4" />
    </svg>
  </div>`;
}
function Box({ b, n, delay, size }) {
  const p = useSpring(delay, { damping: 20, stiffness: 120, mass: 0.7 });
  const foot = [["Output", b.out, GREEN_D], ["Gate", b.gate, AMBER_D]].filter((f) => f[1]);
  return html`<div data-fit style=${{ opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 30}px)`, background: PAPER, color: INK, borderRadius: 4, borderTop: `7px solid ${C.green}`,
      padding: "16px 20px 15px", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", boxShadow: "0 14px 34px rgba(4,8,60,.28)" }}>
    <div style=${{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 11, borderBottom: `1.5px solid ${RULE}` }}>
      <span style=${{ font: `600 40px/1 ${HEAD}`, letterSpacing: "-0.04em", color: C.blue, fontVariantNumeric: "tabular-nums" }}>${n}</span>
      <span style=${{ font: `600 ${size - 2}px/1.18 ${BODY}`, color: C.blue }}>${b.who}</span>
    </div>
    <div style=${{ marginTop: 12, font: `400 ${size}px/1.34 ${BODY}` }}><${Rich} text=${b.do} /></div>
    <div style=${{ marginTop: "auto", paddingTop: 10 }}>
      ${foot.map(([k, v, c], i) => html`<div key=${i} style=${{ font: `400 ${size - 3}px/1.3 ${BODY}`, color: MUTE }}><b style=${{ color: c, fontWeight: 600 }}>${k}:</b> ${v}</div>`)}
      ${b.ref && html`<div style=${{ marginTop: 3, font: `500 ${size - 5}px/1.2 ${BODY}`, color: C.blue }}>${b.ref}</div>`}
    </div>
  </div>`;
}
// Kutular yilan duzeninde akar: 1→2→3→4, asagi ok, 8←7←6←5. Kutu eklenince numaralar ve oklar kendiliginden yenilenir.
function Boxes({ items, cols, delay = 20, fill = true, size = 21 }) {
  const n = items.length;
  const K = cols || (n <= 5 ? n : n <= 12 ? Math.ceil(n / 2) : Math.ceil(n / 3));
  const R = Math.ceil(n / K);
  const cells = [];
  items.forEach((b, i) => {
    const r = Math.floor(i / K), k = i % K, rtl = r % 2 === 1, c = rtl ? K - 1 - k : k, d = delay + i * 5;
    cells.push(html`<div key=${"b" + i} style=${{ gridColumn: c * 2 + 1, gridRow: r * 2 + 1, display: "grid", minHeight: 0, minWidth: 0 }}><${Box} b=${b} n=${i + 1} delay=${d} size=${size} /></div>`);
    if (i === n - 1) return;
    const last = k === K - 1;
    cells.push(html`<div key=${"a" + i} style=${{ gridColumn: last ? c * 2 + 1 : rtl ? c * 2 : c * 2 + 2, gridRow: last ? r * 2 + 2 : r * 2 + 1, display: "grid" }}><${Arrow} dir=${last ? "down" : rtl ? "left" : "right"} delay=${d + 4} /></div>`);
  });
  return html`<div style=${{ marginTop: 26, flex: fill ? 1 : "none", minHeight: 0, display: "grid",
    gridTemplateColumns: Array.from({ length: K }, () => "minmax(0,1fr)").join(K > 4 ? " 46px " : " 58px "),
    gridTemplateRows: Array.from({ length: R }, () => (fill ? "minmax(0,1fr)" : "auto")).join(" 52px ") }}>${cells}</div>`;
}

// ---------- kart: kural / acik nokta / oneri / bilgi ----------
function Note({ c, delay, dark, size = 22 }) {
  const K = KINDS[c.kind] || KINDS.info;
  const items = c.items || [];
  return html`<${Pop} delay=${delay} style=${{ flex: c.flex || 1, minWidth: 0, minHeight: 0 }}>
    <div data-fit style=${{ height: "100%", boxSizing: "border-box", overflow: "hidden", background: K.bg, color: INK, borderRadius: 4, borderLeft: `7px solid ${K.c}`, padding: "20px 26px", boxShadow: dark ? "0 14px 34px rgba(4,8,60,.28)" : "none" }}>
      <div style=${{ font: `600 ${size + 1}px/1.25 ${HEAD}`, color: K.c }}>${c.title || K.label}</div>
      ${c.text && html`<div style=${{ marginTop: 10, font: `400 ${size}px/1.42 ${BODY}` }}><${Rich} text=${c.text} /></div>`}
      ${items.map((t, i) => html`<div key=${i} style=${{ display: "flex", gap: 14, marginTop: i ? 11 : 12, font: `400 ${size}px/1.4 ${BODY}` }}>
        ${items.length > 1 && html`<span style=${{ flexShrink: 0, minWidth: 22, fontWeight: 600, color: K.c, fontVariantNumeric: "tabular-nums" }}>${i + 1}.</span>`}
        <span><${Rich} text=${t} /></span>
      </div>`)}
    </div>
  <//>`;
}
// cards: [kart, kart] yan yana; bir sutunda birden cok kart icin ic ice dizi: [[kart, kart], kart]
function Notes({ cards, delay = 22, dark, size, style }) {
  let k = 0;
  return html`<div style=${{ display: "flex", gap: 26, minHeight: 0, ...style }}>
    ${cards.map((c, i) => Array.isArray(c)
      ? html`<div key=${i} style=${{ flex: c[0].colFlex || 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 22 }}>${c.map((d, j) => html`<${Note} key=${j} c=${{ ...d, flex: "1 1 auto" }} dark=${dark} size=${size} delay=${delay + k++ * 6} />`)}</div>`
      : html`<${Note} key=${i} c=${c} dark=${dark} size=${size} delay=${delay + k++ * 6} />`)}
  </div>`;
}

// ---------- tablo ----------
function Table({ t, delay = 18, style }) {
  const widths = t.widths || t.head.map(() => 1);
  const size = t.size || 22;
  const grid = { display: "grid", gridTemplateColumns: widths.map((w) => `minmax(0,${w}fr)`).join(" ") };
  return html`<div style=${{ ...style }}>
    <${Pop} delay=${delay} y=${0} x=${-30}>
      <div style=${{ ...grid, background: C.blue, color: C.white, borderRadius: "4px 4px 0 0" }}>
        ${t.head.map((h, i) => html`<div key=${i} style=${{ padding: "13px 18px", font: `600 ${size - 2}px/1.25 ${HEAD}` }}>${h}</div>`)}
      </div>
    <//>
    ${t.rows.map((r, ri) => html`<${Pop} key=${ri} delay=${delay + 4 + ri * 3} y=${14}>
      <div style=${{ ...grid, background: ri % 2 ? PALE : PAPER, borderBottom: `1.5px solid ${RULE}` }}>
        ${r.map((v, i) => html`<div key=${i} style=${{ padding: `${t.padY || 12}px 18px`, font: `${i === 0 && !t.plainFirst ? 600 : 400} ${size}px/1.34 ${BODY}`, color: i === 0 && !t.plainFirst ? C.blue : INK }}><${Rich} text=${v} /></div>`)}
      </div>
    <//>`)}
  </div>`;
}

// ---------- slayt tipleri ----------
function PFlow({ s, meta, index, total }) {
  const notes = s.notes || [];
  const [ref, size] = useFit(notes.length ? 25 : 27);
  return html`<${Frame} dark=${true}>
    <div data-body ref=${ref} style=${PAD}>
      <${Head} s=${s} dark=${true} />
      <${Boxes} items=${s.boxes} cols=${s.cols} fill=${!notes.length} size=${size} />
      ${notes.length > 0 && html`<${Notes} cards=${notes} dark=${true} size=${size - 1} delay=${24 + s.boxes.length * 5} style=${{ marginTop: 28 }} />`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PNotes({ s, meta, index, total }) {
  const [ref, size] = useFit(29);
  return html`<${Frame} dark=${false}>
    <div data-body ref=${ref} style=${PAD}>
      <${Head} s=${s} dark=${false} />
      ${s.table && html`<${Table} t=${s.table} style=${{ marginTop: 28 }} />`}
      <${Notes} cards=${s.cards} size=${size} style=${{ marginTop: 30 }} />
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PTable({ s, meta, index, total }) {
  const side = s.side || [];
  return html`<${Frame} dark=${false}>
    <div data-body style=${PAD}>
      <${Head} s=${s} dark=${false} />
      <div style=${{ marginTop: 28, display: "flex", gap: 34, alignItems: "flex-start", minHeight: 0 }}>
        <div style=${{ flex: s.tableFlex || 2, minWidth: 0, display: "flex", flexDirection: "column", gap: 30 }}>
          <${Table} t=${s.table} />
          ${s.table2 && html`<${Table} t=${s.table2} delay=${34} />`}
        </div>
        ${side.length > 0 && html`<div style=${{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 22 }}>${side.map((c, i) => html`<${Note} key=${i} c=${{ ...c, flex: "none" }} size=${s.noteSize || 21} delay=${30 + i * 6} />`)}</div>`}
      </div>
      ${s.below && html`<${Notes} cards=${s.below} size=${s.noteSize || 21} delay=${36} style=${{ marginTop: 26 }} />`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PMap({ s, meta, index, total }) {
  const [ref, size] = useFit(24);
  return html`<${Frame} dark=${true}>
    <div data-body ref=${ref} style=${PAD}>
      <${Head} s=${s} dark=${true} />
      <div style=${{ marginTop: 34, flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: `repeat(${s.cols || 4}, minmax(0,1fr))`, gridTemplateRows: "1.2fr 1fr", gap: 24 }}>
        ${s.areas.map((a, i) => html`<${Pop} key=${i} delay=${16 + i * 4} style=${{ display: "grid", minHeight: 0 }}>
          <div data-fit style=${{ background: PAPER, color: INK, borderRadius: 4, borderTop: `7px solid ${C.green}`, padding: "20px 24px", overflow: "hidden" }}>
            <div style=${{ font: `600 30px/1.1 ${HEAD}`, letterSpacing: "-0.02em", color: C.blue }}>${a.name}</div>
            <div style=${{ marginTop: 6, font: `400 19px/1.3 ${BODY}`, color: MUTE }}>${a.lead}</div>
            ${a.items.map(([code, t, pg], j) => html`<div key=${j} style=${{ display: "grid", gridTemplateColumns: `${size * 4.3}px minmax(0,1fr) auto`, gap: 10, marginTop: j ? 9 : 16, font: `400 ${size}px/1.3 ${BODY}` }}>
              <b style=${{ fontWeight: 600, color: C.blue }}>${code}</b><span>${t}</span><span style=${{ color: MUTE, fontVariantNumeric: "tabular-nums" }}>${pg}</span>
            </div>`)}
          </div>
        <//>`)}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PCards({ s, meta, index, total }) {
  const [ref, size] = useFit(29);
  return html`<${Frame} dark=${true}>
    <div data-body ref=${ref} style=${PAD}>
      <${Head} s=${s} dark=${true} />
      <div style=${{ marginTop: 34, flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: `repeat(${s.cols || 3}, minmax(0,1fr))`, gridAutoRows: "minmax(0,1fr)", gap: 26 }}>
        ${s.cards.map((c, i) => html`<${Pop} key=${i} delay=${16 + i * 5} style=${{ display: "grid", minHeight: 0 }}>
          <div data-fit style=${{ background: PAPER, color: INK, borderRadius: 4, borderTop: `7px solid ${C.green}`, padding: "22px 28px", overflow: "hidden" }}>
            <div style=${{ display: "flex", alignItems: "baseline", gap: 14, font: `600 32px/1.12 ${HEAD}`, letterSpacing: "-0.02em", color: C.blue }}><span>${i + 1}</span><span>${c.title}</span></div>
            <div style=${{ marginTop: 10, font: `${c.yes ? 500 : 400} ${size}px/1.4 ${BODY}` }}><${Rich} text=${c.text} /></div>
            ${c.yes && html`<div style=${{ marginTop: 14, font: `400 ${size - 2}px/1.4 ${BODY}` }}><b style=${{ color: GREEN_D, fontWeight: 600 }}>We do:</b> ${c.yes}</div>`}
            ${c.no && html`<div style=${{ marginTop: 8, font: `400 ${size - 2}px/1.4 ${BODY}` }}><b style=${{ color: AMBER_D, fontWeight: 600 }}>We don't:</b> ${c.no}</div>`}
          </div>
        <//>`)}
      </div>
      ${s.flow && html`<div style=${{ flexShrink: 0 }}>
        <${Fade} delay=${40} style=${{ marginTop: 30, font: `600 30px/1.1 ${HEAD}`, color: C.greenLight }}>${s.flowTitle}<//>
        <div style=${{ marginTop: -8 }}><${Boxes} items=${s.flow} fill=${false} delay=${42} size=${25} /></div>
      </div>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
const RACI = { O: ["Owner", C.blue, "#fff"], A: ["Approves", AMBER_D, "#fff"], S: ["Supports", "#BFEEDB", "#004B2E"], I: ["Informed", "#E4E7F2", INK] };
function Chip({ k, big }) {
  const r = RACI[k]; if (!r) return null;
  return html`<span style=${{ display: "inline-grid", placeItems: "center", width: big ? 40 : 34, height: big ? 34 : 31, borderRadius: 3, background: r[1], color: r[2], font: `600 20px/1 ${HEAD}` }}>${k}</span>`;
}
function PRaci({ s, meta, index, total }) {
  const grid = { display: "grid", gridTemplateColumns: `2.6fr repeat(${s.teams.length}, 1fr)`, alignItems: "center" };
  return html`<${Frame} dark=${false}>
    <div data-body style=${PAD}>
      <${Head} s=${s} dark=${false} />
      <${Fade} delay=${12} style=${{ marginTop: 18, display: "flex", gap: 34 }}>
        ${Object.keys(RACI).map((k) => html`<span key=${k} style=${{ display: "flex", alignItems: "center", gap: 12, font: `400 21px/1 ${BODY}`, color: INK }}><${Chip} k=${k} /> ${RACI[k][0]}</span>`)}
      <//>
      <div style=${{ marginTop: 20 }}>
        <div style=${{ ...grid, background: C.blue, color: "#fff", borderRadius: "4px 4px 0 0", font: `600 20px/1.2 ${HEAD}` }}>
          <div style=${{ padding: "12px 18px" }}>Activity</div>${s.teams.map((t, i) => html`<div key=${i} style=${{ padding: "12px 6px", textAlign: "center" }}>${t}</div>`)}
        </div>
        ${s.rows.map((r, ri) => html`<${Pop} key=${ri} delay=${16 + ri * 2} y=${12}><div style=${{ ...grid, background: ri % 2 ? PALE : PAPER, borderBottom: `1.5px solid ${RULE}`, minHeight: 45 }}>
          <div style=${{ padding: "0 18px", font: `500 21px/1.2 ${BODY}`, color: INK }}><b style=${{ color: C.blue, fontWeight: 600 }}>${ri + 1}</b> ${" "}${r[0]}</div>
          ${r.slice(1).map((v, i) => html`<div key=${i} style=${{ textAlign: "center", lineHeight: 0 }}>${v && html`<${Chip} k=${v} big />`}</div>`)}
        </div><//>`)}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PGlossary({ s, meta, index, total }) {
  const half = Math.ceil(s.terms.length / 2);
  return html`<${Frame} dark=${false}>
    <div data-body style=${PAD}>
      <${Head} s=${s} dark=${false} />
      <div style=${{ marginTop: 26, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60 }}>
        ${[s.terms.slice(0, half), s.terms.slice(half)].map((col, c) => html`<div key=${c}>${col.map(([k, v, q], i) => html`<${Pop} key=${i} delay=${14 + i * 2 + c * 4} y=${12}>
          <div style=${{ display: "grid", gridTemplateColumns: "130px minmax(0,1fr)", gap: 16, padding: "13px 0", borderTop: `1.5px solid ${RULE}`, font: `400 22px/1.35 ${BODY}`, color: INK }}>
            <b style=${{ color: q ? AMBER_D : C.blue, font: `600 23px/1.3 ${HEAD}` }}>${k}</b><span>${v}</span>
          </div><//>`)}</div>`)}
      </div>
      ${s.note && html`<${Fade} delay=${40} style=${{ marginTop: 18, font: `500 20px/1.4 ${BODY}`, color: AMBER_D }}>${s.note}<//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

registerSlideTypes({ "p-flow": PFlow, "p-notes": PNotes, "p-table": PTable, "p-map": PMap, "p-cards": PCards, "p-raci": PRaci, "p-glossary": PGlossary });
