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

// ---------- p-week: haftalik ritim (corridor stili). Her satir bir toplanti gunu; adimlar soldan saga, satirlar isik yoluyla baglanir ----------
// lanes: [{ day, name, aim, room, result, color, steps: [{ who, do }] }], foots: [{ label, text, q, ref }] (ref: not hangi adima aitse o adimin numarasi; q: true ise numara yerine soru isareti: toplantida sorulacak soru). Adim numaralari kendiliginden verilir. separate: true ise satirlar ayri sureclerdir: araya bag yerine ince cizgi girer, her satir 1'den baslar. Satirda list: true ise kutular sirasiz basliklardir: numara ve ok yok. Satirda aside: { title, text } ise kutularin sagina kutusuz bir cumle gelir. Satirda alt: true ise kutular sirali adim degil secenektir: numara yok, ok yerine "or" (veya satirin or metni).
function StepArrow({ color, delay }) {
  const p = useSpring(delay, { damping: 200 });
  return html`<svg width="34" height="26" viewBox="0 0 34 26" style=${{ alignSelf: "center", flexShrink: 0, opacity: p, filter: `drop-shadow(0 0 8px ${color})` }}>
    <path d="M2 13 H30 M20 3 L31 13 L20 23" fill="none" stroke=${color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70" strokeDashoffset=${70 * (1 - p)} />
  </svg>`;
}
function WeekLane({ l, from, delay, small }) {
  return html`<div style=${{ display: "flex", alignItems: "stretch", gap: 30 }}>
    <${Pop} delay=${delay} x=${-40} y=${0} style=${{ width: 330, flexShrink: 0, display: "flex", flexDirection: "column" }}>
      <div style=${{ font: `600 ${small ? 50 : 62}px/1 ${HEAD}`, letterSpacing: "-0.04em", color: l.color }}>${l.day}</div>
      <div style=${{ marginTop: small ? 6 : 10, font: `600 ${small ? 26 : 30}px/1.15 ${HEAD}`, color: C.white }}>${l.name}</div>
      <div style=${{ marginTop: small ? 8 : 16, font: `400 ${small ? 20 : 21}px/1.4 ${BODY}`, color: "rgba(255,255,255,.72)" }}><b style=${{ color: C.white, fontWeight: 600 }}>${l.roomLabel || "In the room:"}</b> ${l.room}</div>
    <//>
    <div style=${{ flex: 1, minWidth: 0, display: "flex", gap: l.list ? 24 : 10 }}>
      ${l.steps.map((s, i) => html`<${React.Fragment} key=${i}>
        ${i > 0 && !l.list && (l.alt ? html`<${Fade} delay=${delay + 6 + i * 7} style=${{ alignSelf: "center", flexShrink: 0, width: 62, textAlign: "center", font: `600 26px/1.15 ${HEAD}`, color: l.color }}>${l.or || "or"}<//>` : html`<${StepArrow} color=${l.color} delay=${delay + 6 + i * 7} />`)}
        <${Pop} delay=${delay + 8 + i * 7} style=${{ flex: "1 1 0", minWidth: 0, display: "grid" }}>
          <div data-fit style=${{ background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `4px solid ${s.color || l.color}`, borderRadius: 18, padding: small ? "13px 18px 15px" : "20px 22px 22px" }}>
            <div style=${{ display: "flex", alignItems: "center", gap: small ? 11 : 14 }}>
              ${!l.alt && !l.list && html`<span style=${{ width: small ? 38 : 44, height: small ? 38 : 44, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: l.color, color: "#04060C", font: `600 24px/1 ${HEAD}` }}>${from + i}</span>`}
              <span style=${{ font: `600 ${l.alt ? 32 : s.people ? 28 : small ? 20.5 : 23}px/1.15 ${HEAD}`, color: (s.people && s.color) || C.white }}>${s.who}</span>
            </div>
            ${s.people && html`<div style=${{ marginTop: 12, display: "grid", gap: 6 }}>${s.people.map((m, k) => html`<div key=${k} style=${{ display: "flex", gap: 12, font: `500 21.5px/1.25 ${BODY}`, color: C.white }}><span style=${{ width: 11, height: 11, borderRadius: "50%", flexShrink: 0, marginTop: 8, background: m.color || l.color }} />${m.name}</div>`)}</div>`}
            ${s.do && html`<div style=${{ marginTop: small ? 9 : 16, font: `400 ${small ? 21 : 24}px/${small ? 1.32 : 1.38} ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${s.do} /></div>`}
          </div>
        <//>
      <//>`)}
      ${l.aside && html`<${Fade} delay=${delay + 20} style=${{ flex: "2 1 0", minWidth: 0, alignSelf: "center", paddingLeft: 44 }}>
        <div style=${{ font: `600 44px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}>${l.aside.title}</div>
        <div style=${{ marginTop: 18, font: `400 30px/1.4 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${l.aside.text} /></div>
      <//>`}
    </div>
  </div>`;
}
// strip: sayfanin altinda tek satirlik toplama: { title, items: [{ name, text, color }], total: { name, text, color } }
function SumStrip({ k, delay }) {
  const all = [...k.items, k.total];
  return html`<${Pop} delay=${delay} style=${{ display: "flex", gap: 30, alignItems: "center", borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 18 }}>
    <div style=${{ width: 330, flexShrink: 0, font: `600 28px/1.15 ${HEAD}`, color: C.white }}>${k.title}</div>
    <div style=${{ flex: 1, minWidth: 0, display: "flex", alignItems: "stretch", gap: 12 }}>
      ${all.map((b, i) => html`<${React.Fragment} key=${i}>
        ${i > 0 && html`<span style=${{ alignSelf: "center", width: 22, textAlign: "center", flexShrink: 0, font: `600 32px/1 ${HEAD}`, color: "rgba(255,255,255,.8)" }}>${i === all.length - 1 ? "=" : "+"}</span>`}
        <div style=${{ flex: "1 1 0", minWidth: 0, borderRadius: 14, background: b.color, padding: "10px 16px", color: "#04060C", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style=${{ font: `600 25px/1.15 ${HEAD}`, letterSpacing: "-0.02em" }}>${b.name}</div>
          <div style=${{ marginTop: 3, font: `500 18px/1.25 ${BODY}` }}>${b.text}</div>
        </div>
      <//>`)}
    </div>
  <//>`;
}
function PWeek({ s, meta, index, total }) {
  let n = 1;
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      ${s.soru && html`<${Soru} />`}
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${s.gradientWords || 0} style=${{ marginTop: 22, font: `600 68px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>
        ${s.banner && html`<${Pop} delay=${12} style=${{ display: "flex", gap: 30, alignItems: "center", background: `linear-gradient(90deg, ${s.banner.color}38, ${s.banner.color}0D)`, border: `1.5px solid ${s.banner.color}`, borderRadius: 18, padding: "14px 28px" }}>
          <span style=${{ font: `600 30px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white, whiteSpace: "nowrap" }}>${s.banner.title}</span>
          <span style=${{ font: `400 24px/1.35 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${s.banner.text} /></span>
        <//>`}
        ${s.lanes.map((l, i) => { if (s.separate) n = 1; const from = n; if (!l.alt && !l.list) n += l.steps.length; const d = 16 + i * 34; return html`<${React.Fragment} key=${i}>
          ${i > 0 && s.separate && html`<div style=${{ height: 1, background: "rgba(255,255,255,.22)" }} />`}
          ${i > 0 && !s.separate && html`<${LaneLink} a=${s.lanes[i - 1].color} b=${l.color} text=${s.lanes[i - 1].result} delay=${d - 6} />`}
          <${WeekLane} l=${l} from=${from} delay=${d} small=${!!s.strip} />
        <//>`; })}
      </div>
      ${s.strip && html`<${SumStrip} k=${s.strip} delay=${88} />`}
      ${s.foots && html`<${Pop} delay=${88} style=${{ display: "flex", gap: 60, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 18 }}>
        ${s.foots.map((x, i) => html`<div key=${i} style=${{ display: "flex", gap: 14, alignItems: "center", font: `400 22px/1.35 ${BODY}`, color: "rgba(255,255,255,.82)" }}>
          <span style=${{ width: 44, height: 44, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: C.amber, color: "#04060C", font: `600 24px/1 ${HEAD}` }}>${x.q ? "?" : x.ref || n + i}</span>
          ${x.label && html`<span style=${{ font: `600 24px/1.2 ${HEAD}`, color: C.amber, whiteSpace: "nowrap" }}>${x.label}</span>`}<span><${Rich} text=${x.text} /></span></div>`)}
      <//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
// iki gun arasindaki isik yolu: ust satirin sonucunu alt satirin basina tasir
function LaneLink({ a, b, text, delay }) {
  const p = useSpring(delay, { damping: 200, mass: 1.6 });
  return html`<div style=${{ position: "relative", height: 64 }}>
    <svg width="1680" height="64" style=${{ position: "absolute", inset: 0, overflow: "visible", filter: `drop-shadow(0 0 8px ${a})` }}>
      <defs><linearGradient id="weeklink" gradientUnits="userSpaceOnUse" x1="1520" y1="0" x2="60" y2="0"><stop offset="0" stopColor=${a} /><stop offset="1" stopColor=${b} /></linearGradient></defs>
      <path d="M1526 2 V16 Q1526 32 1510 32 H76 Q60 32 60 46 V54" fill="none" stroke="url(#weeklink)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1560" strokeDashoffset=${1560 * (1 - p)} />
      <path d="M50 46 L60 58 L70 46" fill="none" stroke=${b} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity=${p > 0.95 ? 1 : 0} />
    </svg>
    ${text && html`<div style=${{ position: "absolute", left: 360, right: 0, top: 12, display: "grid", placeItems: "center", opacity: p }}><span style=${{ background: "#0A0F18", border: `1.5px solid ${a}`, borderRadius: 999, padding: "8px 24px", font: `600 21px/1.2 ${BODY}`, color: C.white }}>${text}</span></div>`}
  </div>`;
}

// ---------- p-duty (sorumluluk) ve p-attend (katilim): her surecte ayni iki tablo, corridor stili ----------
// p-duty: cols: [rol], rows: [{ n, text, color, marks: ["does"|"supports"|"decides"|"informed"|""] }]
// p-attend: meetings: [{ day, name, color }], rows: [{ who, at: [1|0], job }], banner: { title, text }
const MARKS = {
  does: { label: "Does it", bg: C.green, fg: "#04060C", bd: C.green },
  decides: { label: "Decides", bg: C.amber, fg: "#04060C", bd: C.amber },
  supports: { label: "Supports", bg: "rgba(30,203,208,.12)", fg: "#7FE9EC", bd: "#1ECBD0" },
  informed: { label: "Is informed", bg: "transparent", fg: "rgba(255,255,255,.7)", bd: "rgba(255,255,255,.32)" },
};
const ROW = { background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 14, alignItems: "center" };
function Pill({ m, text }) {
  return html`<span style=${{ display: "inline-block", background: m.bg, color: m.fg, border: `1.5px solid ${m.bd}`, borderRadius: 999, padding: "8px 18px", font: `600 20px/1.1 ${BODY}`, whiteSpace: "nowrap" }}>${text || m.label}</span>`;
}
function Sheet({ s, meta, index, total, children, foot }) {
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${0} style=${{ marginTop: 22, font: `600 68px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <div style=${{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>${children}</div>
      ${foot}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function PDuty(props) {
  const { s } = props, cols = { display: "grid", gridTemplateColumns: `minmax(0,1fr) repeat(${s.cols.length}, 208px)`, columnGap: 10 };
  return html`<${Sheet} ...${props} foot=${html`<${Fade} delay=${70} style=${{ display: "flex", gap: 34, alignItems: "center", font: `400 20px/1.3 ${BODY}`, color: "rgba(255,255,255,.75)" }}>
      ${Object.entries(MARKS).map(([k, m]) => html`<span key=${k} style=${{ display: "flex", gap: 12, alignItems: "center" }}><${Pill} m=${m} />${s.legend?.[k] || ""}</span>`)}
    <//>`}>
    <div style=${{ display: "grid", gap: 8 }}>
      <${Fade} delay=${12} style=${{ ...cols, padding: "0 20px 6px", alignItems: "end" }}>
        <span style=${{ font: `600 22px/1.2 ${HEAD}`, color: "rgba(255,255,255,.6)" }}>${s.head || "What"}</span>
        ${s.cols.map((c, i) => html`<span key=${i} style=${{ textAlign: "center", font: `600 22px/1.15 ${HEAD}`, color: C.white }}>${c}</span>`)}
      <//>
      ${s.rows.map((r, i) => html`<${Pop} key=${i} delay=${16 + i * 4} style=${{ ...ROW, ...cols, padding: "8px 20px", minHeight: 58 }}>
        <div style=${{ display: "flex", gap: 16, alignItems: "center", font: `400 23px/1.25 ${BODY}`, color: C.white }}>
          <span style=${{ width: 96, flexShrink: 0, font: `600 22px/1 ${HEAD}`, color: r.color }}>${r.when}</span>${r.text}</div>
        ${s.cols.map((c, j) => html`<div key=${j} style=${{ textAlign: "center" }}>${r.marks[j] ? html`<${Pill} m=${MARKS[[].concat(r.marks[j])[0]]} text=${[].concat(r.marks[j])[1]} />` : html`<span style=${{ color: "rgba(255,255,255,.25)" }}>–</span>`}</div>`)}
      <//>`)}
    </div>
  <//>`;
}
function PAttend(props) {
  const { s } = props, cols = { display: "grid", gridTemplateColumns: `400px repeat(${s.meetings.length}, 150px) minmax(0,1fr)`, columnGap: 14 };
  const groups = []; s.meetings.forEach((m) => { const g = groups[groups.length - 1]; if (g && g.day === m.day) g.n++; else groups.push({ ...m, n: 1 }); });
  return html`<${Sheet} ...${props} foot=${s.note && html`<${Fade} delay=${66} style=${{ font: `400 22px/1.4 ${BODY}`, color: "rgba(255,255,255,.85)", borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 14 }}><${Rich} text=${s.note} /><//>`}>
    ${s.banner && html`<${Pop} delay=${14} style=${{ display: "flex", gap: 34, alignItems: "center", background: "linear-gradient(90deg, rgba(30,203,208,.22), rgba(30,203,208,.05))", border: "1.5px solid #1ECBD0", borderRadius: 18, padding: "16px 28px" }}>
      <span style=${{ font: `600 33px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white, whiteSpace: "nowrap" }}>${s.banner.title}</span>
      <span style=${{ font: `400 24px/1.4 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${s.banner.text} /></span>
    <//>`}
    <div style=${{ display: "grid", gap: 7 }}>
      <${Fade} delay=${20} style=${{ ...cols, padding: "0 24px 4px" }}>
        <span />${groups.map((g, i) => html`<div key=${i} style=${{ gridColumn: `span ${g.n}`, textAlign: "center", borderBottom: `3px solid ${g.color}`, paddingBottom: 8, font: `600 26px/1.1 ${HEAD}`, color: g.color }}>${g.day}</div>`)}<span />
        <span />${s.meetings.map((m, i) => html`<span key=${i} style=${{ textAlign: "center", paddingTop: 8, font: `600 21px/1.15 ${HEAD}`, color: C.white }}>${m.name}</span>`)}
        <span style=${{ paddingTop: 8, font: `600 21px/1.15 ${HEAD}`, color: "rgba(255,255,255,.6)" }}>${s.last}</span>
      <//>
      ${s.rows.map((r, i) => html`<${Pop} key=${i} delay=${24 + i * 5} style=${{ ...ROW, ...cols, padding: "4px 24px", minHeight: 54 }}>
        <span style=${{ font: `600 23px/1.18 ${HEAD}`, color: C.white }}>${r.who}</span>
        ${s.meetings.map((m, j) => html`<div key=${j} style=${{ display: "grid", placeItems: "center" }}>${r.at[j]
          ? html`<svg width="32" height="32" viewBox="0 0 36 36"><circle cx="18" cy="18" r="17" fill=${m.color} /><path d="M10.5 18.5 L16 24 L26 13" fill="none" stroke="#04060C" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>`
          : html`<span style=${{ color: "rgba(255,255,255,.25)", fontSize: 22 }}>–</span>`}</div>`)}
        <span style=${{ font: `400 21px/1.3 ${BODY}`, color: "rgba(255,255,255,.86)" }}>${r.job}</span>
      <//>`)}
    </div>
  <//>`;
}
// ---------- p-matrix: kim neden sorumlu. cols: [{ name, sub }], rows: [{ name, cells: [{ text, mark, color } | null] }] ----------
function PMatrix(props) {
  const { s } = props, cols = { display: "grid", gridTemplateColumns: `270px repeat(${s.cols.length}, minmax(0,1fr))`, columnGap: 12 }, sik = s.rows.length > 9, cok = s.rows.length > 10;
  return html`<${Sheet} ...${props}>
    <div style=${{ display: "grid", gap: cok ? 4 : 7 }}>
      <${Fade} delay=${12} style=${{ ...cols, paddingBottom: 4 }}>
        <span />${s.cols.map((c, i) => html`<div key=${i} style=${{ display: "flex", gap: 16, alignItems: "baseline", borderBottom: "2px solid rgba(255,255,255,.35)", padding: "0 4px 8px" }}>
          <span style=${{ font: `600 29px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}>${c.name}</span>
          <span style=${{ font: `400 21px/1.2 ${BODY}`, color: "rgba(255,255,255,.7)" }}>${c.sub}</span></div>`)}
      <//>
      ${s.rows.map((r, i) => html`<${Pop} key=${i} delay=${16 + i * 4} style=${{ ...cols, minHeight: cok ? 54 : sik ? 59 : 66 }}>
        <div style=${{ display: "flex", alignItems: "center", font: `600 24px/1.15 ${HEAD}`, letterSpacing: "-0.02em", color: C.white }}>${r.name}</div>
        ${r.wide && html`<div data-fit style=${{ gridColumn: "2 / -1", background: `linear-gradient(90deg, ${r.wide.color}2e, ${r.wide.color}12), rgba(16,21,31,.94)`, border: `1px solid ${r.wide.color}70`, borderRadius: 12, padding: sik ? "2px 16px" : "5px 16px", display: "flex", gap: 16, alignItems: "center" }}>
          <span style=${{ width: 122, flexShrink: 0, font: `600 19px/1.15 ${BODY}`, color: r.wide.color }}>${r.wide.mark}</span>
          <span style=${{ flexShrink: 0, font: `600 21px/1.2 ${HEAD}`, color: C.white }}>${r.wide.who}</span>
          <span style=${{ font: `400 ${cok ? "19.5px/1.2" : "20.5px/1.3"} ${BODY}`, color: "rgba(255,255,255,.92)" }}><${Rich} text=${r.wide.text} /></span></div>`}
        ${(r.cells || []).map((c, k) => c ? html`<div key=${k} data-fit style=${{ background: `linear-gradient(90deg, ${c.color}2e, ${c.color}12), rgba(16,21,31,.94)`, border: `1px solid ${c.color}70`, borderRadius: 12, padding: sik ? "2px 16px" : "5px 16px", display: "flex", gap: 16, alignItems: "center" }}>
          <span style=${{ width: 122, flexShrink: 0, font: `600 19px/1.15 ${BODY}`, color: c.color }}>${c.mark}</span>
          <span style=${{ font: `400 ${cok ? "19.5px/1.2" : "20.5px/1.3"} ${BODY}`, color: "rgba(255,255,255,.92)" }}><${Rich} text=${c.text} /></span></div>`
          : html`<div key=${k} style=${{ border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, display: "flex", alignItems: "center", padding: "0 16px", color: "rgba(255,255,255,.35)", fontSize: 22 }}>–</div>`)}
      <//>`)}
    </div>
  <//>`;
}
// ---------- p-views: target / forecast / latest view, kartlar + ornek grafik ----------
// cards: [{ name, when, text, color }] (sira: target, forecast, LV), forecast: 4 deger, target: deger, lv: haftalik degerler, aim: { label, text }
function PViews(props) {
  const { s } = props, p = useSpring(26, { damping: 200, mass: 4 }), W = 1050, H = 470, L = 20, R = 190, T = 40, B = 54;
  const lo = s.range[0], hi = s.range[1], X = (w) => L + (w / 52) * (W - L - R), Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const [ct, cf, cl] = s.cards.map((c) => c.color);
  const step = s.forecast.map((v, q) => `${q ? "L" : "M"}${X(q * 13)} ${Y(v)} L${X(q * 13 + 13)} ${Y(v)}`).join(" ");
  const lv = s.lv.map((v, i) => `${i ? "L" : "M"}${X((i * 52) / (s.lv.length - 1)).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  // sag uctaki etiketler: yukaridan asagi sirala, en az 34 px ara birak
  const ends = [[s.target, ct, s.cards[0].name], [s.forecast[3], cf, s.cards[1].tag || s.cards[1].name], [s.lv[s.lv.length - 1], cl, s.cards[2].tag]].map(([v, c, n]) => ({ y: Y(v), c, n })).sort((a, b) => a.y - b.y);
  if (ends[1].y - ends[0].y < 34) { const m = (ends[0].y + ends[1].y) / 2; ends[0].y = m - 17; ends[1].y = m + 17; }
  if (ends[2].y - ends[1].y < 34) ends[2].y = ends[1].y + 34;
  const tag = (y, c, n) => html`<text x=${W - R + 18} y=${y + 8} fill=${c} style=${{ font: `600 25px ${HEAD}` }}>${n}</text>`;
  return html`<${Sheet} ...${props} foot=${html`<${Pop} delay=${70} style=${{ display: "flex", gap: 24, alignItems: "baseline", borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 20, font: `400 25px/1.4 ${BODY}`, color: C.white }}>
      <span style=${{ font: `600 28px/1.2 ${HEAD}`, color: C.amber, whiteSpace: "nowrap" }}>${s.aim.label}</span><span><${Rich} text=${s.aim.text} /></span><//>`}>
    <${Fade} delay=${12} style=${{ font: `400 29px/1.42 ${BODY}`, color: "rgba(255,255,255,.88)", maxWidth: 1560 }}><${Rich} text=${s.lead} /><//>
    <div style=${{ display: "flex", gap: 40, alignItems: "stretch" }}>
      <div style=${{ width: 590, flexShrink: 0, display: "grid", gap: 14 }}>
        ${s.cards.map((c, i) => html`<${Pop} key=${i} delay=${18 + i * 9} x=${-30} y=${0} style=${{ ...ROW, borderLeft: `6px solid ${c.color}`, padding: "18px 24px 20px" }}>
          <div style=${{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16 }}>
            <span style=${{ font: `600 34px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: c.color }}>${c.name}</span>
            <span style=${{ font: `600 21px/1.2 ${BODY}`, color: C.white, whiteSpace: "nowrap" }}>${c.when}</span></div>
          <div style=${{ marginTop: 10, font: `400 23px/1.38 ${BODY}`, color: "rgba(255,255,255,.84)" }}><${Rich} text=${c.text} /></div>
        <//>`)}
      </div>
      <${Fade} delay=${22} style=${{ flex: 1, minWidth: 0, ...ROW, display: "grid", placeItems: "center", position: "relative" }}>
        <span style=${{ position: "absolute", left: 28, top: 18, font: `400 19px/1 ${BODY}`, color: "rgba(255,255,255,.6)" }}>${s.chartNote}</span>
        <svg width="100%" viewBox=${`0 0 ${W} ${H}`} style=${{ overflow: "visible" }}>
          ${["Jan", "Apr", "Jul", "Oct"].map((m, q) => html`<g key=${m}><line x1=${X(q * 13)} x2=${X(q * 13)} y1=${T + 16} y2=${H - B} stroke="rgba(255,255,255,.16)" strokeDasharray="3 7" /><text x=${X(q * 13) + 6} y=${H - 18} fill="rgba(255,255,255,.75)" style=${{ font: `400 21px ${BODY}` }}>${m}</text></g>`)}
          <defs><clipPath id="viewsclip"><rect x="0" y="0" width=${X(52) * p + 2} height=${H} /></clipPath></defs>
          <g clipPath="url(#viewsclip)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1=${X(0)} x2=${X(52)} y1=${Y(s.target)} y2=${Y(s.target)} stroke=${ct} strokeWidth="5" />
            <path d=${step} stroke=${cf} strokeWidth="10" />
            <path d=${lv} stroke=${cl} strokeWidth="3.5" />
          </g>
          <g opacity=${Math.max(0, (p - 0.85) / 0.15)}>${ends.map((e) => tag(e.y, e.c, e.n))}</g>
        </svg>
      <//>
    </div>
  <//>`;
}

// ---------- p-rooms: bir toplantida kimler var. rooms: [{ name, sub, color, groups: [{ fn, color, people: [metin] }], job }], banner, note ----------
function PRooms(props) {
  const { s } = props;
  return html`<${Sheet} ...${props} foot=${s.note && html`<${Fade} delay=${66} style=${{ font: `400 23px/1.4 ${BODY}`, color: "rgba(255,255,255,.85)", borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 16 }}><${Rich} text=${s.note} /><//>`}>
    ${s.banner && html`<${Pop} delay=${14} style=${{ display: "flex", gap: 34, alignItems: "center", background: `linear-gradient(90deg, ${s.banner.color}38, ${s.banner.color}0d)`, border: `1.5px solid ${s.banner.color}`, borderRadius: 18, padding: "18px 28px" }}>
      <span style=${{ font: `600 33px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white, whiteSpace: "nowrap" }}>${s.banner.title}</span>
      <span style=${{ font: `400 24px/1.4 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${s.banner.text} /></span><//>`}
    <div style=${{ display: "flex", gap: 24, alignItems: "stretch" }}>
      ${s.rooms.map((r, i) => html`<${Pop} key=${i} delay=${20 + i * 9} style=${{ flex: "1 1 0", minWidth: 0, display: "grid" }}>
        <div data-fit style=${{ background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${r.color}`, borderRadius: 18, padding: "22px 26px 24px", display: "flex", flexDirection: "column", minHeight: s.big ? 420 : 0 }}>
          <div style=${{ font: `600 42px/1.05 ${HEAD}`, letterSpacing: "-0.03em", color: r.color }}>${r.name}</div>
          ${r.sub && html`<div style=${{ marginTop: 6, font: `400 21px/1.3 ${BODY}`, color: "rgba(255,255,255,.65)" }}>${r.sub}</div>`}
          ${r.groups.map((g, j) => html`<div key=${j} style=${{ marginTop: 16, borderLeft: `4px solid ${g.color}`, paddingLeft: 16 }}>
            ${g.fn && html`<div style=${{ font: `600 18px/1 ${BODY}`, color: g.color, marginBottom: 7 }}>${g.fn}</div>`}
            ${g.people.map((x, k) => html`<div key=${k} style=${{ marginTop: k ? (s.big ? 14 : 5) : 0, font: `600 ${s.big ? 28 : 25}px/1.25 ${HEAD}`, color: C.white }}>${[].concat(x)[0]}${[].concat(x)[1] && html`<span style=${{ display: "block", font: `400 21px/1.3 ${BODY}`, color: "rgba(255,255,255,.65)" }}>${x[1]}</span>`}</div>`)}
          </div>`)}
          ${r.job && html`<div style=${{ marginTop: "auto", paddingTop: 22, font: `400 23px/1.38 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${r.job}</div>`}
        </div>
      <//>`)}
    </div>
  <//>`;
}

// ortak: sol tarafta renkli seritli kartlar, altta tek satirlik vurgu
function SideCards({ cards, width = 590 }) {
  return html`<div style=${{ width, flexShrink: 0, display: "grid", gap: 14 }}>
    ${cards.map((c, i) => html`<${Pop} key=${i} delay=${18 + i * 9} x=${-30} y=${0} style=${{ ...ROW, borderLeft: `6px solid ${c.color}`, padding: "18px 24px 20px" }}>
      <div style=${{ font: `600 34px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: c.color }}>${c.name}</div>
      <div style=${{ marginTop: 10, font: `400 23px/1.38 ${BODY}`, color: "rgba(255,255,255,.84)" }}><${Rich} text=${c.text} /></div>
    <//>`)}</div>`;
}
function AimLine({ a }) {
  return html`<${Pop} delay=${70} style=${{ display: "flex", gap: 24, alignItems: "baseline", borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 20, font: `400 25px/1.4 ${BODY}`, color: C.white }}>
    <span style=${{ font: `600 28px/1.2 ${HEAD}`, color: C.amber, whiteSpace: "nowrap" }}>${a.label}</span><span><${Rich} text=${a.text} /></span><//>`;
}
// ---------- p-limits: solda kartlar, sagda bir panel: fiyatin parcalari (bars: [{ name, text, v, color, total, tag }]) veya hafta seridi (week: { title, color, days: [{ day, text, on }], event: { from, span, text } }) ----------
function PLimits(props) {
  const { s } = props;
  return html`<${Sheet} ...${props} foot=${html`<${AimLine} a=${s.aim} />`}>
    <${Fade} delay=${12} style=${{ font: `400 29px/1.42 ${BODY}`, color: "rgba(255,255,255,.88)", maxWidth: 1560 }}><${Rich} text=${s.lead} /><//>
    <div style=${{ display: "flex", gap: 40, alignItems: "stretch" }}>
      <${SideCards} cards=${s.cards} />
      <${Fade} delay=${22} style=${{ flex: 1, minWidth: 0, ...ROW, padding: "22px 28px 20px", display: "flex", flexDirection: "column", alignItems: "stretch" }}>
        ${s.week ? html`<${WeekStrip} w=${s.week} />` : s.stack ? html`<${PriceStack} s=${s} />` : html`<${PriceBars} s=${s} />`}
      <//>
    </div>
  <//>`;
}
const PANEL = { font: `600 25px/1.2 ${HEAD}`, color: "rgba(255,255,255,.7)" };
// stack: rakamsiz fiyat kulesi, alttan uste dizilir: { layers: [{ name, text, color, h }] (alttan uste), total: { name, text, color } }
function PriceStack({ s }) {
  const K = s.stack, L = [...K.layers].reverse(), p = useSpring(62, { damping: 200 });
  return html`<div style=${{ ...PANEL, marginBottom: 20 }}>${s.barsTitle}</div>
    <div style=${{ flex: 1, display: "flex", gap: 22 }}>
      <div style=${{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        ${L.map((b, i) => html`<${Pop} key=${i} delay=${26 + (L.length - 1 - i) * 9} y=${-40} style=${{ flex: `${b.h || 1} 1 0`, display: "flex", gap: 24, alignItems: "stretch" }}>
          <div style=${{ width: 270, flexShrink: 0, borderRadius: 12, background: b.color, display: "flex", alignItems: "center", padding: "0 22px", font: `600 29px/1.1 ${HEAD}`, letterSpacing: "-0.02em", color: "#04060C" }}>${b.name}</div>
          <div style=${{ alignSelf: "center", font: `400 23px/1.35 ${BODY}`, color: "rgba(255,255,255,.84)" }}>${b.text}</div>
        <//>`)}
      </div>
      <div style=${{ width: 26, border: `4px solid ${K.total.color}`, borderLeft: "none", borderRadius: "0 16px 16px 0", opacity: p }} />
      <div style=${{ width: 215, flexShrink: 0, alignSelf: "center", opacity: p }}>
        <div style=${{ font: `600 32px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: K.total.color }}>${K.total.name}</div>
        <div style=${{ marginTop: 10, font: `400 22px/1.35 ${BODY}`, color: "rgba(255,255,255,.84)" }}>${K.total.text}</div>
      </div>
    </div>`;
}
function PriceBars({ s }) {
  const H = 280; let run = 0;
  const bars = s.bars.map((b) => { const from = b.total ? 0 : run; if (!b.total) run += b.v; return { ...b, from }; });
  const max = Math.max(run, ...bars.map((b) => b.v));
  return html`<div style=${{ ...PANEL, marginBottom: 36 }}>${s.barsTitle}</div>
    <div style=${{ display: "flex", gap: 14 }}>${bars.map((b, i) => html`<${BuildBar} key=${i} b=${b} H=${H} max=${max} delay=${28 + i * 6} />`)}</div>`;
}
function WeekStrip({ w }) {
  const e = w.event, p = useSpring(62, { damping: 200 }), grid = { display: "grid", gridTemplateColumns: `repeat(${w.days.length}, minmax(0,1fr))`, columnGap: 14 };
  return html`<div style=${{ ...PANEL, marginBottom: 20 }}>${w.title}</div>
    <div style=${{ ...grid, flex: 1 }}>${w.days.map((d, i) => html`<${Pop} key=${i} delay=${28 + i * 6} style=${{ borderRadius: 14, padding: "20px 18px", background: d.on ? `${w.color}2e` : "rgba(255,255,255,.045)", border: `1.5px solid ${d.on ? w.color : "rgba(255,255,255,.12)"}`, boxShadow: d.on ? `0 0 26px ${w.color}44` : "none" }}>
      <div style=${{ font: `600 ${d.on ? 27 : 25}px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: d.on ? w.color : "rgba(255,255,255,.6)" }}>${d.day}</div>
      <div style=${{ marginTop: 14, font: `400 22px/1.38 ${BODY}`, color: d.on ? C.white : "rgba(255,255,255,.6)" }}><${Rich} text=${d.text} /></div>
    <//>`)}</div>
    ${e && html`<div style=${{ ...grid, marginTop: 18 }}><div style=${{ gridColumn: `${e.from} / span ${e.span}`, opacity: p, border: `1.5px dashed ${C.amber}`, borderRadius: 14, padding: "14px 18px", font: `400 22px/1.35 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${e.text} /></div></div>`}`;
}
function BuildBar({ b, H, max, delay }) {
  const p = useSpring(delay, { damping: 200 }), h = (b.v / max) * H, y = (b.from / max) * H;
  return html`<div style=${{ flex: "1 1 0", minWidth: 0 }}>
    <div style=${{ position: "relative", height: H, borderBottom: "1.5px solid rgba(255,255,255,.3)" }}>
      <div style=${{ position: "absolute", left: 0, right: 0, bottom: y, height: h * p, background: b.color, opacity: b.total ? 1 : 0.85, borderRadius: 8, boxShadow: b.total ? `0 0 26px ${b.color}66` : "none", display: "grid", placeItems: "center", overflow: "hidden" }}>
        ${b.tag && h >= 34 && html`<span style=${{ font: `600 28px/1 ${HEAD}`, color: "#04060C", opacity: p }}>${b.tag}</span>`}</div>
      ${b.tag && h < 34 && html`<div style=${{ position: "absolute", left: 0, right: 0, bottom: y + h + 8, textAlign: "center", font: `600 28px/1 ${HEAD}`, color: b.color, opacity: p }}>${b.tag}</div>`}
    </div>
    <div style=${{ marginTop: 16, opacity: p }}>
      <div style=${{ font: `600 25px/1.15 ${HEAD}`, color: b.total ? b.color : C.white }}>${b.name}</div>
      <div style=${{ marginTop: 8, font: `400 20px/1.35 ${BODY}`, color: "rgba(255,255,255,.76)" }}>${b.text}</div>
    </div>
  </div>`;
}

// ---------- p-line: butun surec tek sirada, soldan saga. lead, steps: [{ who, do, color, time }], foot: { ref, label, text }. Bir adimda bile time varsa (ornek "1 day") kutularin altina zaman cizgisi gelir. spans: [{ count, name, text, color }] kutularin ustunde donem basligi; strip: SumStrip ----------
const wrapLines = (t, cap) => { let n = 1, k = 0; for (const w of t.split(" ")) { if (k && k + 1 + w.length > cap) { n++; k = w.length; } else k += (k ? 1 : 0) + w.length; } return n; };
const roleColor = (n) => /^(CEO|CFO)/.test(n) ? "#1ECBD0" : /Marketing/.test(n) ? C.amber : /^(?!After).*(Sales|sales team|Key Account)/.test(n) ? "#00E487" : "#A1ADFF";
// Ust blok: solda katilimcilar kutusu, saginda mesaj. people: ["CEO", ...], peopleLabel, msg: { title, text }
function TopBlock({ s, tight }) {
  const n = s.people.length, rows = s.stack && s.spans.length > 2 ? Math.ceil(n / 3) : n > 4 ? Math.ceil(n / 2) : n;
  return html`<div style=${{ marginTop: tight ? 16 : 24, display: "flex", alignItems: "stretch", gap: 48 }}>
    <${Pop} delay=${12} style=${{ flexShrink: 0, minWidth: 420, display: "grid" }}>
      <div data-fit style=${{ background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${"#1ECBD0"}`, borderRadius: 18, padding: tight ? "10px 26px 12px" : "14px 26px 18px" }}>
        <div style=${{ font: `600 26px/1.15 ${HEAD}`, color: C.white }}>${s.peopleLabel || "Participants"}</div>
        <div style=${{ marginTop: 9, display: "grid", gridAutoFlow: "column", gridTemplateRows: `repeat(${rows}, auto)`, justifyContent: "start", columnGap: 44, rowGap: 5 }}>
          ${s.people.map((m, i) => html`<div key=${i} style=${{ display: "flex", gap: 12, font: `500 21.5px/1.25 ${BODY}`, color: C.white, whiteSpace: "nowrap" }}><span style=${{ width: 11, height: 11, borderRadius: "50%", flexShrink: 0, marginTop: 8, background: roleColor(m) }} />${m}</div>`)}
        </div>
      </div>
    <//>
    <${Fade} delay=${18} style=${{ flex: 1, minWidth: 0, alignSelf: "center" }}>
      <div style=${{ font: `600 38px/1.12 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}>${s.msg.title}</div>
      <div style=${{ marginTop: 10, font: `400 25px/1.38 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${s.msg.text} /></div>
    <//>
  </div>`;
}
// steps[].join: "or" / "or both" = secenek, "" = ok yok (ayri surec); steps[].n: kutudaki numara (yoksa sirayla), steps[].plain: numarasiz
// stack: true = her donem (spans) kendi sirasinda, alt alta: iki ayri surec. final: { n, who, do, color, after: [{ label, text }] } = iki siranin da ardindan gelen ortak kutu
// steps[].alt: true = AYRI YOL: onceki kutunun yanina degil ALTINA gelir, her yola kendi oku gider (yan yana "or" kullanilmaz). way = yolun adi
const wayCols = (steps) => { const g = []; steps.forEach((x, i) => { if (x.alt && g.length) g[g.length - 1].push(i); else g.push([i]); }); return g; };
function Fork({ from, to, colors, delay }) {
  const p = useSpring(delay, { damping: 200 }), n = Math.max(from, to), ys = Array.from({ length: n }, (_, i) => ((i + 0.5) * 100) / n);
  const head = (y, c, k) => html`<svg key=${k} width="16" height="24" viewBox="0 0 16 24" style=${{ position: "absolute", right: 0, top: `${y}%`, transform: "translateY(-50%)", opacity: p }}><path d="M3 2 L13 12 L3 22" fill="none" stroke=${c} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>`;
  return html`<div style=${{ position: "relative", width: 66, flexShrink: 0, alignSelf: "stretch" }}>
    <svg width="66" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style=${{ position: "absolute", inset: 0, height: "100%", overflow: "visible", opacity: p }}>
      ${ys.map((y, i) => html`<path key=${i} d=${to > 1 ? `M4 50 C55 50 40 ${y} 94 ${y}` : `M4 ${y} C60 ${y} 45 50 94 50`} fill="none" stroke=${colors[i] || colors[0]} strokeWidth="3.5" vectorEffect="non-scaling-stroke" />`)}</svg>
    ${to > 1 ? ys.map((y, i) => head(y, colors[i] || colors[0], i)) : head(50, colors[0], 0)}
  </div>`;
}
function WayStack({ list, nums, f, delay, split }) {
  return html`<div style=${{ display: "grid", gridAutoRows: "1fr", gap: 20, height: "100%" }}>${list.map((x, i) => html`<${Pop} key=${i} delay=${delay + i * 8} style=${{ display: "grid" }}>
    <div data-fit style=${{ background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${x.color}`, borderRadius: 18, padding: "13px 18px 14px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style=${{ display: "flex", alignItems: "center", gap: 13 }}>
        ${nums[i] != null && html`<span style=${{ width: 42, height: 42, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", background: x.color, color: "#04060C", font: `600 23px/1 ${HEAD}` }}>${nums[i]}</span>`}
        <div style=${{ font: `600 ${f + 1}px/1.15 ${HEAD}`, letterSpacing: "-0.02em", color: C.white }}>${x.way && html`<span style=${{ color: x.color, marginRight: 14, display: split ? "block" : "inline" }}>${x.way}</span>`}${x.who}</div></div>
      <div style=${{ marginTop: 8, font: `400 ${f}px/1.32 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${x.do} /></div>
    </div><//>`)}</div>`;
}
function StackCard({ x, n, f, low, children }) {
  return html`<div data-fit style=${{ position: "relative", minHeight: low ? 124 : 176, background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${x.color}`, borderRadius: 18, padding: low ? "23px 14px 9px" : n == null ? "18px 18px 15px" : "27px 15px 13px" }}>
    ${n != null && html`<span style=${{ position: "absolute", top: -23, left: 15, width: 42, height: 42, borderRadius: "50%", display: "grid", placeItems: "center", background: x.color, color: "#04060C", font: `600 23px/1 ${HEAD}` }}>${n}</span>`}
    <div style=${{ font: `600 ${f + 1}px/1.13 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}>${x.who}</div>
    <div style=${{ marginTop: 7, font: `400 ${f - 0.5}px/1.31 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${x.do} /></div>${children}
  </div>`;
}
function StackRows({ s, nums }) {
  let at = 0;
  const low = s.spans.length > 2, colsOf = (a, b) => wayCols(s.steps.slice(a, b)), counts = s.spans.map((x, i) => { const a = s.spans.slice(0, i).reduce((q, z) => q + z.count, 0); return colsOf(a, a + x.count).length; }), most = Math.max(...counts), F = s.final, wide = most < 3 && !F, f = wide ? (low ? 23.5 : 26) : low ? 19 : F ? 21 : 22;
  return html`<div style=${{ display: "flex", gap: 7, alignItems: "stretch" }}>
    <div style=${{ flex: 1, minWidth: 0, display: "grid", gap: low ? 34 : 36 }}>
      ${s.spans.map((r, k) => { const from = at; at += r.count; return html`<div key=${k} style=${{ display: "flex", gap: 14, alignItems: "stretch" }}>
        <${Pop} delay=${20 + k * 26} x=${-24} y=${0} style=${{ width: wide ? 260 : F || low ? 188 : 236, flexShrink: 0, alignSelf: "center" }}>
          <div style=${{ font: `600 ${low ? 28 : F ? 31 : 34}px/1.08 ${HEAD}`, letterSpacing: "-0.03em", color: r.color }}>${r.name}</div>
          <div style=${{ marginTop: 8, font: `400 20px/1.32 ${BODY}`, color: "rgba(255,255,255,.8)" }}>${r.text}</div><//>
        <div style=${{ flex: 1, minWidth: 0, display: "flex", alignItems: "stretch", gap: F ? 4 : 7 }}>
          ${colsOf(from, at).map((g, i, all) => { const x = s.steps[from + g[0]], prev = i ? all[i - 1].length : 1, d = 22 + (from + g[0]) * 7, m = g.length > 1 ? most - all.length + 1 : 1; return html`<${React.Fragment} key=${i}>
            ${(i > 0 || g.length > 1) && (g.length > 1 || prev > 1 ? html`<${Fork} from=${prev} to=${g.length} colors=${(g.length > 1 ? g : all[i - 1]).map((q) => s.steps[from + q].color)} delay=${d} />` : html`<${StepArrow} color=${x.color} delay=${d} />`)}
            ${g.length > 1 ? html`<div style=${{ flex: `${m} 1 ${(m - 1) * 48}px`, minWidth: 0 }}><${WayStack} list=${g.map((q) => s.steps[from + q])} nums=${g.map((q) => nums[from + q])} f=${wide ? 24 : 21.5} delay=${d + 4} /></div>`
              : html`<${Pop} delay=${d + 2} style=${{ flex: "1 1 0", minWidth: 0, display: "grid" }}><${StackCard} x=${x} n=${nums[from + g[0]]} f=${f} low=${low} /><//>`}
          <//>`; })}
          ${!s.steps.slice(from, at).some((x) => x.alt) && Array.from({ length: most - counts[k] }, (_, i) => html`<${React.Fragment} key=${"b" + i}><div style=${{ visibility: "hidden", display: "flex" }}><${StepArrow} color=${r.color} delay=${0} /></div><div style=${{ flex: "1 1 0", minWidth: 0 }} /><//>`)}
          ${F && html`<${StepArrow} color=${r.color} delay=${22 + at * 7} />`}
        </div></div>`; })}
    </div>
    ${F && html`<${Pop} delay=${84} style=${{ width: 270, flexShrink: 0, display: "grid" }}><${StackCard} x=${F} n=${F.n} f=${f}>
      ${(F.after || []).map((q, i) => html`<div key=${i} style=${{ marginTop: 16, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 12, font: `400 ${f - 0.5}px/1.31 ${BODY}`, color: "rgba(255,255,255,.86)" }}>
        <div style=${{ font: `600 ${f + 1}px/1.2 ${HEAD}`, color: F.color }}>${q.label}</div><${Rich} text=${q.text} /></div>`)}<//><//>`}
  </div>`;
}
// fan: N ayri baslangic (alt alta) -> ortak kutular. steps = once spans.length kadar baslangic, sonra ortak adimlar
function FanRows({ s, nums }) {
  const R = s.spans.length, st = s.steps.slice(0, R), sh = s.steps.slice(R);
  return html`<div style=${{ display: "flex", alignItems: "stretch", gap: 7, minHeight: 440 }}>
    <div style=${{ width: R === 1 ? 380 : 560, flexShrink: 0, display: "grid", gridAutoRows: "1fr", gap: 20 }}>
      ${st.map((x, i) => html`<${Pop} key=${i} delay=${22 + i * 9} x=${-24} y=${0} style=${{ display: "grid" }}><div data-fit style=${{ display: "flex", gap: 18, alignItems: "center", background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderLeft: `6px solid ${x.color}`, borderRadius: 18, padding: "14px 18px" }}>
        <span style=${{ width: 46, height: 46, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", background: x.color, color: "#04060C", font: `600 25px/1 ${HEAD}` }}>${nums[i]}</span>
        <div style=${{ minWidth: 0 }}><div style=${{ font: `600 24px/1.15 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}>${s.spans[i].name && html`<span style=${{ color: x.color, marginRight: 12 }}>${s.spans[i].name}</span>`}${x.who}</div>
          <div style=${{ marginTop: 7, font: `400 21.5px/1.32 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${x.do} /></div></div></div><//>`)}
    </div>
    <${Fade} delay=${50} style=${{ width: 62, flexShrink: 0, display: "grid" }}><svg width="62" height="100%" viewBox="0 0 100 300" preserveAspectRatio="none" style=${{ overflow: "visible", height: "100%" }}>
      ${st.map((x, i) => { const y = ((i + 0.5) * 300) / R; return html`<path key=${i} d=${`M4 ${y} C60 ${y} 40 150 100 150`} fill="none" stroke=${x.color} strokeWidth="3.5" vectorEffect="non-scaling-stroke" />`; })}</svg><//>
    ${sh.map((x, i) => html`<${React.Fragment} key=${i}><${StepArrow} color=${x.color} delay=${56 + i * 8} />
      <${Pop} delay=${58 + i * 8} style=${{ flex: "1 1 0", minWidth: 0, display: "grid" }}><${StackCard} x=${x} n=${nums[R + i]} f=${23}>
        ${(x.after || []).map((q, j) => html`<div key=${j} style=${{ marginTop: 12, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 10, font: `400 22px/1.3 ${BODY}`, color: "rgba(255,255,255,.86)" }}><div style=${{ font: `600 23px/1.2 ${HEAD}`, color: x.color }}>${q.label}</div><${Rich} text=${q.text} /></div>`)}<//><//><//>`)}
  </div>`;
}
// Sonra bakilacak sayfa: sag ustte soru isareti (s.soru)
const Soru = () => html`<div style=${{ position: "absolute", right: 0, top: 0, width: 92, height: 92, borderRadius: 46, display: "grid", placeItems: "center", background: "#FFB547", color: "#05070D", font: `700 60px/1 ${HEAD}` }}>?</div>`;

// Yalniz gerekirse yapilan adim (steps[].skip = "gerekmezse" yazisi): kutu kisa, altindan bir ok dogrudan sonraki kutuya gider
const SKIP = "70%";
function SkipStep({ x, n, delay, pad, whoF, doF }) {
  return html`<div style=${{ flex: "1.5 1 0", minWidth: 0, position: "relative" }}>
    <${Pop} delay=${delay} style=${{ height: SKIP, display: "grid" }}><div data-fit style=${{ position: "relative", background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${x.color}`, borderRadius: 18, padding: `27px ${pad}px 8px` }}>
      <span style=${{ position: "absolute", top: -25, left: pad, width: 46, height: 46, borderRadius: "50%", display: "grid", placeItems: "center", background: x.color, color: "#04060C", font: `600 25px/1 ${HEAD}` }}>${n}</span>
      <div style=${{ font: `600 ${whoF - 1}px/1.15 ${HEAD}`, letterSpacing: "-0.02em", color: x.color }}>${x.way}</div>
      <div style=${{ marginTop: 3, font: `600 ${whoF}px/1.15 ${HEAD}`, letterSpacing: "-0.02em", color: C.white }}>${x.who}</div>
      <div style=${{ marginTop: 6, font: `400 ${doF}px/1.3 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${x.do} /></div></div><//>
    <${Fade} delay=${delay + 8} style=${{ position: "absolute", left: -38, right: -38, bottom: "6%" }}>
      <div style=${{ textAlign: "center", marginBottom: 7, font: `600 ${whoF - 1}px/1.1 ${HEAD}`, color: C.amber }}>${x.skip}</div>
      <div style=${{ position: "relative", height: 24 }}><div style=${{ position: "absolute", left: 0, right: 5, top: 10, height: 3.5, background: C.amber }} />
        <svg width="16" height="24" viewBox="0 0 16 24" style=${{ position: "absolute", right: 0, top: 0 }}><path d="M3 2 L13 12 L3 22" fill="none" stroke=${C.amber} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg></div><//>
  </div>`;
}
function PLine({ s, meta, index, total }) {
  const cols = wayCols(s.steps), wt = (g) => (g.length > 1 ? (cols.length > 4 ? 1.75 : 1.6) : s.steps[g[0]].skip ? 1.5 : 1), forks = cols.map((g, i) => (i ? g.length > 1 || cols[i - 1].length > 1 : false)), timed = s.steps.some((x) => x.time), k = cols.length, gap = k > 7 ? 40 : 48, foots = s.foots || [];
  const pad = k > 7 ? 13 : 17, whoF = k > 7 ? 20.5 : k > 6 ? 22 : k > 5 ? 23 : 25, doF = k > 7 ? 20 : k > 6 ? 21 : k > 5 ? 22.5 : k > 4 ? 23.5 : 25;
  const unit = (1680 - gap * (k - 1) - 32 * forks.filter(Boolean).length) / cols.reduce((a, g) => a + wt(g), 0);
  const whoH = Math.max(...cols.filter((g) => g.length < 2 && !s.steps[g[0]].skip).map((g) => wrapLines(s.steps[g[0]].who, (unit - 2 * pad) / (whoF * 0.54)))) * whoF * 1.13;
  const spanCols = (i) => { const a = s.spans.slice(0, i).reduce((q, z) => q + z.count, 0), l = cols.map((g, c) => [g, c]).filter(([g]) => g[0] >= a && g[0] < a + s.spans[i].count); return { w: l.reduce((q, [g]) => q + wt(g), 0), b: (l.length - 1) * gap + l.slice(1).filter(([, c]) => forks[c]).length * 32 }; };
  let num = 0;
  const nums = s.steps.map((x) => (x.plain ? null : x.alt ? num : (num = x.n || num + 1)));
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      ${s.soru && html`<${Soru} />`}
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${0} style=${{ marginTop: s.strip ? 14 : 22, font: `600 ${s.strip ? 60 : 64}px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <${TopBlock} s=${s} tight=${!!s.strip || (s.stack && s.spans.length > 2)} />
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: s.stack ? 42 : s.spans ? 34 : 30 }}>${s.fan ? html`<${FanRows} s=${s} nums=${nums} />` : s.stack ? html`<${StackRows} s=${s} nums=${nums} />` : html`
        ${s.spans && html`<${Fade} delay=${22} style=${{ display: "flex", gap }}>
          ${s.spans.map((x, i) => html`<div key=${i} style=${{ flex: `${spanCols(i).w} 1 ${spanCols(i).b}px`, minWidth: 0, borderBottom: `3px solid ${x.color}`, paddingBottom: 8, display: "flex", gap: 14, alignItems: "baseline", whiteSpace: "nowrap" }}>
            <span style=${{ font: `600 28px/1.1 ${HEAD}`, letterSpacing: "-0.02em", color: x.color }}>${x.name}</span><span style=${{ font: `400 21px/1.2 ${BODY}`, color: "rgba(255,255,255,.8)" }}>${x.text}</span></div>`)}
        <//>`}
        <div style=${{ display: "flex", alignItems: "stretch", gap: (gap - 34) / 2 }}>
          ${cols.map((g, c) => { const i = g[0], x = s.steps[i]; return html`<${React.Fragment} key=${i}>
            ${c > 0 && (forks[c] ? html`<${Fork} from=${cols[c - 1].length} to=${g.length} colors=${(g.length > 1 ? g : cols[c - 1]).map((q) => s.steps[q].color)} delay=${22 + i * 7} />` : x.skip || s.steps[i - 1].skip ? html`<div style=${{ display: "flex", alignSelf: "stretch", flexShrink: 0 }}><div style=${{ height: SKIP, display: "flex", alignItems: "center" }}><${StepArrow} color=${x.color} delay=${22 + i * 7} /></div></div>` : html`<${StepArrow} color=${x.color} delay=${22 + i * 7} />`)}
            ${x.skip ? html`<${SkipStep} x=${x} n=${nums[i]} delay=${24 + i * 7} pad=${pad} whoF=${whoF} doF=${doF} />` : g.length > 1 ? html`<div style=${{ flex: `${wt(g)} 1 0`, minWidth: 0 }}><${WayStack} list=${g.map((q) => s.steps[q])} nums=${g.map((q) => nums[q])} f=${k > 4 ? 21 : 23} split=${k > 3} delay=${24 + i * 7} /></div>` : html`
            <${Pop} delay=${24 + i * 7} style=${{ flex: "1 1 0", minWidth: 0, display: "grid", margin: forks.some(Boolean) ? "24px 0" : 0 }}>
              <div data-fit style=${{ position: "relative", minHeight: s.strip ? 0 : forks.some(Boolean) ? 220 : s.spans ? 270 : 300, background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `5px solid ${x.color}`, borderRadius: 18, padding: `${x.plain ? 22 : 31}px ${pad}px 16px` }}>
                ${!x.plain && html`<span style=${{ position: "absolute", top: -25, left: pad, width: 46, height: 46, borderRadius: "50%", display: "grid", placeItems: "center", background: x.color, color: "#04060C", font: `600 25px/1 ${HEAD}` }}>${nums[i]}</span>`}
                <div style=${{ minHeight: whoH, font: `600 ${whoF}px/1.13 ${HEAD}`, letterSpacing: "-0.02em", color: C.white }}>${x.who}</div>
                <div style=${{ marginTop: 10, font: `400 ${doF}px/1.34 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${x.do} /></div>
              </div>
            <//>`}
          <//>`; })}
        </div>
        ${timed && html`<${Fade} delay=${76} style=${{ position: "relative", display: "flex", gap }}>
          <div style=${{ position: "absolute", left: 0, right: 0, top: 9, height: 3, background: "rgba(255,255,255,.28)" }} />
          ${s.steps.map((x, i) => html`<div key=${i} style=${{ flex: "1 1 0", minWidth: 0, position: "relative", textAlign: "center" }}>
            <div style=${{ width: 20, height: 20, margin: "0 auto", borderRadius: "50%", background: x.color }} />
            <div style=${{ marginTop: 10, font: `600 24px/1.2 ${HEAD}`, color: C.white }}>${x.time}</div></div>`)}
        <//>`}
      `}</div>
      ${s.strip && html`<${SumStrip} k=${s.strip} delay=${80} />`}
      ${foots.length > 0 && html`<${Pop} delay=${84} style=${{ display: "flex", gap: 60, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 16 }}>
        ${foots.map((x, i) => html`<div key=${i} style=${{ display: "flex", gap: 14, alignItems: "center", font: `400 22px/1.3 ${BODY}`, color: "rgba(255,255,255,.82)" }}>
          <span style=${{ width: 44, height: 44, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: C.amber, color: "#04060C", font: `600 24px/1 ${HEAD}` }}>${x.q ? "?" : x.ref || "!"}</span>
          ${x.label && html`<span style=${{ font: `600 24px/1.2 ${HEAD}`, color: C.amber, whiteSpace: "nowrap" }}>${x.label}</span>`}<span><${Rich} text=${x.text} /></span></div>`)}
      <//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
// ---------- p-branch: ortak baslangic, sonra alt alta farkli uzunlukta yollar; son baslangic kutusunun altindan okla aciklama. start: [step], ways: [[step], ...] (ilk adimda way), note: { color, rows: [{ label, text }] }, foots ----------
function PBranch({ s, meta, index, total }) {
  const SW = 268, K = s.start.length, most = Math.max(...s.ways.map((w) => w.length)), cx = (K - 1) * (SW + 48) + SW / 2, nc = s.note.color, p = useSpring(80, { damping: 200 });
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      ${s.soru && html`<${Soru} />`}
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${0} style=${{ marginTop: 16, font: `600 60px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <${TopBlock} s=${s} tight=${true} />
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingTop: 34 }}>
        <div style=${{ display: "flex", alignItems: "stretch", gap: 7 }}>
          ${s.start.map((x, i) => html`<${React.Fragment} key=${i}>${i > 0 && html`<${StepArrow} color=${x.color} delay=${22 + i * 7} />`}
            <${Pop} delay=${24 + i * 7} style=${{ width: SW, flexShrink: 0, display: "grid" }}><${StackCard} x=${x} n=${i + 1} f=${22} /><//><//>`)}
          <${Fork} from=${1} to=${s.ways.length} colors=${s.ways.map((w) => w[0].color)} delay=${40} />
          <div style=${{ flex: 1, minWidth: 0, display: "grid", gridAutoRows: "1fr", gap: 20 }}>
            ${s.ways.map((w, k) => html`<div key=${k} style=${{ display: "flex", alignItems: "stretch", gap: 7 }}>
              ${w.map((x, i) => html`<${React.Fragment} key=${i}>${i > 0 && html`<${StepArrow} color=${x.color} delay=${44 + k * 10 + i * 6} />`}
                <div style=${{ flex: "1 1 0", minWidth: 0 }}><${WayStack} list=${[x]} nums=${[K + i + 1]} f=${20.5} split=${w.length > 1} delay=${46 + k * 10 + i * 6} /></div><//>`)}
            </div>`)}
          </div>
        </div>
        <svg width="26" height="34" viewBox="0 0 26 38" style=${{ marginLeft: cx - 13, opacity: p, flexShrink: 0 }}><path d="M13 3 V34 M3 23 L13 34 L23 23" fill="none" stroke=${nc} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <${Pop} delay=${84}><div data-fit style=${{ background: "rgba(16,21,31,.94)", border: `2px solid ${nc}`, borderRadius: 18, padding: "12px 22px 13px", display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 26, rowGap: 8, alignItems: "baseline" }}>
          ${s.note.rows.map((q, i) => html`<${React.Fragment} key=${i}><div style=${{ font: `600 23px/1.25 ${HEAD}`, letterSpacing: "-0.02em", color: nc, whiteSpace: "nowrap" }}>${q.label}</div><div style=${{ font: `400 21px/1.32 ${BODY}`, color: "rgba(255,255,255,.9)" }}><${Rich} text=${q.text} /></div><//>`)}
        </div><//>
      </div>
      ${(s.foots || []).length > 0 && html`<${Pop} delay=${90} style=${{ display: "flex", gap: 60, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 12, marginTop: 12 }}>
        ${s.foots.map((x, i) => html`<div key=${i} style=${{ display: "flex", gap: 14, alignItems: "center", font: `400 22px/1.3 ${BODY}`, color: "rgba(255,255,255,.82)" }}>
          <span style=${{ width: 40, height: 40, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: C.amber, color: "#04060C", font: `600 23px/1 ${HEAD}` }}>${x.q ? "?" : "!"}</span>
          ${x.label && html`<span style=${{ font: `600 24px/1.2 ${HEAD}`, color: C.amber, whiteSpace: "nowrap" }}>${x.label}</span>`}<span><${Rich} text=${x.text} /></span></div>`)}<//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
// ---------- p-merge: alt alta iki giris (soldan saga), tek cizgiyle altta ortak yola baglanir. groups: [{ key, name, sub, color, steps }], then: { key, text, color, condLabel, steps: [{ who, do, cond }] }, aim ----------
const MG = { label: 310, row: 173, gap: 28, col: 294, arrow: 44, bus: 1662, link: 84, cCol: 240, cArrow: 48 }; // ustte 310 + 4 x 294 + 3 x 44 = 1618; altta 6 x 240 + 5 x 48 = 1680
function MergeStep({ s, id, color, width, delay }) {
  return html`<${Pop} delay=${delay} style=${{ width, flexShrink: 0, display: "grid" }}>
    <div style=${{ background: "rgba(16,21,31,.94)", border: s.cond ? `1.5px dashed ${C.amber}99` : "1px solid rgba(255,255,255,.14)", borderTop: `4px solid ${s.cond ? C.amber : color}`, borderRadius: 16, padding: "14px 18px 14px" }}>
      <div style=${{ display: "flex", alignItems: "center", gap: 12, minHeight: 46 }}>
        <span style=${{ width: 44, height: 44, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: s.cond ? C.amber : color, color: "#04060C", font: `600 20px/1 ${HEAD}` }}>${id}</span>
        <span style=${{ font: `600 22px/1.12 ${HEAD}`, color: C.white }}>${s.who}</span>
      </div>
      <div style=${{ marginTop: 10, font: `400 21px/1.34 ${BODY}`, color: "rgba(255,255,255,.86)" }}><${Rich} text=${s.do} /></div>
    </div>
  <//>`;
}
function MergeRow({ steps, k, color, delay, width, arrow }) {
  return html`<div style=${{ display: "flex", alignItems: "stretch" }}>${steps.map((s, i) => html`<${React.Fragment} key=${i}>
    ${i > 0 && html`<div style=${{ width: arrow, display: "grid", placeItems: "center" }}><${StepArrow} color=${color} delay=${delay + i * 6} /></div>`}
    <${MergeStep} s=${s} id=${k + (i + 1)} color=${color} width=${width} delay=${delay + 4 + i * 6} />
  <//>`)}</div>`;
}
function PMerge({ s, meta, index, total }) {
  const t = s.then, G = s.groups, top = G.length * MG.row + (G.length - 1) * MG.gap, yl = top + 32, cs = MG.cCol + MG.cArrow;
  const p = useSpring(46, { damping: 200, mass: 1.6 }), p2 = useSpring(56, { damping: 200, mass: 1.6 }), q = useSpring(66, { damping: 200 });
  const ci = t.steps.findIndex((x) => x.cond), cn = t.steps.filter((x) => x.cond).length;
  const end = (g) => MG.label + g.steps.length * (MG.col + MG.arrow) - MG.arrow + 10, mid = (i) => i * (MG.row + MG.gap) + MG.row / 2;
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${0} style=${{ marginTop: 18, font: `600 60px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style=${{ position: "relative", height: top + MG.link }}>
          <svg width="1680" height=${top + MG.link} style=${{ position: "absolute", inset: 0, overflow: "visible", filter: `drop-shadow(0 0 8px ${t.color}88)` }} fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            ${G.map((g, i) => html`<path key=${i} d=${i === 0 ? `M${end(g)} ${mid(i)} H${MG.bus - 16} Q${MG.bus} ${mid(i)} ${MG.bus} ${mid(i) + 16} V${mid(1)}` : `M${end(g)} ${mid(i)} H${MG.bus}`} stroke=${g.color} strokeDasharray="1100" strokeDashoffset=${1100 * (1 - p)} />`)}
            <path d=${`M${MG.bus} ${mid(1)} V${yl - 16} Q${MG.bus} ${yl} ${MG.bus - 16} ${yl} H76 Q60 ${yl} 60 ${yl + 16} V${top + MG.link - 10}`} stroke=${t.color} strokeDasharray="1900" strokeDashoffset=${1900 * (1 - p2)} />
            <path d=${`M50 ${top + MG.link - 18} L60 ${top + MG.link - 6} L70 ${top + MG.link - 18}`} stroke=${t.color} opacity=${p2 > 0.95 ? 1 : 0} />
            <circle cx=${MG.bus} cy=${mid(1)} r="8" fill=${t.color} opacity=${p2} />
          </svg>
          ${G.map((g, i) => html`<div key=${i} style=${{ position: "absolute", left: 0, top: i * (MG.row + MG.gap), height: MG.row, display: "flex", alignItems: "stretch" }}>
            <${Pop} delay=${14 + i * 14} x=${-30} y=${0} style=${{ width: MG.label, flexShrink: 0, paddingRight: 26, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style=${{ font: `600 36px/1.06 ${HEAD}`, letterSpacing: "-0.035em", color: g.color }}>${g.name}</div>
              <div style=${{ marginTop: 9, font: `400 20px/1.34 ${BODY}`, color: "rgba(255,255,255,.74)" }}>${g.sub}</div>
            <//>
            <${MergeRow} steps=${g.steps} k=${g.key} color=${g.color} delay=${18 + i * 14} width=${MG.col} arrow=${MG.arrow} />
          </div>`)}
          <div style=${{ position: "absolute", left: 1180, top: yl, transform: "translate(-50%,-50%)", opacity: q, background: "#0A1018", border: `1.5px solid ${t.color}`, borderRadius: 99, padding: "8px 24px", font: `600 21px/1.2 ${BODY}`, color: C.white, whiteSpace: "nowrap" }}>${t.text}</div>
          ${ci >= 0 && html`<div style=${{ position: "absolute", left: ci * cs, width: cn * cs - MG.cArrow, bottom: 8, opacity: q, display: "flex", alignItems: "center", gap: 12, font: `600 20px/1 ${BODY}`, color: C.amber }}><span style=${{ flex: 1, height: 2, background: C.amber }} />${t.condLabel}<span style=${{ flex: 1, height: 2, background: C.amber }} /></div>`}
        </div>
        <${MergeRow} steps=${t.steps} k=${t.key} color=${t.color} delay=${62} width=${MG.cCol} arrow=${MG.cArrow} />
      </div>
      <${AimLine} a=${s.aim} />
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- p-compare: iki sutunlu karsilastirma. cols: [{ name, color }], rows: [{ k, v: [sol, sag] }] ----------
function PCompare(props) {
  const { s } = props, grid = { display: "grid", gridTemplateColumns: "250px 1fr 1fr", columnGap: 28 };
  return html`<${Sheet} ...${props} foot=${html`<${AimLine} a=${s.aim} />`}>
    <${Fade} delay=${12} style=${{ font: `400 29px/1.42 ${BODY}`, color: "rgba(255,255,255,.88)", maxWidth: 1600 }}><${Rich} text=${s.lead} /><//>
    <div>
      <div style=${grid}><span />${s.cols.map((c, i) => html`<${Pop} key=${i} delay=${18 + i * 8} style=${{ borderBottom: `5px solid ${c.color}`, padding: "0 24px 16px", font: `600 46px/1 ${HEAD}`, letterSpacing: "-0.03em", color: c.color }}>${c.name}<//>`)}</div>
      ${s.rows.map((r, i) => html`<${Pop} key=${i} delay=${30 + i * 9} style=${{ ...grid, alignItems: "stretch", marginTop: 12 }}>
        <div style=${{ alignSelf: "center", font: `600 25px/1.2 ${HEAD}`, color: "rgba(255,255,255,.7)" }}>${r.k}</div>
        ${r.v.map((v, j) => html`<div key=${j} style=${{ ...ROW, padding: "20px 24px", font: `400 27px/1.35 ${BODY}`, color: C.white }}><${Rich} text=${v} /></div>`)}
      <//>`)}
    </div>
  <//>`;
}

// ---------- p-pulse: tek sayfada iki toplanti alt alta. lead, lanes: [{ day, name, sub, color, people, steps: [{ who, do }], result }], defs: [{ name, when, text, color }] ----------
function PPulse({ s, meta, index, total }) {
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", inset: 0, background: "rgba(5,8,16,.8)" }} />
    <div data-body style=${{ ...PAD, top: 84 }}>
      <${Kicker} text=${s.kicker} delay=${2} />
      <${RiseText} text=${s.title} delay=${6} stagger=${2} gradientWords=${0} style=${{ marginTop: 22, font: `600 64px/1.04 ${HEAD}`, letterSpacing: "-0.04em" }} />
      <${Fade} delay=${12} style=${{ marginTop: 14, font: `400 25px/1.38 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${s.lead} /><//>
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>
        ${s.lanes.map((l, i) => { const d = 18 + i * 32, cols = Math.max(...l.rooms.map((r) => r.people.length)); return html`<div key=${i} style=${{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 9 }}>
          <${Pop} delay=${d} style=${{ display: "grid" }}><div data-fit style=${{ display: "flex", alignItems: "center", gap: 26, background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderLeft: `6px solid ${l.color}`, borderRadius: 18, padding: "7px 20px" }}>
            <div style=${{ width: 322, flexShrink: 0 }}>
              <div style=${{ font: `600 29px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white, whiteSpace: "nowrap" }}><span style=${{ color: l.color, marginRight: 12 }}>${l.day}</span>${l.name}</div>
              <div style=${{ marginTop: 5, font: `400 20px/1.3 ${BODY}`, color: "rgba(255,255,255,.78)" }}>${l.sub}</div></div>
            <div style=${{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: `${l.rooms.length > 1 ? "68px " : ""}repeat(${cols}, auto)`, justifyContent: "space-between", columnGap: 10 }}>
              ${l.rooms.map((r, k) => html`<${React.Fragment} key=${k}>${k > 0 && html`<div style=${{ gridColumn: "1 / -1", height: 1, background: "rgba(255,255,255,.18)" }} />`}${l.rooms.length > 1 && html`<div style=${{ padding: "4px 0", font: `600 22px/1.3 ${HEAD}`, color: l.color }}>${r.name}</div>`}
                ${r.people.map((q, z) => html`<div key=${z} style=${{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", font: `500 ${l.rooms.length > 1 || cols > 5 ? 18.5 : 20}px/1.3 ${BODY}`, color: C.white, whiteSpace: "nowrap" }}><span style=${{ width: 11, height: 11, borderRadius: "50%", flexShrink: 0, background: roleColor(q) }} />${q}</div>`)}<//>`)}
            </div></div><//>
          <div style=${{ display: "flex", alignItems: "stretch", gap: 7 }}>${l.steps.map((x, k) => html`<${React.Fragment} key=${k}>${k > 0 && html`<${StepArrow} color=${l.color} delay=${d + 4 + k * 7} />`}<${Pop} delay=${d + 6 + k * 7} style=${{ flex: "1 1 0", minWidth: 0, display: "grid" }}><div data-fit style=${{ background: "rgba(16,21,31,.94)", border: "1px solid rgba(255,255,255,.14)", borderTop: `4px solid ${l.color}`, borderRadius: 16, padding: "9px 14px 10px" }}>
            <div style=${{ display: "flex", alignItems: "center", gap: 10, font: `600 23px/1.1 ${HEAD}`, letterSpacing: "-0.03em", color: C.white }}><span style=${{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", background: l.color, color: "#04060C", font: `600 20px/1 ${HEAD}`, letterSpacing: 0 }}>${k + 1}</span>${x.who}</div>
            <div style=${{ marginTop: 6, font: `400 21px/1.28 ${BODY}`, color: "rgba(255,255,255,.88)" }}><${Rich} text=${x.do} /></div></div><//><//>`)}</div>
          <${Fade} delay=${d + 34} style=${{ font: `400 21px/1.25 ${BODY}`, color: C.white }}><span style=${{ font: `600 21px/1.25 ${HEAD}`, color: l.color, marginRight: 12 }}>Result</span><${Rich} text=${l.result} /><//>
        </div>`; })}
      </div>
      <${Pop} delay=${84} style=${{ display: "grid", gridTemplateColumns: "1fr .92fr 1.3fr", gap: 30, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: 12 }}>
        ${s.defs.map((x, i) => html`<div key=${i} style=${{ borderLeft: `5px solid ${x.color}`, paddingLeft: 16, font: `400 20px/1.32 ${BODY}`, color: "rgba(255,255,255,.84)" }}><div style=${{ font: `600 23px/1.2 ${HEAD}`, color: x.color }}>${x.name}<span style=${{ marginLeft: 12, font: `500 19px/1.2 ${BODY}`, color: C.white }}>${x.when}</span></div><${Rich} text=${x.text} /></div>`)}
      <//>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
registerSlideTypes({ "p-branch": PBranch, "p-pulse": PPulse, "p-matrix": PMatrix, "p-flow": PFlow, "p-notes": PNotes, "p-table": PTable, "p-map": PMap, "p-cards": PCards, "p-raci": PRaci, "p-glossary": PGlossary, "p-week": PWeek, "p-line": PLine, "p-duty": PDuty, "p-attend": PAttend, "p-views": PViews, "p-rooms": PRooms, "p-limits": PLimits, "p-compare": PCompare, "p-merge": PMerge });
