// "corridor" slayt tipleri: veri gorsellestirmesi agirlikli, her slayt kendi Remotion animasyonuyla.
// Slayt metinleri ve rakamlar bu dosyada DEGIL, sunumun index.html dosyasindaki deck-data blogunda durur.
// Tipler: c-cover, c-map, c-skyline, c-section, c-flow, c-tr-map, c-race, c-strip, c-funnel,
//         c-gauges, c-orbit, c-plays, c-road, c-country, c-stairs, c-bubbles, c-heat, c-priorities, c-team, c-roles
import React from "react";
import { useCurrentFrame, interpolate, spring, Easing } from "remotion";
import {
  html, C, HEAD, BODY, clamp, WIDTH, HEIGHT, FPS, pad, gradText, useLook, useSpring,
  Frame, Footer, Kicker, RiseText, Fade, Logo, Beacon, registerSlideTypes,
} from "./slides.js";

// ---------- ortak yardimcilar ----------
const fmt = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const glass = { background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 24, backdropFilter: "blur(8px)" };
const muted = "rgba(255,255,255,.66)";
const RED = "#FF6B6B";
const ease = { ...clamp, easing: Easing.out(Easing.cubic) };
const tone = (v) => (v < 0 ? RED : C.green);

function useT(delay, dur = 40) {
  const frame = useCurrentFrame();
  return interpolate(frame - delay, [0, dur], [0, 1], ease);
}
function Counter({ to, from = 0, decimals = 0, prefix = "", suffix = "", delay = 0, dur = 45, style }) {
  const p = useT(delay, dur);
  const v = from + (to - from) * p;
  return html`<span style=${{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", ...style }}>${prefix}${fmt(v, decimals)}${suffix}</span>`;
}
// Sayi nesnesi: { value, decimals, prefix, suffix }
function Num({ n, delay, style, dur }) {
  return html`<${Counter} to=${n.value} decimals=${n.decimals || 0} prefix=${n.prefix || ""} suffix=${n.suffix || ""} delay=${delay} dur=${dur} style=${style} />`;
}
function Head({ s, delay = 0, size = 76, max = 1400 }) {
  return html`<div>
    <${Kicker} text=${s.kicker} delay=${delay + 2} />
    <${RiseText} text=${s.title} delay=${delay + 6} stagger=${2} gradientWords=${s.gradientWords ?? 1}
      style=${{ marginTop: 26, font: `600 ${size}px/1.04 ${HEAD}`, letterSpacing: "-0.04em", maxWidth: max }} />
  </div>`;
}
function Pop({ delay = 0, children, style, y = 40, scale = 0.96 }) {
  const p = useSpring(delay, { damping: 16, stiffness: 110, mass: 0.8 });
  return html`<div style=${{ opacity: Math.min(1, p), transform: `translateY(${(1 - p) * y}px) scale(${scale + (1 - scale) * p})`, ...style }}>${children}</div>`;
}
function Label({ children, style }) {
  return html`<div style=${{ font: `500 19px/1.2 ${BODY}`, letterSpacing: "0.16em", textTransform: "uppercase", color: muted, ...style }}>${children}</div>`;
}
function Badge({ text, color = C.green, delay = 0 }) {
  const p = useSpring(delay, { damping: 12, stiffness: 160, mass: 0.6 });
  return html`<span style=${{ display: "inline-block", padding: "6px 14px", borderRadius: 999, font: `600 20px/1.2 ${HEAD}`,
    color, background: `${color}1f`, border: `1px solid ${color}66`, transform: `scale(${p})`, whiteSpace: "nowrap" }}>${text}</span>`;
}
// Projeksiyon: boylam/enlem -> kutu icinde piksel
function projector(b, w, h) {
  const k = Math.cos(((b.lat0 + b.lat1) / 2) * Math.PI / 180);
  const sx = w / ((b.lon1 - b.lon0) * k), sy = h / (b.lat1 - b.lat0);
  const s = Math.min(sx, sy);
  const ox = (w - (b.lon1 - b.lon0) * k * s) / 2, oy = (h - (b.lat1 - b.lat0) * s) / 2;
  return (lon, lat) => [ox + (lon - b.lon0) * k * s, oy + (b.lat1 - lat) * s];
}
// Kayan bant (referans projeler)
function Ticker({ items = [], delay = 0, speed = 1.8, top, bottom }) {
  const frame = useCurrentFrame();
  const p = useT(delay, 30);
  const W = 470;
  const span = items.length * W;
  const x = -(((frame - delay) * speed) % span);
  return html`<div style=${{ position: "absolute", left: 0, right: 0, top, bottom, height: 74, overflow: "hidden", opacity: p,
      maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)" }}>
    <div style=${{ position: "absolute", left: x, top: 0, display: "flex" }}>
      ${[...items, ...items, ...items].map((it, i) => html`<div key=${i} style=${{ width: W, flexShrink: 0, display: "flex", alignItems: "center", gap: 18, paddingRight: 30 }}>
        <span style=${{ width: 10, height: 10, borderRadius: "50%", background: C.amber, boxShadow: `0 0 14px ${C.amber}`, flexShrink: 0 }} />
        <span style=${{ font: `500 24px/1.2 ${HEAD}`, color: "#fff", whiteSpace: "nowrap" }}>${it.name}</span>
        ${it.value && html`<span style=${{ font: `500 22px/1.2 ${BODY}`, color: C.green, whiteSpace: "nowrap" }}>${it.value}</span>`}
      </div>`)}
    </div>
  </div>`;
}

// ---------- 1. kapak ----------
function CCover({ s, meta }) {
  const frame = useCurrentFrame();
  const route = s.route || [];
  const line = interpolate(frame, [40, 110], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const sweep = interpolate(frame, [26, 80], [-30, 130], clamp);
  return html`<${Frame} dark=${true}>
    <${Beacon} size=${760} x="77%" y="40%" delay=${4} />
    <div style=${{ ...pad, bottom: 300 }}>
      <${Logo} width=${190} />
      <div style=${{ position: "absolute", top: 190 }}>
        <${Kicker} text=${s.kicker} delay=${8} />
        <div style=${{ position: "relative", marginTop: 36, maxWidth: 1150 }}>
          <${RiseText} text=${s.title} delay=${12} stagger=${5} gradientWords=${1} style=${{ font: `600 150px/0.95 ${HEAD}`, letterSpacing: "-0.05em" }} />
          <div style=${{ position: "absolute", inset: "-10px -40px", pointerEvents: "none", mixBlendMode: "overlay",
            background: `linear-gradient(100deg, transparent ${sweep - 12}%, rgba(255,255,255,.45) ${sweep}%, transparent ${sweep + 12}%)` }} />
        </div>
        <${Fade} delay=${30} style=${{ marginTop: 34, font: `400 36px/1.4 ${BODY}`, color: "rgba(255,255,255,.8)", maxWidth: 1050 }}>${s.subtitle}<//>
      </div>
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, bottom: 190, height: 80 }}>
      <div style=${{ position: "absolute", left: 0, right: 0, top: 18, height: 2, background: "rgba(255,255,255,.1)" }} />
      <div style=${{ position: "absolute", left: 0, top: 17, height: 4, width: `${line * 100}%`, borderRadius: 4,
        background: `linear-gradient(90deg, ${C.amber}, ${C.green}, ${C.teal})`, boxShadow: `0 0 24px ${C.green}` }} />
      ${route.map((r, i) => {
        const at = route.length > 1 ? i / (route.length - 1) : 0;
        const lit = interpolate(line, [at - 0.04, at], [0, 1], clamp);
        return html`<div key=${i} style=${{ position: "absolute", left: `${at * 100}%`, top: 0, transform: `translateX(${i === 0 ? 0 : i === route.length - 1 ? -100 : -50}%)`,
            display: "flex", flexDirection: "column", alignItems: i === 0 ? "flex-start" : i === route.length - 1 ? "flex-end" : "center" }}>
          <div style=${{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: `rgba(0,228,135,${0.15 * lit})` }}>
            <div style=${{ width: 14, height: 14, borderRadius: "50%", background: lit > 0.5 ? "#fff" : "rgba(255,255,255,.3)", boxShadow: `0 0 ${24 * lit}px ${C.green}` }} />
          </div>
          <span style=${{ marginTop: 12, font: `500 24px/1 ${HEAD}`, letterSpacing: "0.04em", color: `rgba(255,255,255,${0.35 + 0.65 * lit})`, whiteSpace: "nowrap" }}>${r}</span>
        </div>`;
      })}
    </div>
    <${Fade} delay=${44} style=${{ position: "absolute", left: 120, right: 120, bottom: 70, display: "flex", gap: 44, alignItems: "baseline", font: `400 24px/1.3 ${BODY}`, color: muted }}>
      <span style=${{ font: `600 28px/1.2 ${HEAD}`, color: "#fff" }}>${s.presenter || meta.presenter}</span>
      <span>${s.role || meta.role}</span>
      ${s.date && html`<span style=${{ color: C.green }}>${s.date}</span>`}
    <//>
  <//>`;
}

// ---------- 2. koridor haritasi: gercek ulke sinirlari + sehirler arasi isik hatlari ----------
// Ulke sinirlari world-atlas (Natural Earth 1:110m) verisinden calisma aninda yuklenir; slayt verisindeki "atlas" adresi.
let atlasCache = null;
function loadAtlas(url) {
  if (!atlasCache) {
    atlasCache = Promise.all([fetch(url).then((r) => r.json()), import("https://esm.sh/topojson-client@3.1.0")])
      .then(([topo, tj]) => tj.feature(topo, topo.objects.countries).features)
      .catch(() => { atlasCache = null; return []; });
  }
  return atlasCache;
}
function useAtlas(url) {
  const [geo, setGeo] = React.useState(null);
  React.useEffect(() => {
    let on = true;
    if (url) loadAtlas(url).then((f) => { if (on) setGeo(f); });
    return () => { on = false; };
  }, [url]);
  return geo;
}
function geoPath(geom, proj) {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
  return polys.map((poly) => poly.map((ring) => ring.map(([lo, la], i) => {
    const [x, y] = proj(lo, la);
    return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join("") + "Z").join("")).join("");
}
function CMap({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const W = 1680, H = 520;
  const proj = projector(s.bounds, W, H);
  const geo = useAtlas(s.atlas);
  const shapes = React.useMemo(() => (geo || []).map((f) => ({ id: f.id, d: geoPath(f.geometry, proj) })), [geo]);
  const colorOf = Object.fromEntries((s.countries || []).map((c) => [c.id, c.color]));
  const draw = useT(4, 60);
  const cities = (s.cities || []).map((c) => ({ ...c, xy: proj(c.lon, c.lat), lit: 0 }));
  const byName = Object.fromEntries(cities.map((c) => [c.name, c]));
  // Her hat sirayla cizilir; bir sehir, ona ilk ulasan hatla birlikte yanar
  const routes = (s.routes || []).map((r, ri) => {
    const pts = (r.cities || []).map((n) => byName[n]).filter(Boolean);
    const segs = pts.slice(1).map((c, i) => Math.hypot(c.xy[0] - pts[i].xy[0], c.xy[1] - pts[i].xy[1]));
    const len = segs.reduce((a, b) => a + b, 0) || 1;
    const cum = [0]; segs.forEach((l, i) => cum.push(cum[i] + l / len));
    const start = 24 + ri * 18, dur = 30 + len / 16;
    const p = interpolate(frame, [start, start + dur], [0, 1], clamp);
    pts.forEach((c, i) => { c.lit = Math.max(c.lit, interpolate(p, [cum[i] - 0.03, cum[i]], [0, 1], clamp)); });
    // isik paketi: hat cizilince bastan sona dolasmaya devam eder
    const pp = p < 1 ? p : ((frame - start - dur) / (dur * 1.8)) % 1;
    let k = 0; while (k < cum.length - 2 && cum[k + 1] < pp) k++;
    const lt = cum[k + 1] > cum[k] ? (pp - cum[k]) / (cum[k + 1] - cum[k]) : 0;
    const pkt = pts.length > 1 ? [pts[k].xy[0] + (pts[k + 1].xy[0] - pts[k].xy[0]) * lt, pts[k].xy[1] + (pts[k + 1].xy[1] - pts[k].xy[1]) * lt] : null;
    const d = pts.map((c, i) => `${i ? "L" : "M"}${c.xy[0].toFixed(1)} ${c.xy[1].toFixed(1)}`).join(" ");
    return { d, p, pkt, color: r.color || C.green, started: frame > start };
  });
  const regions = s.regions || [];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${64} />
      <svg width=${W} height=${H} style=${{ position: "absolute", left: 0, top: 130, overflow: "hidden" }}>
        <defs><filter id="mglow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7" /></filter></defs>
        <g>
          ${shapes.map((sh) => {
            const col = colorOf[sh.id];
            return html`<path key=${sh.id} d=${sh.d} fill=${col || "#ffffff"} fillOpacity=${(col ? 0.12 : 0.025) * draw}
              stroke=${col || "#ffffff"} strokeOpacity=${col ? 0.75 : 0.16} strokeWidth=${col ? 1.6 : 0.8} strokeLinejoin="round"
              pathLength="1" strokeDasharray="1" strokeDashoffset=${1 - draw} />`;
          })}
        </g>
        ${(s.countries || []).filter((c) => c.label).map((c, i) => {
          const [x, y] = proj(c.labelLon, c.labelLat);
          return html`<text key=${"l" + i} x=${x} y=${y} textAnchor="middle" fill=${c.color} opacity=${0.55 * useT(40 + i * 4, 30)}
            style=${{ font: `600 15px ${BODY}`, letterSpacing: "0.32em" }}>${c.label}</text>`;
        })}
        ${routes.map((r, i) => html`<g key=${"r" + i}>
          <path d=${r.d} fill="none" stroke=${r.color} strokeWidth="12" opacity=".3" filter="url(#mglow)" pathLength="1" strokeDasharray="1" strokeDashoffset=${1 - r.p} />
          <path d=${r.d} fill="none" stroke=${r.color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset=${1 - r.p} />
          ${r.started && r.pkt && html`<g><circle cx=${r.pkt[0]} cy=${r.pkt[1]} r="18" fill=${r.color} opacity=".3" /><circle cx=${r.pkt[0]} cy=${r.pkt[1]} r="6" fill="#fff" /></g>`}
        </g>`)}
        ${cities.map((c, i) => {
          const big = c.size || 1;
          const pulse = 1 + 0.3 * Math.sin(frame / 9 + i);
          const below = c.labelPos === "below";
          return html`<g key=${c.name} opacity=${c.lit}>
            <circle cx=${c.xy[0]} cy=${c.xy[1]} r=${16 * big * pulse} fill=${c.color || C.green} opacity=".18" />
            <circle cx=${c.xy[0]} cy=${c.xy[1]} r=${4 + 2.5 * big} fill="#fff" />
            <text x=${c.xy[0]} y=${c.xy[1] + (below ? 34 + 4 * big : -16 - 4 * big)} textAnchor="middle" fill="#fff"
              style=${{ font: `${big > 1 ? 600 : 500} ${big > 1 ? 22 : 18}px ${HEAD}`, paintOrder: "stroke", stroke: "rgba(4,6,12,.8)", strokeWidth: 4 }}>${c.name}</text>
          </g>`;
        })}
      </svg>
      <div style=${{ position: "absolute", left: 0, right: 0, bottom: 0, display: "grid", gridTemplateColumns: `repeat(${regions.length}, 1fr)`, gap: 22 }}>
        ${regions.map((r, i) => html`<${Pop} key=${i} delay=${60 + i * 12} style=${{ ...glass, padding: "16px 22px", display: "flex", gap: 18, alignItems: "center" }}>
          <div style=${{ font: `600 42px/1 ${HEAD}`, ...(r.color ? { color: r.color, textShadow: `0 0 24px ${r.color}66` } : gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`)) }}>${String(i + 1).padStart(2, "0")}</div>
          <div>
            <div style=${{ font: `600 26px/1.15 ${HEAD}` }}>${r.name}</div>
            <div style=${{ marginTop: 6, font: `400 18px/1.35 ${BODY}`, color: muted }}>${r.text}</div>
          </div>
        <//>`)}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 3. skyline: kanal satislari bina olarak ----------
function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function Building({ b, i, max, delay, x, w, ground, maxH }) {
  const frame = useCurrentFrame();
  const rise = spring({ frame: frame - delay, fps: FPS, config: { damping: 18, stiffness: 60, mass: 1.4 } });
  const h = (b.value / max) * maxH * rise;
  const cols = 5, cw = (w - 40) / cols, rows = Math.floor(h / 34);
  const lightT = frame - delay - 20;
  return html`<div style=${{ position: "absolute", left: x, bottom: HEIGHT - ground, width: w, height: h }}>
    <div style=${{ position: "absolute", inset: 0, borderRadius: "10px 10px 0 0", background: "linear-gradient(180deg, #16203A, #0B1222)",
      border: "1px solid rgba(255,255,255,.12)", borderBottom: "none", overflow: "hidden" }}>
      <div style=${{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: `linear-gradient(90deg, ${C.green}, ${C.teal})`, boxShadow: `0 0 30px ${C.green}` }} />
      ${Array.from({ length: rows }).map((_, r) => Array.from({ length: cols }).map((__, c) => {
        const seed = hash(i * 1000 + r * 13 + c);
        const on = lightT > seed * 70 + r * 1.5 && seed > 0.18;
        const flick = 0.75 + 0.25 * Math.sin(frame / (6 + seed * 9) + seed * 10);
        return html`<div key=${r + "-" + c} style=${{ position: "absolute", left: 20 + c * cw + 4, bottom: 16 + r * 34, width: cw - 12, height: 16, borderRadius: 2,
          background: on ? (seed > 0.8 ? C.green : C.amber) : "rgba(255,255,255,.05)", opacity: on ? flick * (0.55 + seed * 0.45) : 1,
          boxShadow: on ? `0 0 10px ${seed > 0.8 ? C.green : C.amber}` : "none" }} />`;
      }))}
    </div>
    ${b.base && html`<div style=${{ position: "absolute", left: -6, right: -6, bottom: 0, height: h * (b.base / b.value), borderTop: `2px dashed ${C.amber}`,
      opacity: interpolate(frame - delay, [30, 45], [0, 1], clamp), pointerEvents: "none" }}>
      <span style=${{ position: "absolute", right: 10, top: 6, padding: "2px 6px", borderRadius: 4, background: "rgba(4,6,12,.85)", font: `600 16px/1 ${HEAD}`, color: C.amber, letterSpacing: "0.06em" }}>${b.baseLabel || "2025"}</span>
    </div>`}
    <div style=${{ position: "absolute", left: -20, right: -20, bottom: "100%", marginBottom: 20 + Math.max(0, h * ((b.base || 0) / b.value - 1)), textAlign: "center", opacity: rise }}>
      <${Num} n=${b} delay=${delay + 6} style=${{ font: `600 54px/1 ${HEAD}`, letterSpacing: "-0.03em" }} />
      ${b.badge && html`<div style=${{ marginTop: 10 }}><${Badge} text=${b.badge} delay=${delay + 30} color=${b.badge.startsWith("−") || b.badge.startsWith("-") ? RED : C.green} /></div>`}
    </div>
    <div style=${{ position: "absolute", left: -20, right: -20, top: "100%", marginTop: 22, textAlign: "center" }}>
      <div style=${{ font: `600 26px/1.15 ${HEAD}` }}>${b.label}</div>
      <div style=${{ marginTop: 6, font: `400 19px/1.3 ${BODY}`, color: muted }}>${b.sub}</div>
    </div>
  </div>`;
}
function CSkyline({ s, meta, index, total }) {
  const items = s.buildings || [];
  const max = Math.max(...items.map((b) => b.value), 1);
  const ground = 790, w = 210, gap = 70, x0 = 740;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${66} max=${560} />
      <${Pop} delay=${30} style=${{ position: "absolute", left: 0, top: 360, width: 520 }}>
        <${Label}>${s.totalLabel}<//>
        <${Num} n=${s.total} delay=${34} dur=${70} style=${{ display: "block", marginTop: 14, font: `600 128px/1 ${HEAD}`, letterSpacing: "-0.05em", ...gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) }} />
        ${s.totalGrowth && html`<div style=${{ marginTop: 14 }}><${Badge} text=${s.totalGrowth} delay=${90} /></div>`}
        <div style=${{ marginTop: 18, font: `400 23px/1.45 ${BODY}`, color: muted }}>${s.note}</div>
      <//>
    </div>
    <div style=${{ position: "absolute", left: 700, right: 0, top: ground, height: 2, background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)" }} />
    ${items.map((b, i) => html`<${Building} key=${i} b=${b} i=${i} max=${max} delay=${20 + i * 10} x=${x0 + i * (w + gap)} w=${w} ground=${ground} maxH=${380} />`)}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 4. bolum gecisi ----------
function CSection({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame, [0, 90], [-40, 140], clamp);
  const draw = useT(0, 60);
  const stats = s.stats || [];
  return html`<${Frame} dark=${true}>
    <div style=${{ position: "absolute", right: 60, top: 40, font: `700 640px/0.9 ${HEAD}`, letterSpacing: "-0.06em", color: "transparent",
      WebkitTextStroke: "2px rgba(255,255,255,.18)", opacity: draw }}>${s.number}</div>
    <div style=${{ position: "absolute", right: 60, top: 40, font: `700 640px/0.9 ${HEAD}`, letterSpacing: "-0.06em",
      ...gradText(`linear-gradient(100deg, transparent ${sweep - 18}%, rgba(0,228,135,.9) ${sweep}%, transparent ${sweep + 18}%)`) }}>${s.number}</div>
    <div style=${{ ...pad, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      ${s.chapter ? html`
        <${Kicker} text=${s.chapterLabel || `Section ${s.number}`} delay=${4} />
        <${RiseText} text=${s.chapter} delay=${8} stagger=${4} gradientWords=${s.chapter.split(" ").length}
          style=${{ marginTop: 22, font: `700 150px/0.95 ${HEAD}`, letterSpacing: "-0.05em", maxWidth: 1400 }} />
        <div style=${{ marginTop: 26, width: 120 * useT(14, 30), height: 4, borderRadius: 2, background: C.green, boxShadow: `0 0 18px ${C.green}` }} />
        <${RiseText} text=${s.title} delay=${16} stagger=${3} gradientWords=${0}
          style=${{ marginTop: 26, font: `600 64px/1.05 ${HEAD}`, letterSpacing: "-0.03em", maxWidth: 1300 }} />` : html`
        <${Kicker} text=${s.kicker} delay=${6} />
        <${RiseText} text=${s.title} delay=${10} stagger=${4} gradientWords=${s.gradientWords ?? 1}
          style=${{ marginTop: 30, font: `600 120px/0.98 ${HEAD}`, letterSpacing: "-0.05em", maxWidth: 1300 }} />`}
      <${Fade} delay=${26} style=${{ marginTop: 28, font: `400 34px/1.4 ${BODY}`, color: "rgba(255,255,255,.78)", maxWidth: 1100 }}>${s.subtitle}<//>
      <div style=${{ marginTop: 60, display: "flex", gap: 80 }}>
        ${stats.map((st, i) => html`<${Pop} key=${i} delay=${36 + i * 8}>
          <${Num} n=${st} delay=${40 + i * 8} style=${{ font: `600 72px/1 ${HEAD}`, letterSpacing: "-0.04em", color: "#fff" }} />
          <div style=${{ marginTop: 10, font: `400 22px/1.3 ${BODY}`, color: muted }}>${st.label}</div>
        <//>`)}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 5. trade akisi: yillar, IGM, urun ayrismasi ----------
function CFlow({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const years = s.years || [];
  const max = Math.max(...years.map((y) => y.value), 1);
  const H = 430, bw = 150, gap = 60;
  // IGM cizgisi grafigin ust bandinda (ilk 110 px), cubuklar altta kalir
  const igmMin = s.igmMin || 35, igmMax = 45;
  const pts = years.map((y, i) => [i * (bw + gap) + bw / 2, 110 - ((y.igm - igmMin) / (igmMax - igmMin)) * 90]);
  const lineP = useT(50, 50);
  // satis buyume cizgisi (onceki yila gore %) cubuklarin alt bandinda; sadece growth verilen yillar
  const gMin = -5, gMax = 10;
  const gPts = years.map((y, i) => y.growth == null ? null : [i * (bw + gap) + bw / 2, H - 40 - ((Math.max(gMin, Math.min(gMax, y.growth)) - gMin) / (gMax - gMin)) * 100, y]).filter(Boolean);
  const gP = useT(80, 40);
  const tight = !!s.story;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${66} max=${1500} />
      <div style=${{ position: "absolute", left: 0, top: 260, width: 650, height: H + 80 }}>
        <${Label} style=${{ marginBottom: 20 }}>${s.yearsLabel}<//>
        <div style=${{ position: "relative", height: H, marginTop: 40 }}>
          ${years.map((y, i) => {
            const p = spring({ frame: frame - 16 - i * 8, fps: FPS, config: { damping: 16, stiffness: 70 } });
            const h = (y.value / max) * (H - 170) * p;
            return html`<div key=${i} style=${{ position: "absolute", left: i * (bw + gap), bottom: 0, width: bw, height: h, borderRadius: "16px 16px 4px 4px",
                background: i === years.length - 1 ? `linear-gradient(180deg, ${C.green}, rgba(0,228,135,.15))` : "linear-gradient(180deg, rgba(255,255,255,.3), rgba(255,255,255,.04))",
                boxShadow: i === years.length - 1 ? `0 0 50px rgba(0,228,135,.35)` : "none" }}>
              <div style=${{ position: "absolute", left: -20, right: -20, bottom: "100%", marginBottom: 12, textAlign: "center" }}>
                <${Counter} to=${y.value} decimals=${3} prefix="€" suffix="m" delay=${20 + i * 8} style=${{ font: `600 32px/1 ${HEAD}` }} />
              </div>
              <div style=${{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: 14, textAlign: "center", font: `500 22px/1.2 ${BODY}`, color: muted }}>${y.label}</div>
            </div>`;
          })}
          <svg width=${650} height=${H} style=${{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d=${pts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")} fill="none" stroke=${C.amber} strokeWidth="4" pathLength="1" strokeDasharray="1" strokeDashoffset=${1 - lineP} />
            ${pts.map((q, i) => html`<g key=${i} opacity=${interpolate(lineP, [i / Math.max(1, pts.length - 1) - 0.1, i / Math.max(1, pts.length - 1)], [0, 1], clamp)}>
              <circle cx=${q[0]} cy=${q[1]} r="10" fill=${C.amber} />
              <rect x=${q[0] - 52} y=${q[1] - 52} width="104" height="34" rx="17" fill="rgba(255,181,71,.18)" stroke=${C.amber} />
              <text x=${q[0]} y=${q[1] - 28} textAnchor="middle" fill=${C.amber} style=${{ font: `600 20px ${HEAD}` }}>IGM ${years[i].igm}%</text>
            </g>`)}
            ${gPts.length > 1 && html`<path d=${gPts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")} fill="none" stroke=${C.teal} strokeWidth="4" strokeDasharray="10 8" opacity=${gP} />`}
            ${gPts.map((q, i) => html`<g key=${"g" + i} opacity=${interpolate(gP, [i / Math.max(1, gPts.length) , (i + 1) / Math.max(1, gPts.length)], [0, 1], clamp)}>
              <rect x=${q[0] - 9} y=${q[1] - 9} width="18" height="18" rx="4" fill=${C.teal} transform=${`rotate(45 ${q[0]} ${q[1]})`} />
              <rect x=${q[0] - 74} y=${q[1] + 16} width="148" height="34" rx="17" fill="rgba(11,14,20,.85)" stroke=${C.teal} />
              <text x=${q[0]} y=${q[1] + 40} textAnchor="middle" fill=${C.teal} style=${{ font: `600 19px ${HEAD}` }}>${q[2].growthLabel || `${q[2].growth > 0 ? "+" : ""}${q[2].growth}%`}</text>
            </g>`)}
          </svg>
        </div>
        ${gPts.length > 0 && html`<${Fade} delay=${90} style=${{ position: "absolute", right: 0, top: 0, display: "flex", gap: 22, font: `500 18px/1 ${BODY}`, color: muted }}>
          <span><span style=${{ display: "inline-block", width: 22, height: 4, background: C.amber, verticalAlign: "middle", marginRight: 8 }} />IGM</span>
          <span><span style=${{ display: "inline-block", width: 22, height: 0, borderTop: `4px dashed ${C.teal}`, verticalAlign: "middle", marginRight: 8 }} />${s.growthLegend || "Sales growth"}</span>
        <//>`}
      </div>
      <div style=${{ position: "absolute", left: 760, right: 0, top: 260, ...(s.split ? {} : { bottom: 40, justifyContent: "center", gap: 36 }), display: "flex", flexDirection: "column", ...(s.split ? { gap: tight ? 16 : 24 } : {}) }}>
        ${(s.split || []).map((sp, i) => {
          const p = useT(40 + i * 12, 50);
          const mx = Math.max(sp.from, sp.to);
          const neg = sp.to < sp.from;
          return html`<${Pop} key=${i} delay=${36 + i * 12} style=${{ ...glass, padding: tight ? "18px 28px" : "26px 32px" }}>
            <div style=${{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style=${{ font: `600 30px/1.2 ${HEAD}` }}>${sp.label}</span>
              <${Badge} text=${sp.growth} color=${neg ? RED : C.green} delay=${60 + i * 12} />
            </div>
            ${["2026", "2027"].map((yr, k) => {
              const v = k === 0 ? sp.from : sp.from + (sp.to - sp.from) * p;
              return html`<div key=${yr} style=${{ display: "flex", alignItems: "center", gap: 18, marginTop: tight ? 10 : 16 }}>
                <span style=${{ width: 70, font: `500 20px/1 ${BODY}`, color: muted }}>${yr}</span>
                <div style=${{ flex: 1, height: 22, borderRadius: 11, background: "rgba(255,255,255,.06)", overflow: "hidden" }}>
                  <div style=${{ height: "100%", width: `${(v / mx) * 100 * (k === 0 ? useT(30 + i * 12, 30) : 1)}%`, borderRadius: 11,
                    background: k === 0 ? "rgba(255,255,255,.35)" : neg ? `linear-gradient(90deg, ${RED}, #ff9b9b)` : `linear-gradient(90deg, ${C.green}, ${C.teal})` }} />
                </div>
                <span style=${{ width: 130, textAlign: "right", font: `600 24px/1 ${HEAD}`, fontVariantNumeric: "tabular-nums" }}>€${fmt(v, 2)}m</span>
              </div>`;
            })}
          <//>`;
        })}
        <div style=${{ display: "grid", gridTemplateColumns: `repeat(${(s.facts || []).length}, 1fr)`, gap: 24 }}>
          ${(s.facts || []).map((f, i) => html`<${Pop} key=${i} delay=${70 + i * 8} style=${{ ...glass, padding: tight ? "16px 20px" : "22px 26px" }}>
            <div style=${{ font: `600 ${tight ? 34 : 40}px/1 ${HEAD}`, color: f.color === "red" ? RED : C.green }}>${f.value}</div>
            <div style=${{ marginTop: 8, font: `400 ${tight ? 17 : 19}px/1.35 ${BODY}`, color: muted }}>${f.label}</div>
          <//>`)}
        </div>
        ${s.story && html`<${Fade} delay=${100} style=${{ padding: "16px 24px", borderRadius: 14, border: `1px solid ${C.green}55`, background: "rgba(0,228,135,.07)", font: `400 20px/1.4 ${BODY}` }}>
          <span style=${{ color: C.green, fontWeight: 600 }}>${s.storyLabel || "How"} · </span>${s.story}<//>`}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// Turkiye kiyi ve sinir cizgisi (yaklasik, [boylam, enlem]); s.places olan haritalarda kullanilir
const TR_SHAPES = [[[29.11,41.23],[28.9,41.29],[28.68,41.35],[28.4,41.45],[28.1,41.63],[28,41.75],[28.05,41.86],[28.02,41.98],[27.8,41.96],[27.55,41.93],[27.3,42.09],[27.05,42.08],[26.95,42],[26.62,41.96],[26.55,41.91],[26.35,41.71],[26.5,41.65],[26.63,41.45],[26.6,41.33],[26.33,41.23],[26.33,41],[26.2,40.88],[26.04,40.73],[26.12,40.6],[26.4,40.63],[26.75,40.64],[26.83,40.6],[26.6,40.47],[26.3,40.35],[26.22,40.2],[26.18,40.05],[26.27,40.1],[26.36,40.2],[26.5,40.3],[26.67,40.41],[26.9,40.5],[27.11,40.61],[27.3,40.72],[27.5,40.82],[27.51,40.96],[27.75,41],[27.96,40.97],[28.25,41.07],[28.45,41.02],[28.57,40.98],[28.82,40.95],[28.97,41.01],[29.03,41.09]],[[29.15,41.22],[29.4,41.2],[29.61,41.18],[29.95,41.15],[30.22,41.19],[30.45,41.12],[30.69,41.1],[31.12,41.09],[31.3,41.18],[31.41,41.29],[31.79,41.46],[32.1,41.6],[32.38,41.75],[32.7,41.83],[33,41.9],[33.35,42],[33.76,41.98],[34.2,41.95],[34.59,41.95],[34.95,42.1],[35.16,42.03],[35.1,41.92],[35.2,41.8],[35.35,41.72],[35.6,41.64],[35.8,41.7],[36,41.73],[36.1,41.55],[36.28,41.4],[36.36,41.28],[36.5,41.34],[36.65,41.38],[36.85,41.35],[37,41.27],[37.29,41.13],[37.5,41.03],[37.69,41.13],[37.88,40.99],[38.1,40.96],[38.39,40.92],[38.6,40.97],[38.81,41.01],[39,41.04],[39.25,41.06],[39.45,41.1],[39.55,41.04],[39.73,41.01],[40,40.97],[40.27,40.95],[40.52,41.03],[40.88,41.18],[41.15,41.3],[41.42,41.4],[41.55,41.52],[41.8,41.43],[42,41.5],[42.3,41.46],[42.5,41.44],[42.6,41.58],[42.85,41.47],[43,41.37],[43.2,41.3],[43.47,41.13],[43.46,40.98],[43.67,40.82],[43.75,40.74],[43.67,40.54],[43.58,40.32],[43.67,40.13],[44,40.02],[44.3,40.03],[44.5,39.97],[44.62,39.8],[44.78,39.71],[44.55,39.71],[44.42,39.45],[44.3,39.38],[44.03,39.38],[44.1,39.15],[44.25,38.85],[44.3,38.6],[44.3,38.4],[44.48,38.35],[44.4,38.1],[44.27,37.9],[44.4,37.85],[44.6,37.72],[44.6,37.4],[44.8,37.17],[44.55,37.14],[44.35,37.04],[44.2,37.1],[44.2,37.25],[44,37.32],[43.8,37.22],[43.6,37.23],[43.3,37.31],[43,37.35],[42.78,37.38],[42.55,37.15],[42.36,37.11],[42.2,37.28],[41.95,37.15],[41.6,37.08],[41.22,37.07],[40.7,37.1],[40.4,36.98],[40.05,36.84],[39.5,36.72],[38.95,36.7],[38.65,36.78],[38.36,36.89],[38.02,36.83],[37.6,36.74],[37.4,36.63],[37.1,36.65],[36.95,36.78],[36.66,36.83],[36.55,36.5],[36.67,36.28],[36.4,36.2],[36.37,36],[36.2,35.95],[36.15,35.83],[35.92,35.93],[35.97,36.07],[35.82,36.2],[35.78,36.32],[35.9,36.43],[36.17,36.59],[36.2,36.75],[36.1,36.88],[35.95,36.85],[35.79,36.75],[35.6,36.63],[35.55,36.57],[35.38,36.55],[35.15,36.6],[34.9,36.72],[34.63,36.79],[34.31,36.6],[34.1,36.4],[34.05,36.28],[33.95,36.28],[33.88,36.31],[33.7,36.13],[33.5,36.14],[33.32,36.14],[33.1,36.07],[32.83,36.02],[32.6,36.07],[32.5,36.1],[32.3,36.25],[32,36.53],[31.7,36.65],[31.39,36.76],[31,36.85],[30.7,36.88],[30.58,36.8],[30.57,36.6],[30.48,36.4],[30.41,36.22],[30.28,36.28],[30.15,36.29],[29.95,36.2],[29.64,36.19],[29.4,36.2],[29.25,36.28],[29.15,36.4],[29.11,36.55],[29.1,36.63],[28.93,36.74],[28.8,36.66],[28.6,36.77],[28.45,36.8],[28.27,36.83],[28.18,36.7],[28.05,36.6],[27.98,36.6],[28.05,36.7],[28.15,36.78],[27.95,36.77],[27.69,36.71],[27.37,36.67],[27.5,36.78],[27.8,36.79],[28.05,36.82],[28.2,36.97],[28.33,37.04],[27.97,37.02],[27.65,36.98],[27.42,37.03],[27.24,36.99],[27.28,37.13],[27.5,37.16],[27.6,37.25],[27.4,37.32],[27.23,37.36],[27.2,37.5],[27,37.66],[27.2,37.72],[27.25,37.86],[27.26,37.98],[27.05,38.03],[26.85,38.08],[26.78,38.2],[26.6,38.1],[26.45,38.2],[26.29,38.28],[26.32,38.4],[26.45,38.38],[26.38,38.55],[26.5,38.67],[26.65,38.5],[26.68,38.38],[26.85,38.36],[27.14,38.42],[26.95,38.48],[26.78,38.55],[26.75,38.67],[26.88,38.75],[26.96,38.83],[26.85,38.93],[26.9,39.07],[26.75,39.22],[26.67,39.31],[26.85,39.45],[26.94,39.56],[26.6,39.54],[26.3,39.47],[26.07,39.48],[26.12,39.65],[26.15,39.8],[26.2,40],[26.4,40.12],[26.5,40.22],[26.69,40.35],[26.95,40.39],[27.3,40.4],[27.5,40.31],[27.75,40.31],[27.79,40.39],[27.7,40.48],[27.9,40.52],[28.03,40.46],[27.97,40.35],[28.2,40.39],[28.4,40.39],[28.65,40.36],[28.88,40.38],[29.15,40.43],[29,40.48],[28.78,40.54],[29,40.64],[29.27,40.66],[29.5,40.71],[29.83,40.72],[29.93,40.76],[29.65,40.77],[29.4,40.77],[29.27,40.82],[29.02,40.97],[29.08,41.1]]];
const CYPRUS_SHAPE = [[32.28,35.1],[32.55,35.17],[32.7,35.18],[32.9,35.2],[32.92,35.4],[33.32,35.34],[33.65,35.36],[33.95,35.42],[34.25,35.55],[34.59,35.69],[34.4,35.55],[34,35.35],[33.92,35.22],[33.97,35.08],[34.08,34.97],[33.85,34.96],[33.64,34.9],[33.4,34.77],[33.04,34.68],[32.97,34.57],[32.75,34.65],[32.41,34.76],[32.32,34.95]];
const VAN_SHAPE = [[42.4,38.45],[42.5,38.65],[42.9,38.75],[43.2,38.95],[43.55,38.98],[43.4,38.8],[43.35,38.55],[43.3,38.35],[43,38.35],[42.7,38.35]];

// ---------- 6b. Turkiye haritasi, sehir rozetli: s.places [{name, lon, lat, n:[katman basina sayi], below}] ----------
function CTrPlaces({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const layers = s.layers || [];
  const X = 600, Y = 226, W = 1250, H = 700;
  const proj = projector(s.bounds, W, H);
  const d = (pts) => pts.map(([lo, la], i) => { const q = proj(lo, la); return `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join(" ") + "Z";
  const land = TR_SHAPES.map(d).join(" ");
  const draw = useT(2, 60), fill = useT(26, 30);
  const CW = 38, CH = 34, GAP = 5;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${560} />
      <div style=${{ position: "absolute", left: 0, top: 330, width: 450, display: "flex", flexDirection: "column", gap: 20 }}>
        ${layers.map((L, i) => html`<${Pop} key=${i} delay=${40 + i * 20} style=${{ ...glass, padding: "20px 26px", display: "flex", alignItems: "center", gap: 22 }}>
          <div style=${{ width: 66, height: 60, borderRadius: 14, flexShrink: 0, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
            background: L.dashed ? "rgba(6,14,24,.9)" : L.color, border: L.dashed ? `3px dashed ${L.color}` : "none" }}>
            <${Counter} to=${L.count} delay=${44 + i * 20} dur=${24} style=${{ font: `600 36px/1 ${HEAD}`, color: L.dashed ? L.color : C.night }} />
          </div>
          <div>
            <div style=${{ font: `600 27px/1.15 ${HEAD}`, color: L.color }}>${L.label}</div>
            <div style=${{ marginTop: 6, font: `400 18px/1.35 ${BODY}`, color: muted }}>${L.text}</div>
          </div>
        <//>`)}
      </div>
    </div>
    <svg width=${W} height=${H} style=${{ position: "absolute", left: X, top: Y, overflow: "visible" }}>
      <defs>
        <filter id="trGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12" /></filter>
        <linearGradient id="trFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#12485a" /><stop offset="1" stopColor="#0d2740" /></linearGradient>
        <linearGradient id="trEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor=${C.green} /><stop offset="1" stopColor=${C.teal} /></linearGradient>
        <pattern id="trDots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.5" cy="6.5" r="1.5" fill="#fff" opacity=".2" /></pattern>
      </defs>
      <path d=${land} fill="none" stroke=${C.teal} strokeWidth="10" opacity=${0.28 * fill} filter="url(#trGlow)" />
      ${[land, d(CYPRUS_SHAPE)].map((p, i) => html`<g key=${i} opacity=${i ? 0.75 : 1}>
        <path d=${p} fill="url(#trFill)" opacity=${fill} />
        <path d=${p} fill="url(#trDots)" opacity=${fill} />
        <path d=${p} fill="none" stroke=${i ? "rgba(255,255,255,.4)" : "url(#trEdge)"} strokeWidth="2" strokeLinejoin="round" opacity=${draw} />
      </g>`)}
      <path d=${d(VAN_SHAPE)} fill="#071321" stroke="rgba(255,255,255,.25)" strokeWidth="1" opacity=${fill} />
      ${(s.places || []).map((p, pi) => {
        const [x, y] = proj(p.lon, p.lat);
        const chips = (p.n || []).map((n, li) => ({ n, L: layers[li] })).filter((c) => c.n > 0);
        const w = chips.length * CW + (chips.length - 1) * GAP;
        const start = 46 + pi * 3;
        const q = interpolate(frame, [start, start + 16], [0, 1], ease);
        const x0 = x - w / 2, y0 = y - CH / 2;
        return html`<g key=${pi} opacity=${q} transform=${`translate(0 ${(1 - q) * 14})`}>
          ${chips.map((c, ci) => html`<g key=${ci} transform=${`translate(${x0 + ci * (CW + GAP)} ${y0})`}>
            <rect width=${CW} height=${CH} rx="10" fill=${c.L.dashed ? "#071321" : c.L.color} stroke=${c.L.dashed ? c.L.color : "#071321"} strokeWidth=${c.L.dashed ? 2.5 : 2} strokeDasharray=${c.L.dashed ? "5 4" : "none"} />
            <text x=${CW / 2} y=${CH / 2 + 7} textAnchor="middle" fill=${c.L.dashed ? c.L.color : C.night} style=${{ font: `700 20px ${HEAD}` }}>${c.n}</text>
          </g>`)}
          <text x=${x} y=${p.below ? y0 + CH + 20 : y0 - 8} textAnchor="middle" fill="#fff" stroke="#071321" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round" style=${{ font: `600 18px ${BODY}` }}>${p.name}</text>
        </g>`;
      })}
    </svg>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 6. Turkiye takimyildiz haritasi ----------
function CTrMap({ s, meta, index, total }) {
  if (s.places) return html`<${CTrPlaces} s=${s} meta=${meta} index=${index} total=${total} />`;
  const frame = useCurrentFrame();
  const W = 1120, H = 640;
  const proj = projector(s.bounds, W, H);
  const outline = (s.outline || []).map(([lo, la]) => proj(lo, la));
  const outP = useT(4, 70);
  const hub = proj(s.hub.lon, s.hub.lat);
  const layers = s.layers || [];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${560} />
      <div style=${{ position: "absolute", left: 0, top: 330, width: 500, display: "flex", flexDirection: "column", gap: 22 }}>
        ${layers.map((L, i) => html`<${Pop} key=${i} delay=${40 + i * 30} style=${{ ...glass, padding: "22px 28px", display: "flex", alignItems: "center", gap: 24 }}>
          <div style=${{ width: 20, height: 20, borderRadius: "50%", background: L.dashed ? "transparent" : L.color, border: L.dashed ? `3px dashed ${L.color}` : "none", boxShadow: `0 0 18px ${L.color}`, flexShrink: 0 }} />
          <div>
            <div style=${{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <${Counter} to=${L.count} delay=${44 + i * 30} dur=${30} style=${{ font: `600 52px/1 ${HEAD}`, color: L.color }} />
              <span style=${{ font: `600 26px/1.2 ${HEAD}` }}>${L.label}</span>
            </div>
            <div style=${{ marginTop: 6, font: `400 19px/1.35 ${BODY}`, color: muted }}>${L.text}</div>
          </div>
        <//>`)}
      </div>
    </div>
    <svg width=${W} height=${H} style=${{ position: "absolute", left: 700, top: 230, overflow: "visible" }}>
      <defs><filter id="tglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter></defs>
      <path d=${outline.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ") + "Z"} fill="rgba(255,255,255,.025)" stroke="rgba(255,255,255,.35)" strokeWidth="1.5"
        strokeDasharray="3 7" pathLength="1" strokeDashoffset="0" opacity=${outP} />
      ${layers.map((L, li) => (L.cities || []).map((c, ci) => {
        const [x, y] = proj(c.lon, c.lat);
        const start = 40 + li * 30 + ci * 3;
        const q = interpolate(frame, [start, start + 18], [0, 1], ease);
        const r = 7 + Math.sqrt(c.n || 1) * 6;
        const pulse = 1 + 0.35 * Math.sin(frame / 8 + ci + li);
        const off = li === 0 ? 0 : li === 1 ? 10 : -10;
        return html`<g key=${li + "-" + ci} opacity=${q}>
          <line x1=${hub[0]} y1=${hub[1]} x2=${hub[0] + (x - hub[0]) * q} y2=${hub[1] + (y - hub[1]) * q} stroke=${L.color} strokeWidth="1.2" opacity=".35" />
          <circle cx=${x + off} cy=${y} r=${r * 2 * pulse} fill=${L.color} opacity=".14" filter="url(#tglow)" />
          ${L.dashed
            ? html`<circle cx=${x + off} cy=${y} r=${r} fill="none" stroke=${L.color} strokeWidth="3" strokeDasharray="5 5" transform=${`rotate(${frame * 2} ${x + off} ${y})`} />`
            : html`<circle cx=${x + off} cy=${y} r=${r * q} fill=${L.color} />`}
          ${c.n > 1 && html`<text x=${x + off} y=${y + 7} textAnchor="middle" fill=${C.night} style=${{ font: `700 19px ${HEAD}` }}>${c.n}</text>`}
          ${c.label && html`<text x=${x + off} y=${y - r - 12} textAnchor="middle" fill="#fff" style=${{ font: `500 19px ${BODY}` }}>${c.label}</text>`}
        </g>`;
      }))}
      <circle cx=${hub[0]} cy=${hub[1]} r=${16 + 4 * Math.sin(frame / 7)} fill="none" stroke="#fff" strokeWidth="2" />
    </svg>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 7. bayi yarisi ----------
// ---------- 7b. iki yaris yan yana: s.pair [{name, color, total, sub, items, facts}] ----------
function CRacePair({ s, meta, index, total }) {
  const g = 64, w = (1680 - g) / 2, LW = 160, BW = 430, rowH = 54;
  const frame = useCurrentFrame();
  const t = interpolate(frame, [30, 110], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${54} max=${1640} /></div>
    ${s.pair.map((h, hi) => {
      const vals = h.items.map((it) => ({ ...it, v: it.from + (it.to - it.from) * t }));
      const order = [...vals].sort((a, b) => b.v - a.v);
      const max = Math.max(...h.items.map((i) => Math.max(i.from, i.to)), 1);
      return html`<div key=${hi} style=${{ position: "absolute", left: 120 + hi * (w + g), top: 236, width: w }}>
        <${Pop} delay=${10 + hi * 8} style=${{ ...glass, borderRadius: 18, borderLeft: `4px solid ${h.color}`, padding: "18px 26px", display: "flex", alignItems: "center", gap: 26 }}>
          <${Num} n=${h.total} delay=${16 + hi * 8} style=${{ font: `600 66px/1 ${HEAD}`, letterSpacing: "-0.03em", color: h.color, whiteSpace: "nowrap" }} />
          <div>
            <div style=${{ font: `600 30px/1.1 ${HEAD}` }}>${h.name}</div>
            <div style=${{ marginTop: 6, font: `400 19px/1.3 ${BODY}`, color: muted }}>${h.sub}</div>
          </div>
        <//>
        <div style=${{ position: "relative", marginTop: 24, height: rowH * h.items.length }}>
          ${vals.map((it, i) => html`<div key=${it.label} style=${{ position: "absolute", left: 0, right: 0, top: order.indexOf(it) * rowH, height: rowH - 14, display: "flex", alignItems: "center", gap: 16, opacity: useT(14 + hi * 6 + i * 3, 18) }}>
            <span style=${{ width: LW, textAlign: "right", font: `500 22px/1 ${HEAD}`, whiteSpace: "nowrap" }}>${it.label}</span>
            <div style=${{ position: "relative", flex: 1, height: "100%" }}>
              <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: (it.v / max) * BW, borderRadius: 8, background: it.hl ? `linear-gradient(90deg, ${h.color}40, ${h.color})` : "linear-gradient(90deg, rgba(255,255,255,.08), rgba(255,255,255,.32))" }} />
              <span style=${{ position: "absolute", left: (it.v / max) * BW + 12, top: "50%", transform: "translateY(-50%)", font: `600 21px/1 ${HEAD}`, whiteSpace: "nowrap" }}>€${fmt(it.v, 0)}k
                ${t > 0.98 && html`<span style=${{ marginLeft: 8, font: `500 19px/1 ${BODY}`, color: /^[−-]/.test(it.growth) ? RED : C.green }}>${it.growth}</span>`}</span>
            </div>
          </div>`)}
        </div>
        <${Fade} delay=${90} style=${{ marginTop: 8, font: `400 18px/1.4 ${BODY}`, color: muted }}>${h.facts}<//>
      </div>`;
    })}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function CRace({ s, meta, index, total }) {
  if (s.pair) return html`<${CRacePair} s=${s} meta=${meta} index=${index} total=${total} />`;
  const frame = useCurrentFrame();
  const items = s.items || [];
  const t = interpolate(frame, [30, 120], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const vals = items.map((it) => ({ ...it, v: it.from + (it.to - it.from) * t }));
  const order = [...vals].sort((a, b) => b.v - a.v);
  const max = Math.max(...items.map((i) => Math.max(i.from, i.to)), 1);
  const rowH = 62, W = 700;
  const year = t < 0.5 ? s.fromLabel : s.toLabel;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${1450} />
      <div style=${{ position: "absolute", left: 0, top: 250, width: 1100, height: rowH * items.length }}>
        <div style=${{ position: "absolute", right: 0, top: -64, font: `600 54px/1 ${HEAD}`, color: "rgba(255,255,255,.2)" }}>${year}</div>
        ${vals.map((it, i) => {
          const rank = order.indexOf(it);
          const appear = useT(10 + i * 3, 20);
          // kaynak tablodaki buyume orani varsa onu goster (yuvarlanmis €k degerlerden hesaplamak sapabilir)
          const growth = it.growth || (it.from ? `+${Math.round((it.to / it.from - 1) * 100)}%` : null);
          return html`<div key=${it.label} style=${{ position: "absolute", left: 0, right: 0, top: rank * rowH, height: rowH - 14, display: "flex", alignItems: "center", gap: 20, opacity: appear }}>
            <span style=${{ width: 210, textAlign: "right", font: `500 24px/1 ${HEAD}`, whiteSpace: "nowrap" }}>${it.label}</span>
            <div style=${{ position: "relative", width: W, height: "100%" }}>
              <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: (it.v / max) * W, borderRadius: 8,
                background: it.hl ? `linear-gradient(90deg, rgba(0,228,135,.25), ${C.green})` : "linear-gradient(90deg, rgba(255,255,255,.08), rgba(255,255,255,.32))",
                boxShadow: it.hl ? `0 0 30px rgba(0,228,135,.35)` : "none" }} />
              <span style=${{ position: "absolute", left: (it.v / max) * W + 16, top: "50%", transform: "translateY(-50%)", font: `600 24px/1 ${HEAD}`, whiteSpace: "nowrap" }}>
                ${s.unit ? `${s.unit.prefix || ""}${fmt(it.v, s.unit.decimals || 0)}${s.unit.suffix || ""}` : `€${fmt(it.v, 0)}k`} ${t > 0.98 && growth != null && html`<span style=${{ marginLeft: 10, color: /^[−-]/.test(growth) ? RED : C.green, font: `500 20px/1 ${BODY}` }}>${growth}</span>`}
              </span>
            </div>
          </div>`;
        })}
      </div>
      <div style=${{ position: "absolute", right: 0, top: 250, width: 460, display: "flex", flexDirection: "column", gap: 22 }}>
        ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${50 + i * 10} style=${{ ...glass, padding: "24px 30px" }}>
          <${Num} n=${k} delay=${54 + i * 10} style=${{ font: `600 60px/1 ${HEAD}`, letterSpacing: "-0.03em", ...gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) }} />
          <div style=${{ marginTop: 10, font: `400 21px/1.4 ${BODY}`, color: muted }}>${k.label}</div>
        <//>`)}
      </div>
      ${s.note && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 0, width: 1100, bottom: 0, padding: "16px 24px", borderRadius: 14, border: `1px solid ${C.amber}55`,
        background: "rgba(255,181,71,.07)", font: `400 21px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 8. fiyat farki serit grafigi ----------
function CStrip({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const rows = s.rows || [];
  const all = rows.flatMap((r) => r.values);
  // ok = kabul edilebilir fiyat farki (orn. %10), severe = cok pahali esigi (orn. %50)
  const ok = s.threshold ?? 10, severe = s.severe ?? 50;
  const over = all.filter((v) => v > ok).length;
  const far = all.filter((v) => v > severe).length;
  // karekok olcek: %10 bandi okunur kalir, %437 gibi uc degerler de sigar
  const X0 = 330, W = 980, MAX = s.max || 450;
  const sx = (v) => X0 + Math.sqrt(Math.min(v, MAX) / MAX) * W;
  const rowH = 78, top = 350, bottom = top + rowH * rows.length;
  const axis = useT(10, 40);
  const zones = [
    { from: 0, to: ok, color: C.green, label: s.okLabel || "Acceptable" },
    { from: ok, to: severe, color: C.amber, label: `Too expensive` },
    { from: severe, to: MAX, color: RED, label: `Far too expensive >${severe}%` },
  ];
  const colOf = (v) => (v <= ok ? C.green : v <= severe ? C.amber : RED);
  let k = 0;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1500} />
      ${s.sub && html`<${Fade} delay=${10} style=${{ marginTop: 14, font: `400 22px/1.4 ${BODY}`, color: muted }}>${s.sub}<//>`}
    </div>
    <svg width=${WIDTH} height=${HEIGHT} style=${{ position: "absolute", left: 120, top: 0 }}>
      ${zones.map((z, i) => html`<g key=${"z" + i} opacity=${axis}>
        <rect x=${sx(z.from)} y=${top - 34} width=${sx(z.to) - sx(z.from)} height=${bottom - top + 34} fill=${z.color} opacity=".07" />
        <text x=${(sx(z.from) + sx(z.to)) / 2} y=${top - 12} textAnchor="middle" fill=${z.color} style=${{ font: `600 17px ${HEAD}`, letterSpacing: ".04em" }}>${z.label.toUpperCase()}</text>
      </g>`)}
      ${[0, 25, 100, 200, 300, 450].map((g) => html`<g key=${g} opacity=${axis}>
        <line x1=${sx(g)} y1=${top} x2=${sx(g)} y2=${bottom} stroke="rgba(255,255,255,.1)" strokeDasharray=${g === 0 ? "0" : "3 6"} />
        <text x=${sx(g)} y=${bottom + 30} textAnchor="middle" fill=${muted} style=${{ font: `400 17px ${BODY}` }}>${g ? "+" : ""}${g}%</text>
      </g>`)}
      ${[ok, severe].map((g, i) => html`<g key=${"t" + g} opacity=${useT(30 + i * 10, 20)}>
        <line x1=${sx(g)} y1=${top - 34} x2=${sx(g)} y2=${bottom + 8} stroke=${i ? RED : C.green} strokeWidth=${i ? 2 : 4} strokeDasharray=${i ? "6 6" : "0"} />
        <text x=${sx(g)} y=${bottom + 30} textAnchor="middle" fill=${i ? RED : C.green} style=${{ font: `600 18px ${HEAD}` }}>+${g}%</text>
      </g>`)}
      ${rows.map((r, ri) => {
        const y = top + ri * rowH + rowH / 2;
        const lab = useT(14 + ri * 4, 20);
        return html`<g key=${ri}>
          <text x=${X0 - 26} y=${y + (r.rivals ? -2 : 8)} textAnchor="end" fill="#fff" opacity=${lab} style=${{ font: `500 24px ${HEAD}` }}>${r.family}</text>
          ${r.rivals && html`<text x=${X0 - 26} y=${y + 22} textAnchor="end" fill=${muted} opacity=${lab} style=${{ font: `400 15px ${BODY}` }}>vs ${r.rivals}</text>`}
          <line x1=${X0} y1=${y} x2=${X0 + W} y2=${y} stroke="rgba(255,255,255,.06)" />
          ${r.values.map((v, vi) => {
            const d = 20 + (k++) * 3;
            const p = spring({ frame: frame - d, fps: FPS, config: { damping: 12, stiffness: 120, mass: 0.6 } });
            const col = colOf(v);
            const x = X0 + (sx(v) - X0) * Math.min(1, p);
            return html`<g key=${vi}>
              <circle cx=${x} cy=${y} r=${20 * Math.min(1, p)} fill=${col} opacity=".18" />
              <circle cx=${x} cy=${y} r=${8 * Math.min(1, p)} fill=${col} />
              ${(v >= 200 || vi === r.values.indexOf(Math.min(...r.values))) && html`<text x=${x} y=${y - 18} textAnchor="middle" fill=${col} opacity=${p} style=${{ font: `600 16px ${HEAD}` }}>+${v}%</text>`}
            </g>`;
          })}
        </g>`;
      })}
    </svg>
    <div style=${{ position: "absolute", right: 120, top: 316, width: 300, display: "flex", flexDirection: "column", gap: 18 }}>
      <${Pop} delay=${100} style=${{ ...glass, padding: "22px 26px" }}>
        <${Counter} to=${over} delay=${104} dur=${25} suffix=${" / " + all.length} style=${{ font: `600 52px/1 ${HEAD}`, color: over ? RED : C.green }} />
        <div style=${{ marginTop: 8, font: `400 19px/1.4 ${BODY}`, color: muted }}>${s.overLabel}</div>
      <//>
      <${Pop} delay=${106} style=${{ ...glass, padding: "22px 26px" }}>
        <${Counter} to=${far} delay=${110} dur=${25} suffix=${" / " + all.length} style=${{ font: `600 52px/1 ${HEAD}`, color: RED }} />
        <div style=${{ marginTop: 8, font: `400 19px/1.4 ${BODY}`, color: muted }}>${s.farLabel || `SKUs more than ${severe}% above`}</div>
      <//>
      ${(s.notes || []).map((n, i) => html`<${Pop} key=${i} delay=${112 + i * 8} style=${{ ...glass, padding: "20px 26px", font: `400 20px/1.45 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${n}<//>`)}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 9. IB huni + ceyrek hedefleri ----------
function CFunnel({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const st = s.stages || [];
  const q = s.quarters || [];
  const qmax = Math.max(...q.map((x) => x.cum), 1);
  // s.facts varsa huni kisalir, altina kisa bilgi satirlari gelir
  const FW = 560, FH = s.facts ? 420 : 560;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${1500} />
    </div>
    ${s.facts && html`<div style=${{ position: "absolute", left: 120, top: 300 + FH + 26, width: FW, display: "flex", flexDirection: "column", gap: 10 }}>
      ${s.facts.map((f, i) => html`<${Pop} key=${i} delay=${70 + i * 8} style=${{ ...glass, borderRadius: 14, padding: "10px 18px", display: "flex", gap: 14, alignItems: "baseline" }}>
        <span style=${{ font: `600 24px/1 ${HEAD}`, color: C.green, whiteSpace: "nowrap" }}>${f.value}</span>
        <span style=${{ font: `400 17px/1.3 ${BODY}`, color: muted }}>${f.label}</span>
      <//>`)}
    </div>`}
    <svg width=${FW} height=${FH} style=${{ position: "absolute", left: 120, top: 300, overflow: "visible" }}>
      <defs>
        <linearGradient id="fun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,255,255,.14)" /><stop offset="1" stopColor="rgba(0,228,135,.55)" /></linearGradient>
      </defs>
      ${st.map((g, i) => {
        const p = useT(14 + i * 14, 30);
        const y0 = (i / st.length) * FH, y1 = ((i + 1) / st.length) * FH - 14;
        const w0 = FW * (1 - i * 0.28), w1 = FW * (1 - (i + 1) * 0.28 + 0.06);
        const cx = FW / 2;
        return html`<g key=${i} opacity=${p} transform=${`translate(0 ${(1 - p) * 30})`}>
          <path d=${`M${cx - w0 / 2} ${y0} L${cx + w0 / 2} ${y0} L${cx + w1 / 2} ${y1} L${cx - w1 / 2} ${y1} Z`} fill="url(#fun)" stroke="rgba(255,255,255,.2)" />
          <text x=${cx} y=${y0 + (y1 - y0) / 2 - 2} textAnchor="middle" fill="#fff" style=${{ font: `600 46px ${HEAD}` }}>${g.display}</text>
          <text x=${cx} y=${y0 + (y1 - y0) / 2 + 34} textAnchor="middle" fill="rgba(255,255,255,.75)" style=${{ font: `400 20px ${BODY}` }}>${g.label}</text>
        </g>`;
      })}
      ${Array.from({ length: 26 }).map((_, i) => {
        const ph = ((frame * 0.9 + i * 23) % FH) / FH;
        const spread = FW * (1 - ph * 0.8) * 0.4;
        const x = FW / 2 + Math.sin(i * 7.3) * spread;
        return html`<circle key=${i} cx=${x} cy=${ph * FH} r=${2 + (i % 3)} fill=${ph > 0.7 ? C.green : "#fff"} opacity=${0.5 * (frame > 50 ? 1 : 0)} />`;
      })}
    </svg>
    ${s.ranked && html`<div style=${{ position: "absolute", left: 790, right: 120, top: 296 }}>
      <${Label}>${s.ranked.label}<//>
      <${Fade} delay=${24} style=${{ marginTop: 14, font: `500 28px/1.3 ${HEAD}`, letterSpacing: "-0.01em" }}>${s.ranked.lead}<//>
      <div style=${{ marginTop: 22, display: "flex", flexDirection: "column", gap: 12 }}>
        ${s.ranked.items.map((x, i) => html`<${Pop} key=${i} delay=${40 + i * 8} y=${16} style=${{ ...glass, borderRadius: 14, padding: "14px 22px", display: "flex", alignItems: "center", gap: 22, borderLeft: `4px solid ${i ? C.teal : C.green}` }}>
          <span style=${{ font: `600 40px/1 ${HEAD}`, color: i ? C.teal : C.green, width: 34, textAlign: "center", flexShrink: 0 }}>${i + 1}</span>
          <div><div style=${{ font: `600 25px/1.15 ${HEAD}` }}>${x.title}</div><div style=${{ marginTop: 5, font: `400 18px/1.3 ${BODY}`, color: muted }}>${x.text}</div></div>
        <//>`)}
      </div>
    </div>`}
    ${!s.ranked && html`<div style=${{ position: "absolute", left: 790, right: 120, top: 290 }}>
      <${Label}>${s.quartersLabel}<//>
      <div style=${{ position: "relative", height: 300, marginTop: 24, display: "flex", alignItems: "flex-end", gap: 34 }}>
        ${q.map((x, i) => {
          const p = spring({ frame: frame - 30 - i * 7, fps: FPS, config: { damping: 15, stiffness: 80 } });
          return html`<div key=${i} style=${{ flex: 1, position: "relative", height: "100%", display: "flex", alignItems: "flex-end" }}>
            <div style=${{ position: "absolute", left: 0, right: 0, bottom: 0, height: (x.cum / qmax) * 260 * Math.min(1, useT(60 + i * 6, 30)), borderRadius: 10, border: `2px dashed rgba(0,228,135,.45)` }} />
            <div style=${{ position: "relative", width: "60%", margin: "0 auto", height: (x.value / qmax) * 260 * p, borderRadius: "10px 10px 3px 3px", background: `linear-gradient(180deg, ${C.green}, rgba(0,228,135,.2))` }}>
              <div style=${{ position: "absolute", left: -40, right: -40, bottom: "100%", marginBottom: 8, textAlign: "center", font: `600 26px/1 ${HEAD}` }}>€${fmt(x.value * Math.min(1, p))}k</div>
            </div>
            <div style=${{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: 12, textAlign: "center", font: `500 21px/1.2 ${BODY}`, color: muted }}>${x.label}<br/><span style=${{ color: C.green }}>Σ €${fmt(x.cum)}k</span></div>
          </div>`;
        })}
      </div>
      <div style=${{ marginTop: 92, display: "grid", gridTemplateColumns: `repeat(${(s.merchs || []).length}, 1fr)`, gap: 18 }}>
        ${(s.merchs || []).map((m, i) => html`<${Pop} key=${i} delay=${80 + i * 6} style=${{ ...glass, padding: "18px 20px" }}>
          <div style=${{ font: `600 30px/1 ${HEAD}`, color: C.green }}>${m.value}</div>
          <div style=${{ marginTop: 8, font: `500 20px/1.25 ${HEAD}` }}>${m.region}</div>
          <div style=${{ marginTop: 4, font: `400 18px/1.25 ${BODY}`, color: muted }}>${m.name}</div>
        <//>`)}
      </div>
      ${s.split && html`<${Pop} delay=${110} style=${{ marginTop: 22, display: "flex", height: 48, borderRadius: 12, overflow: "hidden", font: `600 20px/48px ${HEAD}` }}>
        ${s.split.map((p, i) => html`<div key=${i} style=${{ width: `${p.share}%`, paddingLeft: 18, whiteSpace: "nowrap", background: i ? "rgba(30,203,208,.35)" : "rgba(0,228,135,.45)" }}>${p.label}</div>`)}
      <//>`}
    </div>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// hedefe, gecen yila ve IGM hedefine gore durum: m.stats [{label, value, sub, good}]
function MainStats({ m, delay, big }) {
  return html`<div style=${{ display: "grid", gridTemplateColumns: `repeat(${m.stats.length}, 1fr)`, gap: big ? 16 : 12 }}>
    ${m.stats.map((t, i) => { const c = t.good ? C.green : RED; return html`<${Pop} key=${i} delay=${delay + i * 8} style=${{ borderTop: `3px solid ${c}`, paddingTop: 10 }}>
      <div style=${{ font: `500 ${big ? 18 : 16}px/1.1 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>${t.label}</div>
      <div style=${{ marginTop: 8, font: `600 ${big ? 36 : 30}px/1 ${HEAD}`, letterSpacing: "-0.02em", color: c, whiteSpace: "nowrap" }}>${t.value}</div>
      <div style=${{ marginTop: 8, font: `400 ${big ? 18 : 16}px/1.2 ${BODY}`, color: "rgba(255,255,255,.82)", whiteSpace: "nowrap" }}>${t.sub}</div>
    <//>`; })}
  </div>`;
}

// ---------- 10b. iki proje kanali yan yana: s.pair [{name, color, main, quarters, lists}] ----------
// iki kanalin toplami, en altta tek serit: t {name, main {actual, target, badge, stats}, quarters}
function TotalStrip({ t, delay, top = 786, hh = 150, stack }) {
  if (stack) return html`<${TotalStack} t=${t} delay=${delay} top=${top} />`;
  const frame = useCurrentFrame(), m = t.main, p = useT(delay, 60);
  const R = 50, len = 2 * Math.PI * R, ratio = m.actual / m.target, col = ratio >= 1 ? C.green : RED;
  const mr = 30, ml = Math.PI * mr;
  return html`<${Pop} delay=${delay - 6} style=${{ ...glass, position: "absolute", left: 120, top, width: 1680, height: hh, boxSizing: "border-box", borderRadius: 22, background: "rgba(255,255,255,.08)", borderTop: "3px solid #fff" }}>
    <svg width=${Math.min(120, hh - 20)} height=${Math.min(120, hh - 20)} viewBox="0 0 120 120" style=${{ position: "absolute", left: 24, top: (hh - Math.min(120, hh - 20)) / 2, overflow: "visible" }}>
      <circle cx="60" cy="60" r=${R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="11" />
      <circle cx="60" cy="60" r=${R} fill="none" stroke=${col} strokeWidth="11" strokeLinecap="round" transform="rotate(-90 60 60)"
        strokeDasharray=${len} strokeDashoffset=${len * (1 - Math.min(1, ratio * p))} style=${{ filter: `drop-shadow(0 0 10px ${col})` }} />
      ${ratio > 1 && html`<circle cx="60" cy="60" r=${R - 15} fill="none" stroke=${C.amber} strokeWidth="5" strokeLinecap="round" transform="rotate(-90 60 60)"
        strokeDasharray=${2 * Math.PI * (R - 15)} strokeDashoffset=${2 * Math.PI * (R - 15) * (1 - Math.max(0, ratio * p - 1))} />`}
      <text x="60" y="67" textAnchor="middle" fill="#fff" opacity=${p} style=${{ font: `600 20px ${HEAD}` }}>${m.badge}</text>
    </svg>
    <div style=${{ position: "absolute", left: 166, top: (hh - 98) / 2 }}>
      <div style=${{ font: `600 26px/1.1 ${HEAD}` }}>${t.name}</div>
      <${Counter} to=${m.actual} decimals=${3} prefix="€" suffix="m" delay=${delay} dur=${60} style=${{ display: "block", marginTop: 12, font: `600 52px/1 ${HEAD}`, letterSpacing: "-0.03em" }} />
    </div>
    <div style=${{ position: "absolute", left: 500, top: (hh - 98) / 2, width: 540 }}><${MainStats} m=${m} delay=${delay + 10} /></div>
    <div style=${{ position: "absolute", left: 1076, right: 20, top: hh < 150 ? 10 : 16, bottom: hh < 150 ? 10 : 16, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
      ${t.quarters.map((q, i) => { const tq = useT(delay + 16 + i * 6, 40), pos = q.actual >= q.target, c = pos ? C.green : RED;
        return html`<div key=${i} style=${{ borderRadius: 14, background: "rgba(255,255,255,.05)", textAlign: "center", paddingTop: hh < 150 ? 6 : 10 }}>
          <svg width=${hh < 150 ? 60 : 76} height=${hh < 150 ? 32 : 40} viewBox="0 0 76 40" style=${{ overflow: "visible" }}>
            <path d=${`M${38 - mr} 38 A${mr} ${mr} 0 0 1 ${38 + mr} 38`} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="7" strokeLinecap="round" />
            <path d=${`M${38 - mr} 38 A${mr} ${mr} 0 0 1 ${38 + mr} 38`} fill="none" stroke=${c} strokeWidth="7" strokeLinecap="round" strokeDasharray=${ml} strokeDashoffset=${ml * (1 - Math.min(q.actual / q.target * tq, 1))} />
          </svg>
          <div style=${{ marginTop: 4, font: `600 18px/1 ${HEAD}`, color: c }}>${q.variance}</div>
          <div style=${{ marginTop: 6, font: `600 16px/1 ${HEAD}` }}>${q.label}</div>
          <div style=${{ marginTop: 5, font: `400 13px/1.2 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>€${fmt(q.actual, 2)}m vs €${fmt(q.target, 2)}m</div>
        </div>`; })}
    </div>
  <//>`;
}
// stack: ustte toplam satiri (halka, ad, tutar, 3 olcu), altinda 4 ceyrek yan yana
function TotalStack({ t, delay, top }) {
  const m = t.main, p = useT(delay, 60);
  const R = 50, len = 2 * Math.PI * R, ratio = m.actual / m.target, col = ratio >= 1 ? C.green : RED;
  const mr = 30, ml = Math.PI * mr;
  return html`<${Pop} delay=${delay - 6} style=${{ ...glass, position: "absolute", left: 120, top, width: 1680, height: 164, boxSizing: "border-box", borderRadius: 22, background: "rgba(255,255,255,.08)", borderTop: "3px solid #fff" }}>
    <svg width="84" height="84" viewBox="0 0 120 120" style=${{ position: "absolute", left: 24, top: 12, overflow: "visible" }}>
      <circle cx="60" cy="60" r=${R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="11" />
      <circle cx="60" cy="60" r=${R} fill="none" stroke=${col} strokeWidth="11" strokeLinecap="round" transform="rotate(-90 60 60)"
        strokeDasharray=${len} strokeDashoffset=${len * (1 - Math.min(1, ratio * p))} style=${{ filter: `drop-shadow(0 0 10px ${col})` }} />
      ${ratio > 1 && html`<circle cx="60" cy="60" r=${R - 15} fill="none" stroke=${C.amber} strokeWidth="5" strokeLinecap="round" transform="rotate(-90 60 60)"
        strokeDasharray=${2 * Math.PI * (R - 15)} strokeDashoffset=${2 * Math.PI * (R - 15) * (1 - Math.max(0, ratio * p - 1))} />`}
      <text x="60" y="68" textAnchor="middle" fill="#fff" opacity=${p} style=${{ font: `600 22px ${HEAD}` }}>${m.badge}</text>
    </svg>
    <div style=${{ position: "absolute", left: 136, top: 14 }}>
      <div style=${{ font: `600 24px/1.1 ${HEAD}` }}>${t.name}</div>
      <${Counter} to=${m.actual} decimals=${3} prefix="€" suffix="m" delay=${delay} dur=${60} style=${{ display: "block", marginTop: 8, font: `600 46px/1 ${HEAD}`, letterSpacing: "-0.03em" }} />
    </div>
    <div style=${{ position: "absolute", left: 520, right: 28, top: 6 }}><${MainStats} m=${m} delay=${delay + 10} /></div>
    <div style=${{ position: "absolute", left: 24, right: 24, top: 106, bottom: 10, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
      ${t.quarters.map((q, i) => { const tq = useT(delay + 16 + i * 6, 40), pos = q.actual >= q.target, c = pos ? C.green : RED;
        return html`<div key=${i} style=${{ borderRadius: 14, background: "rgba(255,255,255,.05)", display: "flex", alignItems: "center", gap: 14, padding: "0 18px" }}>
          <svg width="56" height="30" viewBox="0 0 76 40" style=${{ overflow: "visible", flexShrink: 0 }}>
            <path d=${`M${38 - mr} 38 A${mr} ${mr} 0 0 1 ${38 + mr} 38`} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="7" strokeLinecap="round" />
            <path d=${`M${38 - mr} 38 A${mr} ${mr} 0 0 1 ${38 + mr} 38`} fill="none" stroke=${c} strokeWidth="7" strokeLinecap="round" strokeDasharray=${ml} strokeDashoffset=${ml * (1 - Math.min(q.actual / q.target * tq, 1))} />
          </svg>
          <div style=${{ font: `600 20px/1 ${HEAD}`, whiteSpace: "nowrap" }}>${q.label}</div>
          <div style=${{ font: `600 20px/1 ${HEAD}`, color: c }}>${q.variance}</div>
          <div style=${{ marginLeft: "auto", font: `400 15px/1.2 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>€${fmt(q.actual, 2)}m vs €${fmt(q.target, 2)}m</div>
        </div>`; })}
    </div>
  <//>`;
}
function PairHalf({ h, x, w, delay, tight, vt }) {
  const frame = useCurrentFrame();
  const col = h.color || C.green, m = h.main;
  const p = useT(delay, 70);
  const R = 104, len = 2 * Math.PI * R, r2 = R - 26, len2 = 2 * Math.PI * r2;
  const ratio = m.actual / m.target;
  const mr = 52, ml = Math.PI * mr;
  return html`<div style=${{ position: "absolute", left: x, top: vt ? 236 : tight ? 250 : 258, width: w }}>
    <div style=${{ display: "flex", alignItems: "center", gap: 34, height: vt ? 172 : tight ? 196 : 240 }}>
      <svg width=${vt ? 140 : tight ? 196 : 240} height=${vt ? 140 : tight ? 196 : 240} viewBox="0 0 240 240" style=${{ overflow: "visible", flexShrink: 0 }}>
        <circle cx="120" cy="120" r=${R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="18" />
        <circle cx="120" cy="120" r=${R} fill="none" stroke=${col} strokeWidth="18" strokeLinecap="round" transform="rotate(-90 120 120)"
          strokeDasharray=${len} strokeDashoffset=${len * (1 - Math.min(1, ratio * p))} style=${{ filter: `drop-shadow(0 0 12px ${col})` }} />
        ${ratio > 1 && html`<circle cx="120" cy="120" r=${r2} fill="none" stroke=${C.amber} strokeWidth="9" strokeLinecap="round" transform="rotate(-90 120 120)"
          strokeDasharray=${len2} strokeDashoffset=${len2 * (1 - Math.max(0, ratio * p - 1))} />`}
        <circle cx="120" cy="120" r=${56 + 3 * Math.sin(frame / 12)} fill=${`${col}14`} />
        <text x="120" y="131" textAnchor="middle" fill="#fff" opacity=${p} style=${{ font: `600 32px ${HEAD}` }}>${m.badge}</text>
      </svg>
      <div>
        <div style=${{ font: `600 34px/1.1 ${HEAD}`, color: col }}>${h.name}</div>
        <${Counter} to=${m.actual} decimals=${3} prefix="€" suffix="m" delay=${delay} dur=${70} style=${{ display: "block", marginTop: m.stats ? 10 : 14, font: `600 ${vt ? 42 : tight ? 56 : m.stats ? 64 : 72}px/1 ${HEAD}`, letterSpacing: "-0.03em" }} />
        ${m.stats ? html`<div style=${{ marginTop: vt ? 8 : tight ? 12 : 18, width: w - (vt ? 174 : tight ? 230 : 274) }}><${MainStats} m=${m} delay=${delay + 20} /></div>` : html`<div style=${{ marginTop: 14, font: `400 21px/1.3 ${BODY}`, color: muted }}>${m.label} · ${m.vs}</div>`}
      </div>
    </div>
    <div style=${{ marginTop: vt ? 10 : tight ? 14 : 22, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
      ${(h.quarters || []).map((q, i) => {
        const d = delay + 16 + i * 8, t = useT(d, 46);
        const pos = q.actual >= q.target, c = pos ? C.green : RED;
        return html`<${Pop} key=${i} delay=${d - 6} style=${{ ...glass, borderRadius: 18, padding: vt ? "6px 6px 6px" : tight ? "12px 8px 10px" : "16px 8px 14px", textAlign: "center" }}>
          <svg width=${vt ? 72 : 124} height=${vt ? 38 : 64} viewBox="0 0 124 64" style=${{ overflow: "visible" }}>
            <path d=${`M${62 - mr} 62 A${mr} ${mr} 0 0 1 ${62 + mr} 62`} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="10" strokeLinecap="round" />
            <path d=${`M${62 - mr} 62 A${mr} ${mr} 0 0 1 ${62 + mr} 62`} fill="none" stroke=${c} strokeWidth="10" strokeLinecap="round"
              strokeDasharray=${ml} strokeDashoffset=${ml * (1 - Math.min(q.actual / q.target * t, 1))} />
          </svg>
          <div style=${{ marginTop: vt ? -4 : -22, font: `600 20px/1 ${HEAD}`, color: c }}>${q.variance}</div>
          <div style=${{ marginTop: vt ? 6 : 12, font: `600 ${vt ? 18 : 20}px/1 ${HEAD}` }}>${q.label}</div>
          <div style=${{ marginTop: 7, font: `400 15px/1.2 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>€${fmt(q.actual, 2)}m vs €${fmt(q.target, 2)}m</div>
        <//>`;
      })}
    </div>
    <div style=${{ marginTop: vt ? 8 : tight ? 12 : 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      ${(h.lists || []).map((L, i) => html`<${Pop} key=${i} delay=${delay + 56 + i * 8} style=${{ ...glass, borderRadius: 18, padding: vt ? "8px 14px" : tight ? "12px 16px" : "16px 16px" }}>
        <${Label} style=${{ fontSize: 16, color: i ? RED : C.green }}>${L.title}<//>
        ${L.items.map((it, k) => html`<div key=${k} style=${{ marginTop: vt ? 3 : tight ? 5 : 8, display: "flex", gap: 9, font: `400 ${vt ? 15 : tight ? 16 : 17}px/1.3 ${BODY}`, letterSpacing: "-0.01em" }}>
          <span style=${{ color: i ? RED : C.green }}>•</span><span>${it}</span></div>`)}
      <//>`)}
    </div>
  </div>`;
}
// ---------- 10d. brut kar euro olarak: hedefte beklenen vs gerceklesen. v {title, sub, groups:[{name, color, expected, delivered, gap, good, note}]} ----------
function ValueStrip({ v, delay, top }) {
  if (!v.title) return html`<${Pop} delay=${delay} style=${{ ...glass, position: "absolute", left: 120, top, width: 1680, boxSizing: "border-box", borderRadius: 22, padding: "8px 28px", display: "grid", gridTemplateColumns: `repeat(${v.groups.length}, 1fr)`, gap: 56 }}>
    ${v.groups.map((g, i) => { const c = g.good ? C.green : RED; return html`<${Pop} key=${i} delay=${delay + 8 + i * 8} style=${{ borderTop: `3px solid ${g.color}`, paddingTop: 5 }}>
      <div style=${{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style=${{ font: `600 18px/1 ${HEAD}`, color: g.color }}>${g.name}</span>
        <span style=${{ padding: "5px 10px", borderRadius: 8, background: `${c}22`, font: `600 19px/1 ${HEAD}`, color: c }}>${g.gap}</span>
      </div>
      <div style=${{ marginTop: 6, display: "flex", alignItems: "baseline", gap: 10, whiteSpace: "nowrap" }}>
        <span style=${{ font: `500 14px/1 ${BODY}`, color: muted }}>Expected</span><span style=${{ font: `600 24px/1 ${HEAD}` }}>${g.expected}</span>
        <span style=${{ font: `600 20px/1 ${HEAD}`, color: muted }}>→</span>
        <span style=${{ font: `500 14px/1 ${BODY}`, color: muted }}>Delivered</span><span style=${{ font: `600 24px/1 ${HEAD}`, color: c }}>${g.delivered}</span>
      </div>
      <div style=${{ marginTop: 4, font: `400 14px/1.2 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>${g.note}</div>
    <//>`; })}
  <//>`;
  return html`<${Pop} delay=${delay} style=${{ ...glass, position: "absolute", left: 120, top, width: 1680, boxSizing: "border-box", borderRadius: 22, padding: "12px 28px", display: "flex", alignItems: "center", gap: 36 }}>
    ${v.title && html`<div style=${{ width: 280, flexShrink: 0 }}><${Label}>${v.title}<//><div style=${{ marginTop: 8, font: `400 17px/1.35 ${BODY}`, color: muted }}>${v.sub}</div></div>`}
    <div style=${{ flex: 1, display: "grid", gridTemplateColumns: `repeat(${v.groups.length}, 1fr)`, gap: v.title ? 28 : 56 }}>
      ${v.groups.map((g, i) => { const c = g.good ? C.green : RED; return html`<${Pop} key=${i} delay=${delay + 8 + i * 8} style=${{ borderTop: `3px solid ${g.color}`, paddingTop: 10 }}>
        <div style=${{ font: `600 18px/1 ${HEAD}`, color: g.color }}>${g.name}</div>
        <div style=${{ marginTop: 8, display: "flex", alignItems: "flex-end", gap: 14, whiteSpace: "nowrap" }}>
          <div><div style=${{ font: `500 14px/1 ${BODY}`, color: muted }}>Expected</div><div style=${{ marginTop: 6, font: `600 26px/1 ${HEAD}` }}>${g.expected}</div></div>
          <div style=${{ font: `600 24px/1 ${HEAD}`, color: muted, paddingBottom: 2 }}>→</div>
          <div><div style=${{ font: `500 14px/1 ${BODY}`, color: muted }}>Delivered</div><div style=${{ marginTop: 6, font: `600 26px/1 ${HEAD}`, color: c }}>${g.delivered}</div></div>
          <div style=${{ marginLeft: "auto", padding: "6px 10px", borderRadius: 8, background: `${c}22`, font: `600 20px/1 ${HEAD}`, color: c }}>${g.gap}</div>
        </div>
        <div style=${{ marginTop: 8, font: `400 14px/1.2 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>${g.note}</div>
      <//>`; })}
    </div>
  <//>`;
}
function CGaugesPair({ s, meta, index, total }) {
  const g = 64, w = (1680 - g) / 2;
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${54} max=${1600} /></div>
    <div style=${{ position: "absolute", left: 959, top: 250, width: 2, height: (s.value ? 400 : s.total ? 500 : 690) * useT(10, 50), background: "linear-gradient(180deg, transparent, rgba(255,255,255,.25), transparent)" }} />
    ${s.pair.map((h, i) => html`<${PairHalf} key=${i} h=${h} x=${120 + i * (w + g)} w=${w} delay=${16 + i * 12} tight=${!!s.total} vt=${!!s.value} />`)}
    ${s.total && html`<${TotalStrip} t=${s.total} delay=${70} top=${s.value ? 674 : 786} hh=${s.value ? 120 : 150} stack=${!!s.stack} />`}
    ${s.value && html`<${ValueStrip} v=${s.value} delay=${100} top=${s.stack ? 846 : 806} />`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 10c. ulke basina bir yorunge, sadece firma adlari: s.systems [{name, text, cx, cy, rings:[{r, color, items}]}] ----------
function COrbitPair({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${560} />
    </div>
    ${s.systems.map((o, oi) => html`<${Pop} key=${"c" + oi} delay=${40 + oi * 16} style=${{ ...glass, position: "absolute", left: 120, top: o.top, width: 540, boxSizing: "border-box", padding: "24px 30px", borderLeft: `4px solid ${o.color}` }}>
      <div style=${{ font: `600 36px/1.1 ${HEAD}`, color: o.color }}>${o.name}</div>
      <div style=${{ marginTop: 10, font: `400 21px/1.45 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${o.text}</div>
      <div style=${{ marginTop: 14, display: "flex", gap: 24, font: `500 18px/1 ${BODY}`, color: muted }}>
        ${o.rings.map((R, i) => html`<span key=${i} style=${{ display: "flex", alignItems: "center", gap: 9 }}><i style=${{ width: 12, height: 12, borderRadius: "50%", background: R.color }} />${R.label}</span>`)}
      </div>
    <//>`)}
    <svg width=${WIDTH} height=${HEIGHT} style=${{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      ${s.systems.map((o, oi) => html`<g key=${oi}>
        ${o.rings.map((R, i) => {
          const len = 2 * Math.PI * R.r, p = useT(10 + oi * 16 + i * 14, 50);
          return html`<circle key=${i} cx=${o.cx} cy=${o.cy} r=${R.r} fill="none" stroke=${R.color} strokeOpacity=".38" strokeWidth="1.5" strokeDasharray=${len} strokeDashoffset=${len * (1 - p)} />`;
        })}
        <circle cx=${o.cx} cy=${o.cy} r=${58 + 4 * Math.sin(frame / 14 + oi)} fill=${`${o.color}14`} />
        <circle cx=${o.cx} cy=${o.cy} r="46" fill=${`${o.color}2e`} stroke=${o.color} strokeWidth="2" />
      </g>`)}
    </svg>
    ${s.systems.map((o, oi) => html`<div key=${"l" + oi} style=${{ position: "absolute", left: o.cx - 39, top: o.cy - 17, width: 78 }}><${Logo} width=${78} /></div>`)}
    ${s.systems.map((o, oi) => o.rings.map((R, ri) => R.items.map((name, i) => {
      const a = (i / R.items.length) * Math.PI * 2 + frame * (ri ? -0.04 : 0.06) * Math.PI / 30 - Math.PI / 2;
      const x = o.cx + Math.cos(a) * R.r, y = o.cy + Math.sin(a) * R.r;
      const p = useSpring(30 + oi * 14 + ri * 16 + i * 5, { damping: 14, stiffness: 120 });
      const size = ri ? 18 : 22;
      return html`<div key=${oi + "-" + ri + "-" + i} style=${{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${p})` }}>
        <div style=${{ width: size, height: size, borderRadius: "50%", background: R.color, boxShadow: `0 0 22px ${R.color}` }} />
        <div style=${{ position: "absolute", left: "50%", top: size + 6, transform: "translateX(-50%)", whiteSpace: "nowrap", font: `600 ${ri ? 20 : 22}px/1.1 ${HEAD}`, textShadow: "0 1px 8px #04060c, 0 0 3px #04060c" }}>${name}</div>
      </div>`;
    })))}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 10d. buyume ozeti tablosu: s.columns [{label, sub, hi}], s.rows [{label, color, cells, total}] ----------
function CSummary({ s, meta, index, total }) {
  const cols = s.columns || [], rows = s.rows || [];
  const dn = !!s.dense, LW = dn ? 300 : 380, W = 1680, cw = (W - LW) / cols.length, top = 270, HH = 78, RH = rows.length < 5 ? 97 : 92, TH = RH + 16;
  const rowY = rows.map((r, i) => HH + i * RH + (r.total ? 12 : 0));
  const H = HH + rows.length * RH + 12 + (TH - RH);
  const hiP = useT(30, 40);
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${62} max=${1600} /></div>
    <div style=${{ position: "absolute", left: 120, top, width: W, height: H }}>
      ${cols.map((c, i) => c.hi && html`<div key=${"h" + i} style=${{ position: "absolute", left: LW + i * cw, top: 0, width: cw * c.hi, height: H * hiP, borderRadius: 20,
        background: `linear-gradient(180deg, ${c.hiColor || "#00E487"}29, ${c.hiColor || "#00E487"}0d)`, border: `1.5px solid ${c.hiColor || "#00E487"}73`, boxSizing: "border-box" }} />`)}
      ${cols.map((c, i) => html`<${Fade} key=${i} delay=${10 + i * 4} y=${10} style=${{ position: "absolute", left: LW + i * cw, top: 0, width: cw, height: HH, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style=${{ font: `600 ${dn ? 22 : 24}px/1.1 ${HEAD}`, color: c.color || "#fff" }}>${c.label}</div>
        ${c.sub && html`<div style=${{ marginTop: 6, font: `400 17px/1 ${BODY}`, color: muted }}>${c.sub}</div>`}
      <//>`)}
      ${rows.map((r, ri) => {
        const d = 22 + ri * 9, h = r.total ? TH : RH;
        return html`<div key=${ri} style=${{ position: "absolute", left: 0, top: rowY[ri], width: W, height: h, borderTop: r.total ? `2px solid ${C.green}` : "1px solid rgba(255,255,255,.12)", opacity: useT(d, 14) }}>
          <div style=${{ position: "absolute", left: 0, top: 0, width: LW, height: "100%", display: "flex", alignItems: "center", gap: 16 }}>
            <i style=${{ width: 12, height: r.total ? 52 : 40, borderRadius: 6, background: r.color, boxShadow: `0 0 16px ${r.color}` }} />
            <span style=${{ font: `600 ${dn ? (r.total ? 32 : 26) : r.total ? 36 : 29}px/1.1 ${HEAD}` }}>${r.label}</span>
          </div>
          ${r.cells.map((v, ci) => {
            const c = cols[ci], gr = c.kind === "growth", num = typeof v === "number";
            const base = { position: "absolute", left: LW + ci * cw, top: 0, width: cw, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" };
            if (gr && v !== "–") return html`<div key=${ci} style=${base}><${Badge} text=${v} delay=${d + 12 + ci * 4} color=${String(v).startsWith("−") ? RED : C.green} /></div>`;
            return html`<div key=${ci} style=${{ ...base, font: `600 ${dn ? (r.total ? 32 : 26) - (c.kind === "small" ? (r.total ? 4 : 2) : 0) : (r.total ? 40 : 31) - (c.kind === "small" ? (r.total ? 12 : 7) : 0)}px/1 ${HEAD}`, color: v === "–" ? muted : c.color && r.total ? c.color : "#fff" }}>
              ${num ? html`<${Counter} to=${v} decimals=${2} prefix="€" suffix="m" delay=${d + ci * 4} dur=${40} />` : v}
            </div>`;
          })}
        </div>`;
      })}
    </div>
    <${Fade} delay=${100} style=${{ position: "absolute", left: 120, right: 120, top: top + H + 22, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 40 }}>
      <span style=${{ font: `400 18px/1.4 ${BODY}`, color: muted }}>${s.note}</span>
      ${s.next && html`<span style=${{ font: `600 23px/1.3 ${HEAD}`, color: C.green, whiteSpace: "nowrap" }}>${s.next} →</span>`}
    <//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 10. hedef / gerceklesme gostergeleri ----------
function Dial({ q, delay, vsWord }) {
  const p = useT(delay, 50);
  const ratio = q.actual / q.target;
  const shown = Math.min(ratio, 2) * p;
  const R = 92, len = Math.PI * R;
  const pos = q.actual >= q.target;
  const col = pos ? C.green : RED;
  return html`<${Pop} delay=${delay - 6} style=${{ ...glass, padding: "26px 22px 22px", textAlign: "center" }}>
    <svg width="200" height="111" viewBox="0 0 220 122" style=${{ overflow: "visible" }}>
      <path d=${`M${110 - R} 112 A${R} ${R} 0 0 1 ${110 + R} 112`} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="16" strokeLinecap="round" />
      <path d=${`M${110 - R} 112 A${R} ${R} 0 0 1 ${110 + R} 112`} fill="none" stroke=${col} strokeWidth="16" strokeLinecap="round"
        strokeDasharray=${len} strokeDashoffset=${len * (1 - Math.min(shown, 1))} style=${{ filter: `drop-shadow(0 0 8px ${col})` }} />
      ${shown > 1 && html`<path d=${`M${110 - R + 22} 112 A${R - 22} ${R - 22} 0 0 1 ${110 + R - 22} 112`} fill="none" stroke=${C.amber} strokeWidth="6" strokeLinecap="round"
        strokeDasharray=${Math.PI * (R - 22)} strokeDashoffset=${Math.PI * (R - 22) * (1 - (shown - 1))} />`}
    </svg>
    <div style=${{ marginTop: -36, font: `600 30px/1 ${HEAD}`, color: col }}>${q.variance}</div>
    <div style=${{ marginTop: 16, font: `600 26px/1 ${HEAD}` }}>${q.label}</div>
    <div style=${{ marginTop: 8, font: `400 17px/1.3 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>€${fmt(q.actual, 2)}m vs €${fmt(q.target, 2)}m${vsWord ? ` ${vsWord}` : ""}</div>
  <//>`;
}
function CGauges({ s, meta, index, total }) {
  if (s.pair) return html`<${CGaugesPair} s=${s} meta=${meta} index=${index} total=${total} />`;
  const frame = useCurrentFrame();
  const m = s.main, st = !!m.stats, oy = st ? 244 : 290, os = st ? 460 : 520;
  const p = useT(16, 70);
  const R = 200, len = 2 * Math.PI * R;
  const ratio = m.actual / m.target;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${1500} />
    </div>
    <svg width=${os} height=${os} viewBox="0 0 520 520" style=${{ position: "absolute", left: st ? 150 : 120, top: oy, overflow: "visible" }}>
      <circle cx="260" cy="260" r=${R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="30" />
      <circle cx="260" cy="260" r=${R} fill="none" stroke=${C.green} strokeWidth="30" strokeLinecap="round" transform="rotate(-90 260 260)"
        strokeDasharray=${len} strokeDashoffset=${len * (1 - Math.min(1, ratio * p))} style=${{ filter: `drop-shadow(0 0 14px ${C.green})` }} />
      ${ratio > 1 && html`<circle cx="260" cy="260" r=${R - 44} fill="none" stroke=${C.amber} strokeWidth="14" strokeLinecap="round" transform="rotate(-90 260 260)"
        strokeDasharray=${2 * Math.PI * (R - 44)} strokeDashoffset=${2 * Math.PI * (R - 44) * (1 - Math.max(0, ratio * p - 1))} />`}
      <circle cx="260" cy="260" r=${R - 80 + 4 * Math.sin(frame / 12)} fill="rgba(0,228,135,.05)" />
    </svg>
    <div style=${{ position: "absolute", left: st ? 150 : 120, top: oy, width: os, height: os, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <${Label}>${m.label}<//>
      <${Counter} to=${m.actual} decimals=${3} prefix="€" suffix="m" delay=${16} dur=${70} style=${{ marginTop: 10, font: `600 ${st ? 66 : 76}px/1 ${HEAD}`, letterSpacing: "-0.03em" }} />
      <div style=${{ marginTop: 10, font: `400 22px/1.3 ${BODY}`, color: muted }}>${m.vs}</div>
      <div style=${{ marginTop: 16 }}><${Badge} text=${m.badge} delay=${80} /></div>
    </div>
    ${st && html`<div style=${{ position: "absolute", left: 120, top: 748, width: 560 }}><${MainStats} m=${m} delay=${70} big=${true} /></div>`}
    <div style=${{ position: "absolute", left: 740, right: 120, top: st ? 258 : 290, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22 }}>
      ${(s.quarters || []).map((q, i) => html`<${Dial} key=${i} q=${q} delay=${30 + i * 10} vsWord=${s.quartersVs} />`)}
    </div>
    <div style=${{ position: "absolute", left: 740, right: 120, top: st ? 530 : 640, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
      ${(s.lists || []).map((L, i) => html`<${Pop} key=${i} delay=${80 + i * 10} style=${{ ...glass, padding: "22px 28px" }}>
        <${Label} style=${{ color: i ? RED : C.green }}>${L.title}<//>
        ${L.items.map((it, k) => html`<div key=${k} style=${{ marginTop: 10, display: "flex", gap: 12, font: `400 21px/1.35 ${BODY}`, opacity: useT(86 + i * 10 + k * 4, 16) }}>
          <span style=${{ color: i ? RED : C.green }}>•</span><span>${it}</span></div>`)}
      <//>`)}
    </div>
    ${s.value && html`<${Pop} delay=${110} style=${{ ...glass, position: "absolute", left: 740, right: 120, top: 816, padding: "18px 28px", display: "flex", alignItems: "center", gap: 40 }}>
      <div style=${{ width: 300, flexShrink: 0 }}><${Label}>${s.value.title}<//><div style=${{ marginTop: 10, font: `400 18px/1.35 ${BODY}`, color: muted }}>${s.value.sub}</div></div>
      <div style=${{ flex: 1 }}><${MainStats} m=${{ stats: s.value.items }} delay=${118} /></div>
    <//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 11. partner yorungesi ----------
function COrbit({ s, meta, index, total }) {
  if (s.systems) return html`<${COrbitPair} s=${s} meta=${meta} index=${index} total=${total} />`;
  const frame = useCurrentFrame();
  const cx = 1290, cy = 530;
  const rings = [{ r: 210, items: s.core || [], sp: 0.06, color: C.green }, { r: 360, items: s.outer || [], sp: -0.04, color: C.teal }];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${640} />
      <div style=${{ position: "absolute", left: 0, top: s.note ? 290 : 340, width: 560, display: "flex", flexDirection: "column", gap: s.note ? 14 : 20 }}>
        ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${50 + i * 10} style=${{ ...glass, padding: s.note ? "14px 24px" : "22px 28px" }}>
          <${Num} n=${k} delay=${54 + i * 10} style=${{ font: `600 ${s.note ? 46 : 56}px/1 ${HEAD}`, ...gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) }} />
          <div style=${{ marginTop: 8, font: `400 20px/1.4 ${BODY}`, color: muted }}>${k.label}</div>
        <//>`)}
        ${s.note && html`<${Fade} delay=${100} style=${{ padding: "12px 20px", borderRadius: 14, border: `1px solid ${C.amber}55`,
          background: "rgba(255,181,71,.07)", font: `400 18px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
      </div>
    </div>
    <svg width=${WIDTH} height=${HEIGHT} style=${{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      ${rings.map((R, i) => {
        const len = 2 * Math.PI * R.r;
        const p = useT(10 + i * 14, 50);
        return html`<circle key=${i} cx=${cx} cy=${cy} r=${R.r} fill="none" stroke=${R.color} strokeOpacity=".35" strokeWidth="1.5" strokeDasharray=${len} strokeDashoffset=${len * (1 - p)} />`;
      })}
      <circle cx=${cx} cy=${cy} r=${90 + 6 * Math.sin(frame / 14)} fill="rgba(0,228,135,.08)" />
      <circle cx=${cx} cy=${cy} r="70" fill="rgba(0,228,135,.18)" stroke=${C.green} strokeWidth="2" />
    </svg>
    <div style=${{ position: "absolute", left: cx - 60, top: cy - 26, width: 120 }}><${Logo} width=${120} /></div>
    ${rings.map((R, ri) => R.items.map((it, i) => {
      const a = (i / R.items.length) * Math.PI * 2 + frame * R.sp * Math.PI / 180 * 6 - Math.PI / 2;
      const x = cx + Math.cos(a) * R.r, y = cy + Math.sin(a) * R.r;
      const p = useSpring(30 + ri * 20 + i * 5, { damping: 14, stiffness: 120 });
      const neg = String(it.growth || "").startsWith("−") || String(it.growth || "").startsWith("-");
      const size = ri === 0 ? 26 : 18;
      return html`<div key=${ri + "-" + i} style=${{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${p})` }}>
        <div style=${{ width: size, height: size, borderRadius: "50%", margin: "0 auto", background: R.color, boxShadow: `0 0 24px ${R.color}` }} />
        <div style=${{ position: "absolute", left: "50%", top: size + 8, transform: "translateX(-50%)", textAlign: "center", whiteSpace: "nowrap" }}>
          <div style=${{ font: `600 ${ri === 0 ? 24 : 20}px/1.1 ${HEAD}` }}>${it.name}</div>
          ${it.role && html`<div style=${{ font: `400 16px/1.3 ${BODY}`, color: muted }}>${it.role}</div>`}
          ${it.growth && html`<div style=${{ font: `600 18px/1.3 ${HEAD}`, color: neg ? RED : C.green }}>${it.growth}</div>`}
          ${it.bgl && html`<div style=${{ font: `600 16px/1.3 ${HEAD}`, color: C.amber }}>${it.bgl}</div>`}
        </div>
      </div>`;
    }))}
    <${Fade} delay=${90} style=${{ position: "absolute", right: 120, top: 150, display: "flex", gap: 26, font: `500 19px/1 ${BODY}`, color: muted }}>
      ${(s.legend || []).map((l, i) => html`<span key=${i} style=${{ display: "flex", alignItems: "center", gap: 10 }}>
        <i style=${{ width: 12, height: 12, borderRadius: "50%", background: [C.green, C.teal, C.amber][i] || C.teal }} />${l}</span>`)}
    <//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 12. dort buyume oyunu (mini grafikli kartlar) ----------
function MiniViz({ v, delay }) {
  const frame = useCurrentFrame();
  if (v.type === "bars") {
    const max = Math.max(...v.values, 1);
    return html`<div style=${{ display: "flex", alignItems: "flex-end", gap: 18, height: 170 }}>
      ${v.values.map((x, i) => {
        const p = spring({ frame: frame - delay - i * 6, fps: FPS, config: { damping: 15, stiffness: 90 } });
        const last = i === v.values.length - 1;
        return html`<div key=${i} style=${{ flex: 1, textAlign: "center" }}>
          <div style=${{ font: `600 22px/1 ${HEAD}`, marginBottom: 8, opacity: p }}>${v.display[i]}</div>
          <div style=${{ height: (x / max) * 110 * p, borderRadius: "8px 8px 2px 2px", background: last ? `linear-gradient(180deg, ${C.green}, rgba(0,228,135,.2))` : "rgba(255,255,255,.22)" }} />
          <div style=${{ marginTop: 8, font: `400 17px/1 ${BODY}`, color: muted }}>${v.labels[i]}</div>
        </div>`;
      })}
    </div>`;
  }
  if (v.type === "share") {
    const p = useT(delay, 60);
    const val = v.from + (v.to - v.from) * p;
    const R = 66, len = 2 * Math.PI * R;
    return html`<div style=${{ display: "flex", alignItems: "center", gap: 30, height: 170 }}>
      <svg width="160" height="160">
        <circle cx="80" cy="80" r=${R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="18" />
        <circle cx="80" cy="80" r=${R} fill="none" stroke=${C.teal} strokeWidth="18" transform="rotate(-90 80 80)" strokeDasharray=${len} strokeDashoffset=${len * (1 - val / 100)} />
        <text x="80" y="90" textAnchor="middle" fill="#fff" style=${{ font: `600 30px ${HEAD}` }}>${fmt(val, 0)}%</text>
      </svg>
      <div style=${{ font: `400 20px/1.45 ${BODY}`, color: muted }}>${v.caption}</div>
    </div>`;
  }
  if (v.type === "line") {
    const max = Math.max(...v.values, 1);
    const W = 340, H = 120;
    const pts = v.values.map((x, i) => [i * (W / (v.values.length - 1)), H - (x / max) * H]);
    const p = useT(delay, 50);
    return html`<div style=${{ height: 170, position: "relative" }}>
      <svg width=${W} height=${H + 50} style=${{ overflow: "visible", marginTop: 20 }}>
        <path d=${pts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ") + ` L${W} ${H} L0 ${H} Z`} fill="rgba(0,228,135,.12)" opacity=${p} />
        <path d=${pts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")} fill="none" stroke=${C.green} strokeWidth="4" pathLength="1" strokeDasharray="1" strokeDashoffset=${1 - p} />
        ${pts.map((q, i) => html`<g key=${i} opacity=${interpolate(p, [i / (pts.length - 1) - 0.05, i / (pts.length - 1)], [0, 1], clamp)}>
          <circle cx=${q[0]} cy=${q[1]} r="8" fill="#fff" />
          <text x=${q[0]} y=${q[1] - 18} textAnchor=${i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"} fill="#fff" style=${{ font: `600 20px ${HEAD}` }}>${v.display[i]}</text>
          <text x=${q[0]} y=${H + 34} textAnchor=${i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"} fill=${muted} style=${{ font: `400 17px ${BODY}` }}>${v.labels[i]}</text>
        </g>`)}
      </svg>
    </div>`;
  }
  // pipeline: buyuk sayi + yigilmis serit
  const tot = v.parts.reduce((a, b) => a + b.value, 0);
  const p = useT(delay, 50);
  const cols = [C.green, C.teal, C.blueLight, C.amber, "#ffffff", "#888"];
  return html`<div style=${{ height: 170, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
    <${Counter} to=${tot} decimals=${2} prefix="€" suffix="m" delay=${delay} dur=${50} style=${{ font: `600 54px/1 ${HEAD}` }} />
    <div style=${{ display: "flex", height: 26, borderRadius: 8, overflow: "hidden", width: `${p * 100}%` }}>
      ${v.parts.map((x, i) => html`<div key=${i} style=${{ width: `${(x.value / tot) * 100}%`, background: cols[i % cols.length], opacity: 0.85, borderRight: "2px solid #04060C" }} />`)}
    </div>
    <div style=${{ font: `400 18px/1.4 ${BODY}`, color: muted }}>${v.caption}</div>
  </div>`;
}
function CPlays({ s, meta, index, total }) {
  const tiles = s.tiles || [];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, right: 0, top: 200, bottom: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 24 }}>
        ${tiles.map((t, i) => html`<${Pop} key=${i} delay=${20 + i * 10} style=${{ ...glass, padding: "26px 34px", display: "grid", gridTemplateColumns: "1fr 380px", gap: 30, alignItems: "center" }}>
          <div>
            <${Label} style=${{ color: C.green }}>${t.tag}<//>
            <div style=${{ marginTop: 12, font: `600 34px/1.1 ${HEAD}`, letterSpacing: "-0.02em" }}>${t.title}</div>
            <div style=${{ marginTop: 12, font: `400 20px/1.45 ${BODY}`, color: muted }}>${t.text}</div>
          </div>
          <${MiniViz} v=${t.viz} delay=${34 + i * 10} />
        <//>`)}
      </div>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 13. otoyol: lambalar sirayla yanar ----------
function CRoad({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const segs = s.segments || [];
  const vx = 1330, vy = 330, base = HEIGHT;
  const scr = (z, side) => {
    const y = vy + (base - vy) / z;
    const hw = 560 / z;
    return { x: vx + side * hw * 1.12, y, s: 1 / z };
  };
  const zs = [1.35, 1.8, 2.4, 3.2, 4.4, 6.2];
  const lampAt = (i) => 40 + i * 14;
  const dash = (frame * 14) % 120;
  return html`<${Frame} dark=${true}>
    <svg width=${WIDTH} height=${HEIGHT} style=${{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="asph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1120" /><stop offset="1" stopColor="#161d2d" /></linearGradient>
        <radialGradient id="pool"><stop offset="0" stopColor=${C.amber} stopOpacity=".55" /><stop offset="1" stopColor=${C.amber} stopOpacity="0" /></radialGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2d6" stopOpacity=".55" /><stop offset="1" stopColor=${C.amber} stopOpacity="0" /></linearGradient>
      </defs>
      <path d=${`M${vx - 6} ${vy} L${vx + 6} ${vy} L${vx + 760} ${base} L${vx - 760} ${base} Z`} fill="url(#asph)" />
      <path d=${`M${vx} ${vy} L${vx} ${base}`} stroke="rgba(255,255,255,.55)" strokeWidth="6" strokeDasharray="60 60" strokeDashoffset=${-dash} style=${{ transformOrigin: "0 0" }} />
      ${zs.map((z, i) => {
        const side = i % 2 ? -1 : 1;
        const g = scr(z, side);
        const pole = 430 * g.s;
        const lit = interpolate(frame, [lampAt(i), lampAt(i) + 4, lampAt(i) + 6, lampAt(i) + 10], [0, 1, 0.4, 1], clamp);
        const head = { x: g.x - side * 70 * g.s, y: g.y - pole };
        return html`<g key=${i}>
          <ellipse cx=${head.x} cy=${g.y + 10 * g.s} rx=${260 * g.s} ry=${70 * g.s} fill="url(#pool)" opacity=${lit} />
          <path d=${`M${head.x - 14 * g.s} ${head.y} L${head.x + 14 * g.s} ${head.y} L${head.x + 150 * g.s} ${g.y + 10 * g.s} L${head.x - 150 * g.s} ${g.y + 10 * g.s} Z`} fill="url(#cone)" opacity=${lit * 0.7} />
          <line x1=${g.x} y1=${g.y} x2=${g.x} y2=${head.y} stroke="#3a4255" strokeWidth=${8 * g.s + 1} />
          <line x1=${g.x} y1=${head.y} x2=${head.x} y2=${head.y} stroke="#3a4255" strokeWidth=${7 * g.s + 1} />
          <ellipse cx=${head.x} cy=${head.y + 4 * g.s} rx=${30 * g.s} ry=${9 * g.s} fill=${lit > 0.5 ? "#fff6e0" : "#2a3142"} style=${{ filter: lit > 0.5 ? `drop-shadow(0 0 ${20 * g.s}px ${C.amber})` : "none" }} />
          <g opacity=${interpolate(frame, [lampAt(i) + 6, lampAt(i) + 16], [0, 1], clamp)}>
            <rect x=${head.x - 70} y=${head.y - 66} width="140" height="40" rx="20" fill="rgba(4,6,12,.75)" stroke=${C.amber} />
            <text x=${head.x} y=${head.y - 39} textAnchor="middle" fill=${C.amber} style=${{ font: `600 22px ${HEAD}` }}>€${fmt(segs[i]?.value || 0, 2)}m</text>
          </g>
        </g>`;
      })}
    </svg>
    <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: 820, background: "linear-gradient(90deg, rgba(4,6,12,.96) 70%, transparent)" }} />
    <div style=${{ ...pad, right: "auto", width: 700 }}>
      <${Head} s=${s} size=${60} max=${700} />
      <div style=${{ marginTop: 26, display: "flex", alignItems: "baseline", gap: 18 }}>
        <${Num} n=${s.total} delay=${20} dur=${110} style=${{ font: `600 92px/1 ${HEAD}`, letterSpacing: "-0.04em", color: C.amber }} />
        <span style=${{ font: `400 22px/1.3 ${BODY}`, color: muted }}>${s.totalLabel}</span>
      </div>
      <div style=${{ marginTop: 22 }}>
        ${segs.map((sg, i) => {
          const lit = interpolate(frame, [lampAt(i), lampAt(i) + 10], [0, 1], clamp);
          return html`<div key=${i} style=${{ display: "flex", alignItems: "center", gap: 16, padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,.08)", opacity: 0.35 + 0.65 * lit }}>
            <span style=${{ width: 12, height: 12, borderRadius: "50%", background: lit > 0.5 ? C.amber : "rgba(255,255,255,.2)", boxShadow: lit > 0.5 ? `0 0 14px ${C.amber}` : "none" }} />
            <span style=${{ flex: 1, font: `500 22px/1.25 ${HEAD}` }}>${sg.label}</span>
            <span style=${{ font: `600 22px/1 ${HEAD}`, color: C.amber }}>€${fmt(sg.value, 2)}m</span>
          </div>`;
        })}
      </div>
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, bottom: 120, display: "grid", gridTemplateColumns: `repeat(${(s.steps || []).length}, 1fr)`, gap: 18 }}>
      ${(s.steps || []).map((st, i) => html`<${Pop} key=${i} delay=${130 + i * 8} style=${{ ...glass, background: "rgba(4,6,12,.72)", padding: "16px 22px" }}>
        <div style=${{ font: `600 20px/1.2 ${HEAD}`, color: C.amber }}>${String(i + 1).padStart(2, "0")} · ${st.title}</div>
        <div style=${{ marginTop: 6, font: `400 17px/1.35 ${BODY}`, color: muted }}>${st.text}</div>
      <//>`)}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 14. ulke ozeti: KPI + pipeline halkasi + anahtar musteriler ----------
function Donut({ parts, delay, size = 380, center }) {
  const p = useT(delay, 60);
  const tot = parts.reduce((a, b) => a + b.value, 0);
  const R = size / 2 - 30, len = 2 * Math.PI * R;
  const cols = [C.green, C.teal, C.amber, C.blueLight, "#fff"];
  let acc = 0;
  return html`<div style=${{ position: "relative", width: size, height: size }}>
    <svg width=${size} height=${size}>
      <circle cx=${size / 2} cy=${size / 2} r=${R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="40" />
      ${parts.map((x, i) => {
        const frac = x.value / tot;
        const start = acc; acc += frac;
        const vis = Math.max(0, Math.min(frac, p - start));
        return html`<circle key=${i} cx=${size / 2} cy=${size / 2} r=${R} fill="none" stroke=${cols[i % cols.length]} strokeWidth="40"
          strokeDasharray=${`${Math.max(0, vis * len - 4)} ${len}`} strokeDashoffset=${-start * len} transform=${`rotate(-90 ${size / 2} ${size / 2})`} />`;
      })}
    </svg>
    <div style=${{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>${center}</div>
  </div>`;
}
function CCountry({ s, meta, index, total }) {
  const cols = [C.green, C.teal, C.amber, C.blueLight, "#fff"];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, top: 200, width: 440, display: "flex", flexDirection: "column", gap: 18 }}>
        ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${20 + i * 8} style=${{ ...glass, padding: "18px 26px" }}>
          <${Num} n=${k} delay=${24 + i * 8} style=${{ font: `600 44px/1 ${HEAD}`, color: i === 0 ? C.green : "#fff" }} />
          <div style=${{ marginTop: 8, font: `400 19px/1.35 ${BODY}`, color: muted }}>${k.label}</div>
        <//>`)}
      </div>
      <div style=${{ position: "absolute", left: 500, top: 210, width: 560, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <${Donut} parts=${s.pipeline} delay=${36} size=${360}
          center=${html`<${Label}>${s.pipelineLabel}<//>${s.pipelineCenter
            ? html`<${Num} n=${s.pipelineCenter} delay=${36} dur=${60} style=${{ marginTop: 8, font: `600 64px/1 ${HEAD}` }} />`
            : html`<${Counter} to=${s.pipeline.reduce((a, b) => a + b.value, 0)} decimals=${1} prefix="€" suffix="m" delay=${36} dur=${60} style=${{ marginTop: 8, font: `600 64px/1 ${HEAD}` }} />`}`} />
        <div style=${{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr", gap: 8, width: 420 }}>
          ${s.pipeline.map((x, i) => html`<${Fade} key=${i} delay=${60 + i * 6} y=${10} style=${{ display: "flex", alignItems: "center", gap: 12, font: `400 19px/1.3 ${BODY}` }}>
            <i style=${{ width: 14, height: 14, borderRadius: 4, background: cols[i % cols.length], flexShrink: 0 }} />
            <span style=${{ flex: 1 }}>${x.label}</span><span style=${{ font: `600 20px/1 ${HEAD}` }}>${s.pipelineUnit ? `${x.value}${s.pipelineUnit}` : `€${x.value}m`}</span>
          <//>`)}
        </div>
      </div>
      <div style=${{ position: "absolute", right: 0, top: 200, width: 520, display: "flex", flexDirection: "column", gap: 18 }}>
        <${Label} style=${{ color: C.green }}>${s.accountsLabel}<//>
        ${(s.accounts || []).map((a, i) => html`<${Pop} key=${i} delay=${50 + i * 10} style=${{ ...glass, padding: "20px 26px" }}>
          <div style=${{ font: `600 28px/1.15 ${HEAD}` }}>${a.name}</div>
          <div style=${{ marginTop: 8, font: `400 19px/1.4 ${BODY}`, color: muted }}>${a.text}</div>
        <//>`)}
      </div>
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, bottom: 190 }}><${Label}>${s.tickerLabel}<//></div>
    <${Ticker} items=${s.ticker || []} delay=${70} bottom=${110} />
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 15. merdiven: buyume basamaklari ----------
function CStairs({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const steps = s.steps || [];
  const max = Math.max(...steps.map((x) => x.value), 1);
  const bw = 230, gap = 26, ground = 780, maxH = 400, x0 = 120;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
    </div>
    ${steps.map((st, i) => {
      const p = spring({ frame: frame - 20 - i * 12, fps: FPS, config: { damping: 16, stiffness: 60, mass: 1.2 } });
      const h = (st.value / max) * maxH * p;
      const x = x0 + i * (bw + gap);
      const last = i === steps.length - 1;
      return html`<div key=${i} style=${{ position: "absolute", left: x, top: ground - h, width: bw, height: h }}>
        <div style=${{ position: "absolute", inset: 0, borderRadius: "14px 14px 0 0", background: last ? `linear-gradient(180deg, rgba(0,228,135,.55), rgba(0,228,135,.05))` : "linear-gradient(180deg, rgba(255,255,255,.22), rgba(255,255,255,.03))",
          border: `1px solid ${last ? C.green : "rgba(255,255,255,.2)"}`, borderBottom: "none", boxShadow: last ? `0 0 60px rgba(0,228,135,.3)` : "none" }} />
        <div style=${{ position: "absolute", left: 0, right: 0, top: 22, textAlign: "center" }}>
          <${Counter} to=${st.value} decimals=${2} prefix="€" suffix="m" delay=${24 + i * 12} style=${{ font: `600 38px/1 ${HEAD}` }} />
          <div style=${{ marginTop: 10, font: `500 19px/1 ${BODY}`, color: C.amber }}>IGM ${st.igm}%</div>
        </div>
        <div style=${{ position: "absolute", left: 0, right: 0, top: "100%", marginTop: 14, textAlign: "center", font: `500 22px/1.2 ${BODY}`, color: muted }}>${st.label}</div>
        ${st.growth && html`<div style=${{ position: "absolute", top: -54, textAlign: "center",
            // buyumede rozet iki basamak arasinda; dususte basamagin kendi ustunde (onceki basamagin ustune binmesin)
            ...(i > 0 && st.value < steps[i - 1].value ? { left: 0, right: 0 } : { left: -gap / 2 - 60, width: 120 }) }}><${Badge} text=${st.growth} delay=${50 + i * 12} color=${/^[−-]/.test(st.growth) ? RED : C.green} /></div>`}
      </div>`;
    })}
    <div style=${{ position: "absolute", left: 100, width: 3 * (bw + gap) + 20, top: ground, height: 2, background: "rgba(255,255,255,.35)" }} />
    <div style=${{ position: "absolute", left: 960, right: 120, top: 300, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
      <${Label} style=${{ gridColumn: "1 / -1" }}>${s.factsLabel}<//>
      ${(s.facts || []).map((f, i) => html`<${Pop} key=${i} delay=${50 + i * 8} style=${{ ...glass, padding: "22px 26px" }}>
        <${Num} n=${f} delay=${54 + i * 8} dur=${60} style=${{ font: `600 52px/1 ${HEAD}`, ...gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) }} />
        <div style=${{ marginTop: 10, font: `400 19px/1.35 ${BODY}`, color: muted }}>${f.label}</div>
      <//>`)}
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, bottom: 190 }}><${Label}>${s.tickerLabel}<//></div>
    <${Ticker} items=${s.ticker || []} delay=${70} bottom=${110} />
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 16. portfoy baloncuklari + proje listesi ----------
function CBubbles({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const items = s.items || [];
  const max = Math.max(...items.flatMap((x) => [x.from, x.to]), 1);
  const t = interpolate(frame, [40, 110], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  // s.mix varsa baloncuklar tek sirada kuculur, alta urun grubu ozeti gelir
  const one = !!s.mix, R = one ? 62 : 95, step = one ? 920 / Math.max(items.length, 1) : 310;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1500} />
    </div>
    <div style=${{ position: "absolute", left: 120, top: 280, width: 920, height: 600 }}>
      <div style=${{ position: "absolute", right: 0, top: -40, font: `600 46px/1 ${HEAD}`, color: "rgba(255,255,255,.2)" }}>${t < 0.5 ? s.fromLabel : s.toLabel}</div>
      ${items.map((it, i) => {
        const col = one ? i : i % 3, row = one ? 0 : Math.floor(i / 3);
        const cx = one ? step / 2 + col * step : 150 + col * 310, cy = one ? 100 : 150 + row * 290;
        // en kucuk baloncuk da gorunur kalsin (orn. €39k vs €3.5m)
        const rMin = one ? 24 : 30;
        const r0 = Math.max(Math.sqrt(it.from / max) * R, rMin), r1 = Math.max(Math.sqrt(it.to / max) * R, rMin);
        const app = useSpring(14 + i * 6, { damping: 13, stiffness: 120 });
        const r = (r0 + (r1 - r0) * t) * app;
        const neg = it.to < it.from;
        const col2 = neg ? RED : it.to / it.from > 2 ? C.amber : C.green;
        return html`<div key=${i}>
          <div style=${{ position: "absolute", left: cx - r0, top: cy - r0, width: r0 * 2, height: r0 * 2, borderRadius: "50%", border: "2px dashed rgba(255,255,255,.3)", opacity: app }} />
          <div style=${{ position: "absolute", left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: "50%",
            background: `radial-gradient(circle at 35% 30%, ${col2}cc, ${col2}33 70%)`, boxShadow: `0 0 ${40 * t}px ${col2}66` }} />
          <div style=${{ position: "absolute", left: cx - (one ? step / 2 : 140), top: cy + R + 12, width: one ? step : 280, textAlign: "center" }}>
            <div style=${{ font: `600 ${one ? 21 : 24}px/1.15 ${HEAD}` }}>${it.label}</div>
            <div style=${{ marginTop: 4, font: `400 18px/1.3 ${BODY}`, color: muted }}>€${fmt(it.from + (it.to - it.from) * t)}k</div>
          </div>
          <div style=${{ position: "absolute", left: cx - 80, top: cy - 18, width: 160, textAlign: "center", font: `700 28px/1 ${HEAD}`, opacity: t, textShadow: "0 2px 12px rgba(0,0,0,.6)" }}>${it.growth}</div>
        </div>`;
      })}
    </div>
    ${one && html`<div style=${{ position: "absolute", left: 120, top: 590, width: 920 }}>
      <${Label}>${s.mixLabel}<//>
      <div style=${{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 28px" }}>
        ${s.mix.map((m, i) => {
          const neg = /^[−-]/.test(m.growth);
          const col = neg ? RED : C.green;
          return html`<${Pop} key=${i} delay=${60 + i * 5} style=${{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "10px 16px", borderRadius: 12,
            background: `${col}12`, border: `1px solid ${col}44` }}>
            <span style=${{ font: `500 20px/1.2 ${HEAD}` }}>${m.label}<span style=${{ marginLeft: 10, font: `400 16px/1 ${BODY}`, color: muted }}>${m.value}</span></span>
            <span style=${{ font: `600 22px/1 ${HEAD}`, color: col }}>${m.growth}</span>
          <//>`;
        })}
      </div>
      ${s.mixNote && html`<div style=${{ marginTop: 12, font: `400 18px/1.35 ${BODY}`, color: muted }}>${s.mixNote}</div>`}
      ${s.note && html`<${Fade} delay=${90} style=${{ marginTop: 14, padding: "12px 20px", borderRadius: 14, border: `1px solid ${C.amber}55`,
        background: "rgba(255,181,71,.07)", font: `400 19px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
    </div>`}
    <div style=${{ position: "absolute", right: 120, top: 270, width: 600 }}>
      <div style=${{ display: "flex", gap: 20 }}>
        ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${30 + i * 8} style=${{ ...glass, flex: 1, padding: "18px 22px" }}>
          <${Num} n=${k} delay=${34 + i * 8} style=${{ font: `600 40px/1 ${HEAD}`, color: i ? "#fff" : C.green }} />
          <div style=${{ marginTop: 6, font: `400 17px/1.3 ${BODY}`, color: muted }}>${k.label}</div>
        <//>`)}
      </div>
      <${Label} style=${{ marginTop: 28 }}>${s.projectsLabel}<//>
      ${(s.projects || []).map((pr, i) => {
        const p = useT(60 + i * 8, 40);
        return html`<div key=${i} style=${{ marginTop: 14, opacity: Math.min(1, p * 2) }}>
          <div style=${{ display: "flex", justifyContent: "space-between", font: `500 21px/1.25 ${HEAD}` }}>
            <span>${pr.name}</span><span style=${{ color: C.green }}>${pr.value}</span>
          </div>
          <div style=${{ marginTop: 7, height: 10, borderRadius: 5, background: "rgba(255,255,255,.07)" }}>
            <div style=${{ height: "100%", width: `${(pr.share ?? pr.conversion) * p}%`, borderRadius: 5, background: `linear-gradient(90deg, ${C.teal}, ${C.green})` }} />
          </div>
          <div style=${{ marginTop: 4, font: `400 16px/1.2 ${BODY}`, color: muted }}>${pr.segment} · ${pr.note || `${Math.round(pr.conversion * p)}% expected conversion`}</div>
        </div>`;
      })}
    </div>
    ${s.note && !one && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 120, top: 680, width: 920, padding: "16px 24px", borderRadius: 14, border: `1px solid ${C.amber}55`,
      background: "rgba(255,181,71,.07)", font: `400 21px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 17. risk isi haritasi ----------
function CHeat({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const cols = s.columns || [];
  const rows = s.rows || [];
  const LW = cols.length > 4 ? 270 : 330, CW = (1680 - LW - 14 * cols.length) / cols.length, RH = 76;
  const colors = ["rgba(255,255,255,.04)", "rgba(30,203,208,.22)", "rgba(255,181,71,.32)", "rgba(255,107,107,.42)"];
  const edges = ["rgba(255,255,255,.08)", C.teal, C.amber, RED];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1500} />
    </div>
    <div style=${{ position: "absolute", left: 120, top: 248, width: 1680 }}>
      <div style=${{ display: "flex", gap: 14, marginLeft: LW + 14 }}>
        ${cols.map((c, i) => html`<${Fade} key=${i} delay=${8 + i * 4} y=${10} style=${{ width: CW, font: `600 22px/1.2 ${HEAD}`, textAlign: "center" }}>${c}<//>`)}
      </div>
      ${rows.map((r, ri) => html`<div key=${ri} style=${{ display: "flex", gap: 14, marginTop: 12 }}>
        <${Fade} delay=${12 + ri * 4} y=${0} style=${{ width: LW, height: RH, display: "flex", alignItems: "center", font: `500 24px/1.2 ${HEAD}` }}>${r.label}<//>
        ${r.cells.map((cell, ci) => {
          const d = 20 + (ri + ci) * 5;
          const on = interpolate(frame, [d, d + 3, d + 5, d + 9], [0, 1, 0.5, 1], clamp);
          const lvl = cell[0];
          const pulse = lvl === 3 ? 0.88 + 0.12 * Math.sin(frame / 10 + ri + ci) : 1;
          return html`<div key=${ci} style=${{ width: CW, height: RH, borderRadius: 14, padding: "0 18px", display: "flex", alignItems: "center", gap: 12,
              background: colors[lvl], border: `1px solid ${edges[lvl]}`, opacity: on * pulse,
              boxShadow: lvl === 3 ? `inset 0 0 30px rgba(255,107,107,.25)` : "none" }}>
            <span style=${{ display: "flex", gap: 4, flexShrink: 0 }}>${[1, 2, 3].map((k) => html`<i key=${k} style=${{ width: 8, height: 22, borderRadius: 3, background: k <= lvl ? edges[lvl] : "rgba(255,255,255,.12)" }} />`)}</span>
            <span style=${{ font: `400 18px/1.25 ${BODY}`, color: "rgba(255,255,255,.88)" }}>${cell[1]}</span>
          </div>`;
        })}
      </div>`)}
      <${Fade} delay=${70} style=${{ marginTop: 22, display: "flex", gap: 30, font: `400 18px/1 ${BODY}`, color: muted }}>
        ${(s.legend || []).map((l, i) => html`<span key=${i} style=${{ display: "flex", alignItems: "center", gap: 10 }}><i style=${{ width: 16, height: 16, borderRadius: 4, background: colors[i + 1], border: `1px solid ${edges[i + 1]}` }} />${l}</span>`)}
        <span style=${{ marginLeft: "auto" }}>${s.note}</span>
      <//>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 18. 2027 oncelikleri: isik sutunlari ----------
function CPriorities({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const pr = s.items || [];
  const asks = s.asks || [];
  const many = pr.length > 5;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${62} max=${1500} />
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, top: 270, height: s.big && !asks.length ? 660 : 470, display: "grid", gridTemplateColumns: s.cols ? s.cols.map((w) => `${w}fr`).join(" ") : `repeat(${pr.length}, 1fr)`, gap: s.big ? 30 : 22 }}>
      ${pr.map((p, i) => {
        const rise = spring({ frame: frame - 14 - i * 9, fps: FPS, config: { damping: 18, stiffness: 70 } });
        const beam = 0.6 + 0.4 * Math.sin(frame / 15 + i);
        return html`<div key=${i} style=${{ position: "relative", height: "100%" }}>
          <div style=${{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${rise * 100}%`, borderRadius: 22, overflow: "hidden",
            background: "linear-gradient(0deg, rgba(0,228,135,.22), rgba(0,228,135,.02) 70%)", border: "1px solid rgba(0,228,135,.3)" }}>
            <div style=${{ position: "absolute", left: "50%", bottom: 0, width: 4, height: "100%", transform: "translateX(-50%)",
              background: `linear-gradient(0deg, ${C.green}, transparent)`, opacity: 0.35 * beam }} />
          </div>
          <div style=${{ position: "absolute", left: s.big ? 36 : many ? 18 : 24, right: s.big ? 32 : many ? 18 : 24, top: s.big ? 30 : 26, opacity: interpolate(rise, [0.6, 1], [0, 1], clamp) }}>
            <div style=${{ font: `600 56px/1 ${HEAD}`, ...gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) }}>${String(i + 1).padStart(2, "0")}</div>
            <div style=${{ marginTop: 14, font: `600 ${s.big ? 38 : many ? 25 : 29}px/1.12 ${HEAD}`, letterSpacing: "-0.02em" }}>${p.title}</div>
            ${p.sub && html`<div style=${{ marginTop: 10, font: `500 22px/1.35 ${BODY}`, color: C.green }}>${p.sub}</div>`}
            ${(p.points || []).map((x, k) => x.head ? html`<div key=${k} style=${{ marginTop: p.snug ? 15 : k ? 24 : 20, paddingTop: p.snug ? 11 : 14, borderTop: "1px solid rgba(0,228,135,.35)", display: "flex", alignItems: "baseline", gap: 12 }}>
              <span style=${{ flex: 1, font: `600 28px/1.15 ${HEAD}` }}>${x.head}</span><span style=${{ font: `600 32px/1 ${HEAD}`, color: x.color || C.green }}>${x.value}</span></div>` : html`<div key=${k} style=${{ marginTop: p.dense ? 10 : s.big ? (asks.length ? 11 : 18) : many ? 9 : 12, font: `400 ${p.dense ? 22 : s.big ? (asks.length ? 21 : 23) : many ? 17 : 19}px/${p.dense ? 1.3 : 1.4} ${BODY}`, color: s.big ? "rgba(255,255,255,.88)" : "rgba(255,255,255,.75)", display: "flex", gap: 10 }}>
              <span style=${{ color: C.green }}>›</span>${Array.isArray(x) ? html`<span style=${{ flex: 1 }}>${x[0]}</span><span style=${{ width: p.ownerW || 100, textAlign: p.ownerRight ? "right" : "left", flexShrink: 0, font: `600 ${p.dense ? 21 : 22}px/1.3 ${HEAD}`, color: C.teal }}>${x[1]}</span>` : html`<span>${x}</span>`}</div>`)}
          </div>
        </div>`;
      })}
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, top: 770 }}>
      <${Label} style=${{ color: C.amber }}>${s.asksLabel}<//>
      <div style=${{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 12 }}>
        ${asks.map((a, i) => html`<${Pop} key=${i} delay=${80 + i * 5} y=${14} style=${{ padding: "11px 20px", borderRadius: 999, border: `1px solid ${C.amber}66`, background: "rgba(255,181,71,.08)", font: `500 19px/1.2 ${BODY}` }}>${a}<//>`)}
      </div>
    </div>
    ${s.source && html`<${Fade} delay=${80} style=${{ position: "absolute", left: 120, right: 120, top: 942, font: `400 17px/1.3 ${BODY}`, color: "rgba(255,255,255,.65)" }}>${s.source}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 19. kartlar: firsatlar, riskler, planlar (buyuk rakam + maddeler) ----------
// Kart: { tag, value: {value, decimals, prefix, suffix} veya "metin", label, points: [...], color }
function CCards({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const cards = s.cards || [];
  const cols = s.columns || Math.min(cards.length, 3);
  // az kart varsa yazilar buyur, kartlar bos kalmasin
  const z0 = cards.length <= 2 ? 1.4 : cards.length <= 4 ? 1.18 : 1;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, right: 0, top: 200, bottom: s.note ? 56 : 0, display: "grid", gridTemplateColumns: s.widths ? s.widths.map((w) => w + "fr").join(" ") : `repeat(${cols}, 1fr)`, gridAutoRows: "1fr", gap: 22 }}>
        ${cards.map((c, i) => {
          const col = c.color || C.green, z = z0 * (c.scale || 1);
          const d = 18 + i * 8;
          const sweep = interpolate(frame - d, [6, 40], [0, 1], ease);
          return html`<${Pop} key=${i} delay=${d} style=${{ ...glass, ...(c.small ? { alignSelf: "center", height: c.small } : {}), position: "relative", overflow: "hidden", padding: `${24 * z}px ${28 * z}px`, display: "flex", flexDirection: "column", justifyContent: z > 1 && !s.alignTop ? "center" : "flex-start" }}>
            <div style=${{ position: "absolute", left: 0, top: 0, height: 3, width: `${sweep * 100}%`, background: `linear-gradient(90deg, transparent, ${col})`, boxShadow: `0 0 18px ${col}` }} />
            ${c.tag && html`<${Label} style=${{ color: col, fontSize: 19 * z }}>${c.tag}<//>`}
            ${c.value != null && (typeof c.value === "object"
              ? html`<${Num} n=${c.value} delay=${d + 6} style=${{ marginTop: 12 * z, font: `600 ${50 * z}px/1 ${HEAD}`, letterSpacing: "-0.03em", color: "#fff" }} />`
              : html`<div style=${{ marginTop: 12 * z, font: `600 ${46 * z}px/1 ${HEAD}`, letterSpacing: "-0.03em" }}>${c.value}</div>`)}
            ${c.label && html`<div style=${{ marginTop: c.tag || c.value != null ? 10 * z : 4, font: `600 ${(s.labelSize || 24) * z}px/1.15 ${HEAD}`, color: s.labelColor ? col : "#fff" }}>${c.label}</div>`}
            ${(c.points || []).map((p, k) => html`<div key=${k} style=${{ marginTop: 12 * z, display: "flex", gap: 10, font: `400 ${19 * z}px/1.4 ${BODY}`, color: "rgba(255,255,255,.8)", opacity: useT(d + 14 + k * 4, 16) }}>
              <span style=${{ color: col, flexShrink: 0 }}>›</span>${p && p.hl ? html`<span style=${{ fontWeight: 600, color: "#fff", textDecoration: "underline", textDecorationColor: col, textDecorationThickness: 2, textUnderlineOffset: 5 }}>${p.text}</span>` : html`<span>${p}</span>`}</div>`)}
            ${[...(c.does || []).map((t) => ["✓", C.green, t]), ...(c.stops || []).map((t) => ["✕", RED, t])].map(([m, mc, t], k) => html`<div key=${"d" + k} style=${{ marginTop: 14, display: "flex", gap: 12, font: `400 20px/1.35 ${BODY}`, color: m === "✓" ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.72)", opacity: useT(d + 14 + k * 8, 16) }}>
              <span style=${{ flexShrink: 0, width: 26, height: 26, marginTop: 1, borderRadius: "50%", display: "grid", placeItems: "center", font: `700 15px/1 ${BODY}`, color: mc, background: `${mc}22`, border: `1px solid ${mc}77` }}>${m}</span><span>${t}</span></div>`)}
            ${c.foot && html`<div style=${{ marginTop: "auto", paddingTop: 14, borderTop: "1px solid rgba(255,255,255,.12)", display: "flex", alignItems: "center", gap: 10, font: `600 18px/1 ${HEAD}`, letterSpacing: ".12em", textTransform: "uppercase", color: col }}><i style=${{ width: 8, height: 8, borderRadius: "50%", background: col, boxShadow: `0 0 10px ${col}` }} />${c.foot}</div>`}
          <//>`;
        })}
      </div>
      ${s.note && html`<${Fade} delay=${70} style=${{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 22px", borderRadius: 14, border: `1px solid ${C.amber}55`,
        background: "rgba(255,181,71,.07)", font: `500 20px/1.35 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Takeaway"} · </span>${s.note}<//>`}
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 20. fiyat farki dagilimi: kac urun ne kadar pahali ----------
function CGap({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const buckets = s.buckets || [];
  const maxN = Math.max(...buckets.map((b) => b.items.length), 1);
  const rowH = 104, top = 300, BW = 300;
  const cols = [C.amber, "#FF9A57", RED, "#FF4D6D", "#FF2E63"];
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1600} />
      ${s.sub && html`<${Fade} delay=${10} style=${{ marginTop: 14, font: `400 22px/1.4 ${BODY}`, color: muted }}>${s.sub}<//>`}
    </div>
    <div style=${{ position: "absolute", left: 120, top, width: 1180 }}>
      ${buckets.map((b, i) => {
        const col = b.color || cols[Math.min(i, cols.length - 1)];
        const p = spring({ frame: frame - 18 - i * 8, fps: FPS, config: { damping: 15, stiffness: 90 } });
        const n = b.items.length;
        return html`<div key=${i} style=${{ position: "absolute", left: 0, right: 0, top: i * rowH, height: rowH - 16, display: "flex", alignItems: "center", gap: 22, opacity: useT(12 + i * 8, 16) }}>
          <div style=${{ width: 170, textAlign: "right", font: `600 30px/1 ${HEAD}`, color: col }}>${b.label}</div>
          <div style=${{ position: "relative", width: BW, height: 54 }}>
            <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: (n / maxN) * BW * Math.min(1, p), borderRadius: 12,
              background: `linear-gradient(90deg, ${col}33, ${col})`, boxShadow: `0 0 26px ${col}55` }} />
            <div style=${{ position: "absolute", left: (n / maxN) * BW * Math.min(1, p) + 14, top: "50%", transform: "translateY(-50%)", whiteSpace: "nowrap" }}>
              <span style=${{ font: `600 40px/1 ${HEAD}` }}>${n}</span><span style=${{ marginLeft: 8, font: `400 18px/1 ${BODY}`, color: muted }}>SKUs</span>
            </div>
          </div>
          <div style=${{ flex: 1, marginLeft: 130, display: "flex", flexWrap: "wrap", gap: 8 }}>
            ${b.items.map((it, k) => html`<span key=${k} style=${{ padding: "6px 12px", borderRadius: 999, border: `1px solid ${col}66`, background: `${col}14`,
              font: `500 16px/1 ${BODY}`, whiteSpace: "nowrap", opacity: useT(30 + i * 8 + k * 2, 12) }}>${it}</span>`)}
          </div>
        </div>`;
      })}
    </div>
    <div style=${{ position: "absolute", right: 120, top: 300, width: 380, display: "flex", flexDirection: "column", gap: 18 }}>
      ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${70 + i * 10} style=${{ ...glass, padding: "20px 26px" }}>
        <${Num} n=${k} delay=${74 + i * 10} style=${{ font: `600 56px/1 ${HEAD}`, letterSpacing: "-0.03em", color: RED }} />
        <div style=${{ marginTop: 8, font: `400 19px/1.35 ${BODY}`, color: muted }}>${k.label}</div>
      <//>`)}
    </div>
    ${s.punch && html`<${Pop} delay=${120} style=${{ position: "absolute", left: 120, right: 120, bottom: 120, padding: "18px 28px", borderRadius: 18,
      border: `1px solid ${RED}88`, background: "rgba(255,107,107,.10)", font: `600 28px/1.3 ${HEAD}` }}>${s.punch}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 21. bolge ekonomisi: Turkiye makas + diger ulkeler ----------
// Ana bolge karti: etiket, baslik, iki cubuk (maliyet vs kur), fark cumlesi, KPI'lar, maddeler.
// w = kart genisligi; cubuk alani buna gore kucelir, yuzde etiketi kartin icinde kalir. Negatif deger desteklenir.
function RegionMain({ m, x, w, delay = 12 }) {
  const frame = useCurrentFrame();
  const bars = m.bars || [];
  const bmax = Math.max(...bars.map((b) => Math.abs(b.value)), 1);
  const col0 = m.color || RED;
  const BW = Math.max(220, w - 72 - 238 - 150);
  return html`<${Pop} delay=${delay} style=${{ ...glass, position: "absolute", left: x, top: 250, width: w, bottom: 150, padding: "28px 36px", borderColor: `${col0}66`, boxSizing: "border-box" }}>
    <${Label} style=${{ color: col0 }}>${m.tag}<//>
    <div style=${{ marginTop: 8, font: `600 34px/1.2 ${HEAD}` }}>${m.headline}</div>
    <div style=${{ marginTop: 26, display: "flex", flexDirection: "column", gap: 16 }}>
      ${bars.map((b, i) => {
        const p = Math.min(1, spring({ frame: frame - delay - 18 - i * 14, fps: FPS, config: { damping: 16, stiffness: 70 } }));
        const col = b.color || (i === 0 ? col0 : C.teal);
        const bw = (Math.abs(b.value) / bmax) * BW * p;
        if (b.inner) {
          const iw = (Math.abs(b.inner.value) / bmax) * BW * p;
          return html`<div key=${i} style=${{ display: "flex", alignItems: "center", gap: 18 }}>
            <span style=${{ width: 220, flexShrink: 0, font: `500 19px/1.25 ${BODY}`, color: muted }}>${b.label}</span>
            <div style=${{ position: "relative", width: BW, height: 64 }}>
              <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: bw, borderRadius: 12, boxSizing: "border-box",
                background: `${col}38`, border: `2px solid ${col}`, boxShadow: `0 0 24px ${col}44` }} />
              <div style=${{ position: "absolute", left: 8, top: 10, bottom: 10, width: Math.max(0, iw - 8), borderRadius: 8, background: `linear-gradient(90deg, ${col}99, ${col})`, overflow: "hidden" }}>
                <span style=${{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", font: `600 22px/1 ${HEAD}`, color: "#fff", whiteSpace: "nowrap", textShadow: "0 1px 6px rgba(0,0,0,.55)" }}>${b.inner.label} +${fmt(Math.abs(b.inner.value) * p, 1)}%</span>
              </div>
              <div style=${{ position: "absolute", left: bw + 12, top: "50%", transform: "translateY(-50%)", whiteSpace: "nowrap" }}>
                <div style=${{ font: `600 17px/1 ${HEAD}`, letterSpacing: ".06em", color: muted }}>${b.name}</div>
                <div style=${{ marginTop: 5, font: `600 32px/1 ${HEAD}`, color: col }}>+${fmt(Math.abs(b.value) * p, 1)}%</div>
              </div>
            </div>
          </div>`;
        }
        return html`<div key=${i} style=${{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style=${{ width: 220, flexShrink: 0, font: `500 19px/1.25 ${BODY}`, color: muted }}>${b.label}</span>
          <div style=${{ position: "relative", width: BW, height: 44 }}>
            <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: bw, borderRadius: 10,
              background: `linear-gradient(90deg, ${col}33, ${col})`, boxShadow: `0 0 24px ${col}55` }} />
            <span style=${{ position: "absolute", left: bw + 12, top: "50%", transform: "translateY(-50%)", font: `600 32px/1 ${HEAD}`, color: col, whiteSpace: "nowrap" }}>${b.value < 0 ? "−" : "+"}${fmt(Math.abs(b.value) * p, 1)}%</span>
          </div>
        </div>`;
      })}
      ${m.gap && html`<${Fade} delay=${delay + 58} style=${{ marginLeft: 238, font: `600 22px/1.3 ${HEAD}`, color: m.gapColor || C.amber }}>${m.gap}<//>`}
    </div>
    <div style=${{ marginTop: 26, display: "grid", gridTemplateColumns: `repeat(${(m.kpis || []).length}, 1fr)`, gap: 18 }}>
      ${(m.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${delay + 48 + i * 8}>
        <${Num} n=${k} delay=${delay + 52 + i * 8} style=${{ font: `600 44px/1 ${HEAD}`, letterSpacing: "-0.03em", color: "#fff" }} />
        <div style=${{ marginTop: 6, font: `400 17px/1.3 ${BODY}`, color: muted }}>${k.label}</div>
      <//>`)}
    </div>
    <div style=${{ marginTop: 22, display: "flex", flexDirection: "column", gap: 8 }}>
      ${(m.points || []).map((pt, i) => html`<div key=${i} style=${{ display: "flex", gap: 12, font: `400 20px/1.35 ${BODY}`, opacity: useT(delay + 68 + i * 6, 14) }}>
        <span style=${{ color: col0 }}>›</span><span>${pt}</span></div>`)}
    </div>
  <//>`;
}
// s.main + s.others (eski duzen: buyuk kart + sagda kucuk kartlar) veya s.mains (esit genislikte yan yana ana kartlar)
function CRegion({ s, meta, index, total }) {
  const mains = s.mains || null;
  const g = 30, n = mains ? mains.length : 1, w = mains ? (1680 - g * (n - 1)) / n : 900;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1600} />
    </div>
    ${(mains || [s.main || {}]).map((m, i) => html`<${RegionMain} key=${i} m=${m} x=${120 + i * (w + g)} w=${w} delay=${12 + i * 14} />`)}
    ${!mains && html`<div style=${{ position: "absolute", left: 1050, right: 120, top: 250, bottom: 150, display: "flex", flexDirection: "column", gap: 16 }}>
      ${(s.others || []).map((o, i) => html`<${Pop} key=${i} delay=${30 + i * 10} style=${{ ...glass, flex: 1, padding: "18px 26px" }}>
        <div style=${{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <${Label} style=${{ color: o.color || C.amber }}>${o.tag}<//>
          <span style=${{ font: `600 30px/1 ${HEAD}`, color: o.color || C.amber }}>${o.value}</span>
        </div>
        ${o.valueLabel && html`<div style=${{ textAlign: "right", marginTop: 2, font: `400 15px/1.2 ${BODY}`, color: muted }}>${o.valueLabel}</div>`}
        ${(o.points || []).map((pt, k) => html`<div key=${k} style=${{ marginTop: 6, display: "flex", gap: 10, font: `400 18px/1.32 ${BODY}` }}>
          <span style=${{ color: o.color || C.amber }}>›</span><span>${pt}</span></div>`)}
      <//>`)}
    </div>`}
    ${s.source && html`<div style=${{ position: "absolute", left: 120, right: 120, bottom: 112, font: `400 14px/1.3 ${BODY}`, color: "rgba(255,255,255,.4)" }}>${s.source}</div>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 22. organizasyon semasi: kalan / ayrilan roller ----------
function COrg({ s, meta, index, total }) {
  const cols = s.columns || [];
  const all = cols.flat();
  const leave = all.filter((r) => r.status === "leave").length;
  const PINK = "#FF7AC8";
  const core = all.filter((r) => r.status !== "leave" && !r.contractor).length + (s.leader ? 1 : 0);
  const colOf = (r) => (r.maternity ? PINK : r.status === "leave" ? C.amber : r.contractor ? "#8B9CFF" : C.green);
  let k = 0;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${54} max=${1200} />
    </div>
    <${Fade} delay=${8} style=${{ position: "absolute", right: 120, top: 120, display: "flex", gap: 16, font: `500 17px/1 ${BODY}` }}>
      ${[["Stays", C.green, false], ["Contractor, stays", "#8B9CFF", false], ["Leaves", C.amber, false], ["On maternity leave", PINK, true]].map(([t, c, dash], i) => html`<span key=${i}
        style=${{ padding: "8px 14px", borderRadius: 999, border: `1.5px ${dash ? "dashed" : "solid"} ${c}`, color: c }}>${t}</span>`)}
    <//>
    ${s.leader && html`<${Pop} delay=${10} style=${{ position: "absolute", left: 120, top: 250, width: 980, height: 90, borderRadius: 16, border: `1.5px solid ${C.green}`,
      background: "rgba(0,228,135,.10)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style=${{ font: `600 15px/1 ${HEAD}`, letterSpacing: ".16em", color: C.green, textTransform: "uppercase" }}>${s.leader.role}</div>
      <div style=${{ marginTop: 8, font: `600 30px/1 ${HEAD}` }}>${s.leader.name}</div>
    <//>`}
    ${s.global && html`<${Pop} delay=${14} style=${{ ...glass, position: "absolute", left: 1124, right: 120, top: 250, height: 90, borderRadius: 16, padding: "14px 20px", font: `400 16px/1.4 ${BODY}`, color: muted }}>
      <b style=${{ color: "#fff" }}>Global functions stay</b> · ${s.global}<//>`}
    <div style=${{ position: "absolute", left: 120, right: 120, top: 362, display: "grid", gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 14 }}>
      ${cols.map((col, ci) => html`<div key=${ci} style=${{ display: "flex", flexDirection: "column", gap: 10 }}>
        ${col.map((r, ri) => {
          const c = colOf(r);
          return html`<${Pop} key=${ri} delay=${18 + (k++) * 2} style=${{ borderRadius: 12, padding: "9px 12px", border: `1.5px ${r.maternity ? "dashed" : "solid"} ${c}`,
            background: r.maternity ? "rgba(255,122,200,.10)" : r.status === "leave" ? "rgba(255,181,71,.07)" : r.contractor ? "rgba(139,156,255,.12)" : "rgba(0,228,135,.10)" }}>
            <div style=${{ font: `600 16px/1.2 ${HEAD}` }}>${r.role}</div>
            <div style=${{ marginTop: 3, font: `400 15px/1.2 ${BODY}`, color: c }}>${r.name}</div>
          <//>`;
        })}
      </div>`)}
    </div>
    ${s.note && html`<${Fade} delay=${80} style=${{ position: "absolute", left: 120, bottom: 120, width: 1000, padding: "12px 20px", borderRadius: 14, border: `1px solid ${PINK}66`,
      background: "rgba(255,122,200,.07)", font: `400 18px/1.4 ${BODY}` }}><span style=${{ color: PINK, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
    <${Pop} delay=${60} style=${{ position: "absolute", right: 120, bottom: 120, textAlign: "right" }}>
      <span style=${{ font: `700 72px/1 ${HEAD}`, color: C.amber }}>${leave}</span>
      <span style=${{ marginLeft: 12, font: `400 22px/1.3 ${BODY}`, color: muted }}>roles leave · a core of ${core} stays to close down</span>
    <//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 11b. iki ulke yan yana: s.sides [{name, color, big, sub, items:[{title, value, text, need, bar}], foot}] ----------
function CDuo({ s, meta, index, total }) {
  const g = 56, w = (1680 - g) / 2, top = 252, H = 704, rm = !!s.roomy;
  const maxBar = Math.max(...s.sides.flatMap((h) => h.items.map((i) => i.bar || 0)), 0.001);
  const grow = useT(36, 60);
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${54} max=${1640} /></div>
    <div style=${{ position: "absolute", left: 959, top: top + 10, width: 2, height: H * useT(10, 50), background: "linear-gradient(180deg, transparent, rgba(255,255,255,.22), transparent)" }} />
    ${s.sides.map((h, hi) => html`<div key=${hi} style=${{ position: "absolute", left: 120 + hi * (w + g), top, width: w, height: H, display: "flex", flexDirection: "column" }}>
      <${Fade} delay=${8 + hi * 8} style=${{ display: "flex", alignItems: "baseline", gap: 20, height: 62, flexShrink: 0 }}>
        <span style=${{ font: `600 38px/1 ${HEAD}`, color: h.color }}>${h.name}</span>
        ${h.big && html`<span style=${{ font: `600 46px/1 ${HEAD}`, letterSpacing: "-0.03em" }}>${h.big}</span>`}
        ${h.sub && html`<span style=${{ font: `400 20px/1.2 ${BODY}`, color: muted }}>${h.sub}</span>`}
      <//>
      <div style=${{ flex: 1, display: "flex", flexDirection: "column", gap: rm ? 24 : 10, minHeight: 0 }}>
        ${h.items.map((it, i) => html`<${Pop} key=${i} delay=${16 + hi * 8 + i * 6} y=${20} style=${{ ...glass, borderRadius: 16, borderLeft: `4px solid ${h.color}`, flex: 1, maxHeight: rm ? 290 : 156, padding: rm ? "24px 34px" : "10px 22px", display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 0 }}>
          <div style=${{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 18 }}>
            <span style=${{ font: `600 ${rm ? 36 : 25}px/1.15 ${HEAD}` }}>${it.title}</span>
            ${it.value && html`<span style=${{ font: `600 ${rm ? 38 : 28}px/1.1 ${HEAD}`, color: h.color, whiteSpace: "nowrap" }}>${it.value}</span>`}
          </div>
          ${it.bar && html`<div style=${{ marginTop: 9, height: 12, borderRadius: 6, background: "rgba(255,255,255,.07)" }}><div style=${{ width: `${(it.bar / maxBar) * 100 * grow}%`, height: "100%", borderRadius: 6, background: `linear-gradient(90deg, ${h.color}55, ${h.color})`, boxShadow: `0 0 16px ${h.color}66` }} /></div>`}
          ${it.text && html`<div style=${{ marginTop: rm ? 14 : 5, font: `400 ${rm ? 24 : 18}px/1.35 ${BODY}`, color: "rgba(255,255,255,.78)" }}>${it.text}</div>`}
          ${it.need && html`<div style=${{ marginTop: 4, font: `500 18px/1.35 ${BODY}`, color: C.amber }}>Need · ${it.need}</div>`}
        <//>`)}
      </div>
      ${h.foot && html`<${Fade} delay=${80} style=${{ marginTop: 12, flexShrink: 0, font: `400 17px/1.4 ${BODY}`, color: muted }}>${h.foot}<//>`}
    </div>`)}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- gaz slayti: s.lead, s.big [satirlar], s.items [{title, text, color}], s.end ----------
function CRally({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const glow = 0.5 + 0.5 * Math.sin(frame / 18);
  const sweep = interpolate(frame, [40, 120], [-30, 130], clamp);
  return html`<${Frame} dark=${true}>
    <${Beacon} size=${820} x="80%" y="34%" delay=${4} />
    <div style=${pad}>
      <${Kicker} text=${s.kicker} delay=${4} />
      <${Fade} delay=${12} style=${{ marginTop: 34, font: `400 32px/1.35 ${BODY}`, color: "rgba(255,255,255,.82)", maxWidth: 1300 }}>${s.lead}<//>
      <div style=${{ position: "relative", marginTop: 26 }}>
        ${s.big.map((line, i) => html`<div key=${i} style=${{ opacity: useT(24 + i * 22, 20), transform: `translateY(${(1 - useT(24 + i * 22, 24)) * 40}px)`, font: `700 124px/1.02 ${HEAD}`, letterSpacing: "-0.045em",
          ...(i === s.big.length - 1 ? gradText(`linear-gradient(100deg, ${C.green} ${sweep - 40}%, #fff ${sweep}%, ${C.teal} ${sweep + 40}%)`) : { color: "#fff" }) }}>${line}</div>`)}
      </div>
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, top: 640, display: "grid", gridTemplateColumns: `repeat(${s.items.length}, 1fr)`, gap: 24 }}>
      ${s.items.map((it, i) => html`<${Pop} key=${i} delay=${80 + i * 14} style=${{ ...glass, padding: "26px 30px", borderTop: `4px solid ${it.color}`, boxShadow: `0 0 ${20 + 24 * glow}px ${it.color}22`, minHeight: 176, boxSizing: "border-box" }}>
        <div style=${{ font: `600 32px/1.12 ${HEAD}`, color: it.color }}>${it.title}</div>
        <div style=${{ marginTop: 12, font: `400 22px/1.4 ${BODY}`, color: "rgba(255,255,255,.86)" }}>${it.text}</div>
      <//>`)}
    </div>
    <${Fade} delay=${130} style=${{ position: "absolute", left: 120, right: 120, top: 866, textAlign: "center", font: `600 44px/1.1 ${HEAD}` }}>${s.end}<//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- oncelik listesi: s.lead (buyuk cumle), s.items [{title, text}] (onem sirasiyla), s.owner ----------
function CRanked({ s, meta, index, total }) {
  const it = s.items || [], cols = [C.green, C.teal, "#A1ADFF", C.amber, "#8FA3B8"];
  const frame = useCurrentFrame();
  const top = 250, H = 690, gap = 14, w0 = 1000, step = 46;
  const h = (H - gap * (it.length - 1)) / it.length;
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${58} max=${1640} /></div>
    <div style=${{ position: "absolute", left: 120, top: top + 4, width: 560, height: H, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <${Fade} delay=${12} style=${{ font: `500 42px/1.28 ${HEAD}`, letterSpacing: "-0.02em" }}>${s.lead}<//>
      ${s.punch && html`<${Fade} delay=${34} style=${{ marginTop: 34, paddingLeft: 24, borderLeft: `4px solid ${C.green}`, font: `500 27px/1.4 ${BODY}`, color: C.green }}>${s.punch}<//>`}
    </div>
    ${it.map((x, i) => {
      const c = cols[i % cols.length], q = useT(26 + i * 10, 26), first = i === 0;
      const glow = first ? 24 + 16 * Math.sin(frame / 14) : 0;
      return html`<div key=${i} style=${{ ...glass, position: "absolute", left: 740, top: top + i * (h + gap), width: (w0 + 60 - i * step) * q, height: h, boxSizing: "border-box", overflow: "hidden", opacity: q,
        borderRadius: 18, borderLeft: `6px solid ${c}`, background: first ? `linear-gradient(90deg, ${c}44, ${c}0d)` : `linear-gradient(90deg, ${c}22, rgba(10,20,34,.35))`, boxShadow: first ? `0 0 ${glow}px ${c}66` : "none" }}>
        <div style=${{ width: w0 + 60 - i * step, height: "100%", padding: "0 30px", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 30 }}>
          <span style=${{ font: `600 ${first ? 76 : 58}px/1 ${HEAD}`, color: c, width: 62, textAlign: "center", flexShrink: 0 }}>${i + 1}</span>
          <div style=${{ flex: 1, minWidth: 0 }}>
            <div style=${{ font: `600 ${first ? 36 : 30}px/1.12 ${HEAD}` }}>${x.title}</div>
            <div style=${{ marginTop: 7, font: `400 21px/1.35 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${x.text}</div>
          </div>
          ${x.value && html`<div style=${{ flexShrink: 0, textAlign: "right" }}>
            <div style=${{ font: `600 ${first ? 40 : 34}px/1 ${HEAD}`, letterSpacing: "-0.02em", color: c }}>${x.value}</div>
            ${s.valueLabel && html`<div style=${{ marginTop: 6, font: `600 13px/1 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase", color: "rgba(255,255,255,.6)" }}>${s.valueLabel}</div>`}
          </div>`}
        </div>
      </div>`;
    })}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- bolgesel partner modeli: ustte akis s.flow [{tag, title, text, color}], altta harita s.places [{name, lon, lat, title, text, color, side}] ----------
function CPartnerMap({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const flow = s.flow || [], places = s.places || [], facts = s.facts || [];
  const fw = (1680 - 70 * (flow.length - 1)) / flow.length;
  const O = s.org; // org: {role, name, members:[{name, role, color}]} -> solda dikey ekip semasi, harita sagda biraz kucuk
  const X = O ? 650 : 590, Y = O ? 410 : 424, W = O ? 1150 : 1220, H = O ? 500 : 560;
  const proj = projector(s.bounds, W, H);
  const d = (pts) => pts.map(([lo, la], i) => { const q = proj(lo, la); return `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join(" ") + "Z";
  const land = TR_SHAPES.map(d).join(" ");
  const draw = useT(10, 60), fill = useT(30, 30);
  const CW = 316, CH = 96;
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${54} max=${1640} /></div>
    ${flow.map((f, i) => html`<div key=${i}>
      <${Pop} delay=${10 + i * 10} style=${{ ...glass, position: "absolute", left: 120 + i * (fw + 70), top: 240, width: fw, height: 142, boxSizing: "border-box", borderRadius: 18, borderTop: `4px solid ${f.color}`, padding: "16px 26px" }}>
        <div style=${{ font: `600 16px/1 ${HEAD}`, letterSpacing: ".14em", color: f.color, textTransform: "uppercase" }}>${f.tag}</div>
        <div style=${{ marginTop: 10, font: `600 28px/1.1 ${HEAD}` }}>${f.title}</div>
        <div style=${{ marginTop: 8, font: `400 19px/1.35 ${BODY}`, color: "rgba(255,255,255,.8)" }}>${f.text}</div>
      <//>
      ${i < flow.length - 1 && html`<div style=${{ position: "absolute", left: 120 + (i + 1) * fw + i * 70, top: 286, width: 70, textAlign: "center", font: `600 44px/1 ${HEAD}`, color: C.green, opacity: useT(24 + i * 10, 16), transform: `translateX(${4 * Math.sin(frame / 10 + i)}px)` }}>→</div>`}
    </div>`)}
    ${O && (() => {
      const oy = 418, lh = 92, mh = 88, mg = 16, first = oy + lh + 24, n = O.members.length, cy = (i) => first + i * (mh + mg) + mh / 2;
      return html`<div>
        <div style=${{ position: "absolute", left: 152, top: oy + lh, width: 3, height: (cy(n - 1) - oy - lh) * useT(50, 26), background: "rgba(255,255,255,.35)" }} />
        <${Pop} delay=${40} style=${{ position: "absolute", left: 120, top: oy, width: 460, height: lh, boxSizing: "border-box", borderRadius: 16, border: `1.5px solid ${C.green}`, background: "rgba(0,228,135,.10)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style=${{ font: `600 14px/1 ${HEAD}`, letterSpacing: ".16em", color: C.green, textTransform: "uppercase" }}>${O.role}</div>
          <div style=${{ marginTop: 9, font: `600 32px/1 ${HEAD}` }}>${O.name}</div>
        <//>
        ${O.members.map((m, i) => html`<div key=${i}>
          <div style=${{ position: "absolute", left: 152, top: cy(i) - 1, width: 36 * useT(58 + i * 6, 12), height: 3, background: m.color }} />
          <${Pop} delay=${62 + i * 7} y=${16} style=${{ ...glass, position: "absolute", left: 188, top: cy(i) - mh / 2, width: 392, height: mh, boxSizing: "border-box", borderRadius: 14, borderLeft: `4px solid ${m.color}`, padding: "0 22px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style=${{ font: `600 27px/1.1 ${HEAD}` }}>${m.name}</div>
            <div style=${{ marginTop: 6, font: `400 18px/1.2 ${BODY}`, color: "rgba(255,255,255,.78)" }}>${m.role}</div>
          <//>
        </div>`)}
      </div>`; })()}
    ${s.strip && html`<${Fade} delay=${80} style=${{ position: "absolute", left: X, top: 926, width: W, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, whiteSpace: "nowrap" }}>
      <svg width="28" height="28" viewBox="-4 -4 28 28"><path d="M10 -2L22 10L10 22L-2 10Z" fill="rgba(255,255,255,.13)" stroke=${C.green} strokeWidth="2.5" /></svg>
      <span style=${{ font: `600 28px/1 ${HEAD}`, color: C.green }}>${s.strip.value}</span>
      <span style=${{ font: `400 24px/1 ${BODY}`, color: "rgba(255,255,255,.9)" }}>${s.strip.text}</span>
    <//>`}
    <div style=${{ position: "absolute", left: 120, top: 430, width: 430, height: 520, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
      ${facts.map((f, i) => html`<${Pop} key=${i} delay=${50 + i * 10} style=${{ ...glass, borderRadius: 18, padding: "20px 26px" }}>
        <div style=${{ font: `600 46px/1 ${HEAD}`, letterSpacing: "-0.03em", color: C.green }}>${f.value}</div>
        <div style=${{ marginTop: 10, font: `400 20px/1.35 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${f.label}</div>
      <//>`)}
    </div>
    <svg width=${W} height=${H} style=${{ position: "absolute", left: X, top: Y, overflow: "visible" }}>
      <defs>
        <filter id="pmGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12" /></filter>
        <linearGradient id="pmFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#12485a" /><stop offset="1" stopColor="#0d2740" /></linearGradient>
        <linearGradient id="pmEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor=${C.green} /><stop offset="1" stopColor=${C.teal} /></linearGradient>
        <pattern id="pmDots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6.5" cy="6.5" r="1.5" fill="#fff" opacity=".18" /></pattern>
      </defs>
      <path d=${land} fill="none" stroke=${C.teal} strokeWidth="10" opacity=${0.28 * fill} filter="url(#pmGlow)" />
      <path d=${land} fill="url(#pmFill)" opacity=${fill} /><path d=${land} fill="url(#pmDots)" opacity=${fill} />
      <path d=${land} fill="none" stroke="url(#pmEdge)" strokeWidth="2" strokeLinejoin="round" opacity=${draw} />
      <path d=${d(VAN_SHAPE)} fill="#071321" stroke="rgba(255,255,255,.25)" strokeWidth="1" opacity=${fill} />
      ${(s.partners || []).map((p, i) => {
        const [x, y] = proj(p.lon, p.lat), q = interpolate(frame, [40 + i * 8, 60 + i * 8], [0, 1], ease), col = p.color || "#fff", r = 24;
        return html`<g key=${"pt" + i} opacity=${q}>
          ${p.color && p.pulse && html`<circle cx=${x} cy=${y} r=${14 + ((frame / 40 + i * 0.2) % 1) * 46} fill="none" stroke=${col} strokeWidth="2" opacity=${1 - ((frame / 40 + i * 0.2) % 1)} />`}
          <path d=${`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} fill=${`${col}22`} stroke=${col} strokeWidth="2.5" style=${{ filter: `drop-shadow(0 0 8px ${col})` }} />
          ${p.color && html`<circle cx=${x} cy=${y} r="9" fill=${col} />`}
          ${p.label && html`
            <text x=${x + (p.lx || 34)} y=${y + 8} textAnchor=${(p.lx || 34) < 0 ? "end" : "start"} fill="#fff" style=${{ font: `600 24px ${HEAD}` }}>${p.label}</text>`}
        </g>`;
      })}
      ${(s.legend || []).map((L, i) => html`<g key=${"lg" + i} opacity=${useT(70 + i * 6, 16)} transform=${`translate(${W - 300}, ${H - 120 + i * 34})`}>
        ${L[0] === "partner" ? html`<path d="M10 -2L22 10L10 22L-2 10Z" fill="rgba(255,255,255,.13)" stroke="#fff" strokeWidth="2" />` : L[0] === "box" ? html`<rect x="-4" y="1" width="28" height="18" rx="5" fill="rgba(7,19,33,.94)" stroke="#fff" strokeWidth="2" />` : html`<circle cx="10" cy="10" r="8" fill=${C.green} />`}
        <text x="36" y="17" fill="rgba(255,255,255,.85)" style=${{ font: `400 19px ${BODY}` }}>${L[1]}</text>
      </g>`)}
      ${places.map((p, i) => {
        const [x, y] = proj(p.lon, p.lat);
        const q = interpolate(frame, [56 + i * 10, 76 + i * 10], [0, 1], ease);
        if (p.cx != null || p.ox != null) { const fw = s.boxW || 270, fh = s.boxH || 84, fx = (p.ox != null ? x + p.ox : p.cx) - fw / 2, fy = (p.oy != null ? y + p.oy : p.cy) - fh / 2; // ox/oy: sehre gore kayma
          return html`<g key=${i} opacity=${q}>
            <rect x=${fx} y=${fy} width=${fw} height=${fh} rx="14" fill="rgba(7,19,33,.94)" stroke=${p.color} strokeWidth="2" style=${{ filter: `drop-shadow(0 0 10px ${p.color}55)` }} />
            <text x=${fx + 18} y=${fy + fh * 0.44} fill=${p.color} style=${{ font: `600 ${s.boxName || 27}px ${HEAD}` }}>${p.name}</text>
            <text x=${fx + 18} y=${fy + fh * 0.78} fill="rgba(255,255,255,.85)" style=${{ font: `400 ${s.boxText || 17}px ${BODY}` }}>${p.text}</text>
          </g>`; }
        const pulse = (frame / 40 + i * 0.25) % 1;
        const bx = x + (p.dx || 20), by = y + (p.dy || 20);
        const ax = Math.max(bx, Math.min(x, bx + CW)), ay = y < by ? by : y > by + CH ? by + CH : y;
        return html`<g key=${i} opacity=${q}>
          <circle cx=${x} cy=${y} r=${14 + pulse * 46} fill="none" stroke=${p.color} strokeWidth="2" opacity=${1 - pulse} />
          <line x1=${x} y1=${y} x2=${ax} y2=${ay} stroke=${p.color} strokeWidth="2.5" />
          <circle cx=${x} cy=${y} r="13" fill=${p.color} stroke="#071321" strokeWidth="3" />
          <rect x=${bx} y=${by} width=${CW} height=${CH} rx="14" fill="rgba(7,19,33,.94)" stroke=${p.color} strokeWidth="2" />
          <text x=${bx + 20} y=${by + 40} fill=${p.color} style=${{ font: `600 29px ${HEAD}` }}>${p.name}</text>
          <text x=${bx + CW - 20} y=${by + 38} textAnchor="end" fill="#fff" style=${{ font: `600 18px ${HEAD}` }}>${p.tag}</text>
          <text x=${bx + 20} y=${by + 74} fill="rgba(255,255,255,.85)" style=${{ font: `400 18px ${BODY}` }}>${p.text}</text>
        </g>`;
      })}
    </svg>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- kapanis: ozet + gaz. s.lead, s.big [satir ya da ["beyaz", {hl: "YESIL", size}, ...]], s.items [{tag, title, text, color}], s.pills [metin], s.end ----------
function CFinale({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const glow = 0.5 + 0.5 * Math.sin(frame / 18);
  const sweep = interpolate(frame, [40, 120], [-30, 130], clamp);
  return html`<${Frame} dark=${true}>
    <${Beacon} size=${560} x="88%" y="20%" delay=${4} />
    <div style=${pad}>
      <${Kicker} text=${s.kicker} delay=${4} />
      <${Fade} delay=${10} style=${{ marginTop: 22, font: `400 29px/1.3 ${BODY}`, color: "rgba(255,255,255,.82)" }}>${s.lead}<//>
      <div style=${{ position: "relative", marginTop: 16 }}>
        ${s.big.map((line, i) => Array.isArray(line) ? html`<div key=${i} style=${{ opacity: useT(18 + i * 18, 20), transform: `translateY(${(1 - useT(18 + i * 18, 24)) * 40}px)`, font: `700 96px/1.04 ${HEAD}`, letterSpacing: "-0.045em", color: "#fff", whiteSpace: "nowrap" }}>
          ${line.map((w, k) => typeof w === "string" ? html`<span key=${k}>${w}</span>` : html`<span key=${k} style=${{ display: "inline-block", color: C.green, fontSize: `${w.size || 1}em`, lineHeight: 1, letterSpacing: "-0.02em", transform: `scale(${0.7 + 0.3 * useT(34 + i * 22, 16)})`, transformOrigin: "left bottom", textShadow: `0 0 ${22 + 26 * glow}px ${C.green}88` }}>${w.hl}</span>`)}</div>` : html`<div key=${i} style=${{ opacity: useT(18 + i * 18, 20), transform: `translateY(${(1 - useT(18 + i * 18, 24)) * 40}px)`, font: `700 96px/1.04 ${HEAD}`, letterSpacing: "-0.045em",
          ...(i === s.big.length - 1 ? gradText(`linear-gradient(100deg, ${C.green} ${sweep - 40}%, #fff ${sweep}%, ${C.teal} ${sweep + 40}%)`) : { color: "#fff" }) }}>${line}</div>`)}
      </div>
    </div>
    <div style=${{ position: "absolute", left: 120, right: 120, top: 462, display: "grid", gridTemplateColumns: `repeat(${s.items.length}, 1fr)`, gap: 22 }}>
      ${s.items.map((it, i) => html`<${Pop} key=${i} delay=${62 + i * 14} style=${{ ...glass, padding: s.items.length > 4 ? "20px 20px" : "24px 26px", borderTop: `4px solid ${it.color}`, boxShadow: `0 0 ${16 + 22 * glow}px ${it.color}22`, minHeight: 236, boxSizing: "border-box" }}>
        <div style=${{ font: `600 17px/1 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase", color: it.color }}>${it.tag}</div>
        <div style=${{ marginTop: 14, font: `600 ${s.items.length > 4 ? 26 : 30}px/1.15 ${HEAD}` }}>${it.title}</div>
        <div style=${{ marginTop: 12, font: `400 ${s.items.length > 4 ? 19 : 21}px/1.4 ${BODY}`, color: "rgba(255,255,255,.84)" }}>${it.text}</div>
      <//>`)}
    </div>
    ${s.pillsLabel && html`<${Fade} delay=${118} style=${{ position: "absolute", left: 120, right: 120, top: 726, font: `600 16px/1 ${HEAD}`, letterSpacing: ".16em", textTransform: "uppercase", color: C.amber }}>${s.pillsLabel}<//>`}
    <div style=${{ position: "absolute", left: 120, right: 120, top: s.pillsLabel ? 758 : 732, display: "grid", gridTemplateColumns: `repeat(${(s.pills || []).length}, 1fr)`, gap: 22 }}>
      ${(s.pills || []).map((p, i) => html`<${Pop} key=${i} delay=${124 + i * 10} style=${{ padding: "18px 28px", borderRadius: 16, border: `1.5px solid ${C.amber}88`, background: "rgba(255,181,71,.10)", textAlign: "center", font: `600 ${typeof p === "string" ? 27 : 24}px/1.25 ${HEAD}` }}>${typeof p === "string" ? p : html`<span style=${{ color: C.amber }}>${p.title}</span> ${p.text}`}<//>`)}
    </div>
    <${Fade} delay=${150} style=${{ position: "absolute", left: 120, right: 120, top: 858, textAlign: "center", font: `600 46px/1.1 ${HEAD}`, color: C.green }}>${s.end}<//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- sade kar hesabi: s.rows [{name, color, y1:{sales, igm, profit}, y2, total, infl, left, rate}] (kar bin EUR), s.heads [5], s.why [metin], s.note ----------
function CReal({ s, meta, index, total }) {
  const rows = s.rows || [], V = !!s.value, headTop = V ? 392 : 270, top = V ? 454 : 346, RH = V ? 112 : rows.length <= 3 ? 136 : 112, gap = V ? 10 : rows.length <= 3 ? 16 : 12; // s.value: ustte brut kar seridi
  const X = [0, 300, 590, 940, 1160, 1420], Wc = [290, 280, 280, 200, 230, 260];
  const k = (v) => `${v < 0 ? "−" : "+"}€${fmt(Math.abs(v), 0)}k`;
  const at = [10, 24, 44, 70, 96, 124];
  const frame = useCurrentFrame();
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${54} max=${1680} /></div>
    ${V && html`<${ValueStrip} v=${s.value} delay=${4} top=${262} />`}
    <div style=${{ position: "absolute", left: 120 + X[5] - 8, top: headTop - 14, width: Wc[5] + 8, height: top - headTop + 14 + rows.length * (RH + gap) + 6, borderRadius: 22, opacity: useT(at[5] - 6, 20),
      background: "rgba(255,107,107,.10)", border: `1.5px solid ${RED}88`, boxSizing: "border-box", boxShadow: `0 0 ${24 + 10 * Math.sin(frame / 14)}px ${RED}33` }} />
    ${(s.heads || []).map((h, i) => html`<${Fade} key=${i} delay=${at[i + 1]} style=${{ position: "absolute", left: 120 + X[i + 1], top: headTop, width: Wc[i + 1], textAlign: "center" }}>
      <div style=${{ font: `600 25px/1.1 ${HEAD}`, color: i === 4 ? RED : "#fff" }}>${h[0]}</div>
      <div style=${{ marginTop: 7, font: `400 18px/1.1 ${BODY}`, color: muted }}>${h[1]}</div>
    <//>`)}
    ${rows.map((r, ri) => {
      const y = top + ri * (RH + gap), big = r.total;
      const cell = (i, kids) => html`<div style=${{ position: "absolute", left: X[i], top: 0, width: Wc[i], height: RH, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: useT(at[i] + ri * 5, 18), whiteSpace: "nowrap" }}>${kids}</div>`;
      const yr = (o) => html`<div style=${{ font: `400 20px/1 ${BODY}`, color: "rgba(255,255,255,.78)" }}>€${fmt(o.sales, 2)}m × ${fmt(o.igm, 1)}%</div>
        <div style=${{ marginTop: 10, font: `600 ${big ? 38 : 34}px/1 ${HEAD}` }}>€${fmt(o.profit, 0)}k</div>`;
      const num = (v, sz, col) => html`<div style=${{ font: `600 ${sz}px/1 ${HEAD}`, letterSpacing: "-0.02em", color: col }}>${k(v)}</div>`;
      return html`<div key=${ri} style=${{ ...glass, position: "absolute", left: 120, top: y, width: 1680, height: RH, boxSizing: "border-box", borderRadius: 18, opacity: useT(8 + ri * 5, 16), background: big ? "rgba(255,255,255,.09)" : glass.background }}>
        <div style=${{ position: "absolute", left: 0, top: 18, bottom: 18, width: 6, borderRadius: 4, background: r.color }} />
        <div style=${{ position: "absolute", left: 30, top: 0, height: RH, display: "flex", flexDirection: "column", justifyContent: "center" }}><div style=${{ font: `600 ${big ? 34 : 29}px/1.1 ${HEAD}`, color: big ? "#fff" : r.color }}>${r.name}</div>${r.sub && html`<div style=${{ marginTop: 8, font: `400 17px/1.2 ${BODY}`, color: muted }}>${r.sub}</div>`}</div>
        ${cell(1, yr(r.y1))}${cell(2, yr(r.y2))}
        <div style=${{ position: "absolute", left: X[2] - 20, top: RH / 2 - 16, width: 24, textAlign: "center", font: `600 30px/32px ${HEAD}`, color: muted, opacity: useT(at[2], 16) }}>→</div>
        ${cell(3, num(r.seen, big ? 38 : 34, r.seen < 0 ? RED : C.green))}
        ${cell(4, html`${num(-r.infl, big ? 38 : 34, C.amber)}<div style=${{ marginTop: 8, font: `400 17px/1 ${BODY}`, color: muted }}>${r.rate}</div>`)}
        ${cell(5, num(r.left, big ? 54 : 46, r.left < 0 ? RED : C.green))}
      </div>`;
    })}
    <${Fade} delay=${150} style=${{ position: "absolute", left: 120, right: 120, top: V ? 832 : 856, font: `600 24px/1.35 ${HEAD}`, color: C.amber }}>${s.why}<//>
    <${Fade} delay=${158} style=${{ position: "absolute", left: 120, right: 120, top: V ? 880 : 904, font: `400 16px/1.4 ${BODY}`, color: muted }}>${s.note}<//>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 24. ekip semasi: lider -> ekipler (ekip basi karti + uyeler; span:2 genis sutun) ----------
// s.leader {role,name} · s.teams [{team, head, role, color, span, members:[{name, role, city}]}] · s.note
function CTeam({ s, meta, index, total }) {
  const teams = s.teams || [];
  const g = 18, L = 120, W = 1680;
  const U = teams.reduce((a, t) => a + (t.wspan || t.span || 1), 0); // wspan: yalniz genislik agirligi (kesirli olabilir)
  const u = (W - g * (U - 1)) / U;
  let at = 0;
  const cols = teams.map((t) => {
    const span = t.span || 1, ws = t.wspan || span, x = L + at * (u + g), w = ws * u + (ws - 1) * g;
    at += ws;
    return { ...t, span, x, w, cx: x + w / 2 };
  });
  // compact:true -> uyeler tek satir (ad, sehir, sag tarafta deger m.value, istege bagli m.tag rozeti); uzun listeler sigar
  const cp = !!s.compact, tight = cp && cols.some((t) => (t.members || []).length > 8 && t.members.some((m) => m.group || m.divider));
  // lift:true -> sema 24px yukari, alttaki notlara yer acilir
  const lineY = s.lift ? 353 : 368, headTop = s.lift ? 368 : 392, headH = cp ? 96 : 104, memTop = cp ? headTop + headH + 16 : s.lift ? 488 : 512;
  const grow = useT(14, 30);
  // dotted:true -> kesikli cizgiyle bagli ekip (dogrudan bagli degil): kesikli baglanti ve kesikli cerceve
  const solid = cols.filter((t) => !t.dotted);
  const x0 = cols.length ? cols[0].cx : 960, x1 = solid.length ? solid[solid.length - 1].cx : 960;
  const xd = cols.length ? cols[cols.length - 1].cx : x1;
  const dash = useT(44, 20);
  // oneLine:true -> ekip etiketleri tek satir; hepsi ayni punto, en uzun etikete gore kucultulur
  const one = s.oneLine ? { whiteSpace: "nowrap", letterSpacing: ".05em", fontSize: Math.min(14, ...cols.map((t) => (t.w - 32) / (t.team.length * 0.74))) } : null;
  let k = 0;
  const dv = (m, mi, c) => m.divider && html`<${Fade} key=${"dv" + mi} delay=${44 + k * 2} style=${{ gridColumn: "1 / -1", marginTop: m.dashed ? 6 : 0, paddingTop: m.dashed ? 10 : 0,
    borderTop: m.dashed ? `2px dashed ${c}99` : "none", font: `600 13px/1 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase", color: c }}>${m.divider}<//>`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${54} max=${1300} />
    </div>
    ${s.leader && html`<${Pop} delay=${8} style=${{ position: "absolute", left: 960 - 280, top: 250, width: 560, height: 86, borderRadius: 16,
      border: `1.5px solid ${C.green}`, background: "rgba(0,228,135,.10)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style=${{ font: `600 14px/1 ${HEAD}`, letterSpacing: ".16em", color: C.green, textTransform: "uppercase" }}>${s.leader.role}</div>
      <div style=${{ marginTop: 8, font: `600 30px/1 ${HEAD}` }}>${s.leader.name}</div>
    <//>`}
    ${s.staffStack && (s.staff || []).length > 0 && (() => { const q = useT(16, 16), n = s.staff.length, sh = 56, sg = 8, st = 293 - (n * sh + (n - 1) * sg) / 2, bx = 330, bw = 290, jx = 655;
      const mids = s.staff.map((m, i) => st + i * (sh + sg) + sh / 2);
      return html`<div>
        ${mids.map((y, i) => html`<div key=${"sl" + i} style=${{ position: "absolute", left: bx + bw, top: y - 1, width: (jx - bx - bw) * q, height: 3, background: "rgba(255,255,255,.35)" }} />`)}
        <div style=${{ position: "absolute", left: jx - 1, top: mids[0], width: 3, height: (mids[n - 1] - mids[0]) * q, background: "rgba(255,255,255,.35)" }} />
        <div style=${{ position: "absolute", left: jx, top: 292, width: (680 - jx) * q, height: 3, background: "rgba(255,255,255,.35)" }} />
        ${s.staff.map((m, i) => html`<${Pop} key=${"ss" + i} delay=${18 + i * 6} y=${14} style=${{ ...glass, position: "absolute", left: bx, top: st + i * (sh + sg), width: bw, height: sh, boxSizing: "border-box", borderRadius: 12, borderLeft: `3px solid ${m.color || C.green}`, padding: "0 16px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style=${{ font: `600 20px/1.1 ${HEAD}` }}>${m.name}</div>
          <div style=${{ marginTop: 4, font: `400 14px/1.2 ${BODY}`, color: muted }}>${m.role}</div>
        <//>`)}
      </div>`; })()}
    ${!s.staffStack && (s.staff || []).map((m, i) => { const x = m.side === "left" ? 960 - 280 - 60 - 300 : 960 + 280 + 60; const q = useT(16 + i * 6, 16); return html`<div key=${"s" + i}>
      <div style=${{ position: "absolute", left: m.side === "left" ? 680 - 60 * q : 1240, top: 292, width: 60 * q, height: 3, background: "rgba(255,255,255,.35)" }} />
      <${Pop} delay=${18 + i * 6} y=${14} style=${{ ...glass, position: "absolute", left: x, top: 256, width: 300, height: 74, boxSizing: "border-box", borderRadius: 14, borderLeft: `3px solid ${m.color || C.green}`, padding: "0 18px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style=${{ font: `600 23px/1.1 ${HEAD}` }}>${m.name}</div>
        <div style=${{ marginTop: 5, font: `400 16px/1.2 ${BODY}`, color: muted }}>${m.role}</div>
      <//></div>`; })}
    <div style=${{ position: "absolute", left: 958, top: 336, width: 3, height: (lineY - 336) * grow, background: "rgba(255,255,255,.35)" }} />
    <div style=${{ position: "absolute", left: 960 - (960 - x0) * grow, top: lineY, width: (x1 - x0) * grow, height: 3, background: "rgba(255,255,255,.35)" }} />
    ${xd > x1 && html`<div style=${{ position: "absolute", left: x1, top: lineY, width: (xd - x1) * dash, height: 0, borderTop: "3px dashed rgba(255,255,255,.45)" }} />`}
    ${cols.map((t, i) => html`<div key=${"v" + i} style=${t.dotted
      ? { position: "absolute", left: t.cx - 1, top: lineY, width: 0, height: (headTop - lineY) * useT(50, 14), borderLeft: `3px dashed ${t.color || C.green}` }
      : { position: "absolute", left: t.cx - 1, top: lineY, width: 3, height: (headTop - lineY) * useT(30 + i * 3, 14), background: t.color || C.green }} />`)}
    ${cols.map((t, i) => {
      const c = t.color || C.green;
      return html`<div key=${i}>
        <${Pop} delay=${30 + i * 5} style=${{ position: "absolute", left: t.x, top: headTop, width: t.w, height: headH, borderRadius: 16,
          border: `1.5px ${t.dotted ? "dashed" : "solid"} ${c}`, background: `${c}1a`, padding: one ? "16px 14px" : "14px 18px", boxSizing: "border-box" }}>
          <div style=${{ font: `600 14px/1 ${HEAD}`, letterSpacing: ".14em", color: c, textTransform: "uppercase", ...(one || {}) }}>${t.team}</div>
          <div style=${{ marginTop: 10, font: `600 26px/1.05 ${HEAD}`, ...(one ? { whiteSpace: "nowrap" } : {}) }}>${t.head}</div>
          <div style=${{ marginTop: 6, font: `400 ${t.roleSize || 15}px/1.2 ${BODY}`, color: muted }}>${t.role}</div>
        <//>
        ${t.side && html`<${Pop} delay=${64} y=${18} style=${{ position: "absolute", left: t.x + t.w - t.side.w, top: memTop, width: t.side.w, height: t.side.h, boxSizing: "border-box", borderRadius: 12, border: `1.5px dashed ${c}`, background: `${c}0f`, padding: "18px 20px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style=${{ font: `600 13px/1.2 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase", color: c }}>${t.side.title}</div>
          ${t.side.items.map((p, pi) => html`<div key=${pi} style=${{ display: "flex", gap: 10, font: `500 20px/1.2 ${BODY}`, color: "rgba(255,255,255,.92)", whiteSpace: "nowrap" }}><span style=${{ color: c }}>★</span><span>${p}</span></div>`)}
        <//>`}
        <div style=${{ position: "absolute", left: t.x, top: memTop, width: t.side ? t.w - t.side.w - 14 : t.w, display: "grid", gridTemplateColumns: `repeat(${t.span}, 1fr)`, gap: s.dense && cp ? 3 : tight ? 5 : cp ? 7 : 10 }}>
          ${(t.members || []).map((m, mi) => cp && s.cols3 ? html`<${Pop} key=${mi} delay=${42 + (k++) * 2} y=${18} style=${{ ...glass, borderRadius: 10, borderLeft: `3px solid ${c}`, padding: "8px 14px", display: "grid", gridTemplateColumns: "1.15fr 0.9fr 1.1fr", alignItems: "center", columnGap: 10 }}>
            <span style=${{ font: `600 19px/1.15 ${HEAD}`, whiteSpace: "nowrap" }}>${m.name}</span>
            <span>${m.tag && html`<span style=${{ font: `600 12px/1 ${BODY}`, color: "#0b1622", background: c, borderRadius: 6, padding: "3px 7px", whiteSpace: "nowrap" }}>${m.tag}</span>`}</span>
            <span style=${{ justifySelf: "end", font: `400 15px/1 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>${m.city}</span>
          <//>` : cp ? html`${dv(m, mi, c)}<${Pop} key=${mi} delay=${42 + (k++) * 2} y=${18} style=${{ ...glass, borderRadius: 10,
            borderLeft: `3px solid ${c}`, padding: s.big ? "11px 22px" : s.dense ? "3px 12px" : tight ? "5px 14px" : "8px 14px", display: "flex", alignItems: "baseline", gap: 10, ...(m.group ? { marginTop: 24, position: "relative" } : {}), ...(m.spacer ? { visibility: "hidden" } : {}) }}>
            ${m.group && html`<span style=${{ position: "absolute", left: 0, top: -20, font: `600 13px/1 ${HEAD}`, letterSpacing: ".12em", textTransform: "uppercase", color: c }}>${m.group}</span>`}
            <span style=${{ font: `600 ${s.big ? 25 : s.dense ? 16 : 19}px/1.15 ${HEAD}`, whiteSpace: "nowrap" }}>${m.name}</span>
            ${m.tag && html`<span style=${{ font: `600 12px/1 ${BODY}`, color: "#0b1622", background: c, borderRadius: 6, padding: "3px 7px", whiteSpace: "nowrap" }}>${m.tag}</span>`}
            ${m.city && html`<span style=${{ font: `400 13px/1 ${BODY}`, color: muted, whiteSpace: "nowrap" }}>${m.city}</span>`}
            <span style=${{ marginLeft: "auto", font: `600 ${s.dense ? 16 : 19}px/1.15 ${HEAD}`, color: c, whiteSpace: "nowrap" }}>${m.value}</span>
          <//>` : html`${dv(m, mi, c)}<${Pop} key=${mi} delay=${42 + (k++) * 2} y=${24} style=${{ ...glass, borderRadius: 12,
            ...(m.dotted ? { border: `1.5px dashed ${c}` } : { borderLeft: `3px solid ${c}` }),
            // half:{text,color} -> iki ekibe yari yariya calisan kisi: kutu ortadan iki renge bolunur, sagda diger yari yazar
            ...(m.half ? { borderRight: `3px solid ${m.half.color}`, background: `linear-gradient(90deg, ${c}40 0 50%, ${m.half.color}40 50% 100%)` } : {}), padding: "10px 12px", ...(m.wide ? { gridColumn: "1 / -1" } : {}), ...(m.spacer ? { visibility: "hidden" } : {}) }}>
            <div style=${{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: s.oneRow ? "nowrap" : "wrap", columnGap: s.oneRow ? 6 : 8, rowGap: 2 }}>
              <span style=${{ font: `600 ${s.nameSize || 20}px/1.15 ${HEAD}`, ...(s.oneRow ? { whiteSpace: "nowrap", letterSpacing: "-0.015em" } : {}) }}>${m.name}</span>
              ${m.tag && html`<span style=${{ font: `600 14px/1 ${BODY}`, color: "#0b1622", background: c, borderRadius: 6, padding: "4px 8px", whiteSpace: "nowrap" }}>${m.tag}</span>`}
              ${m.value && html`<span style=${{ marginLeft: "auto", font: `600 20px/1.15 ${HEAD}`, color: c, whiteSpace: "nowrap" }}>${m.value}</span>`}
              ${m.city && html`<span style=${{ marginLeft: "auto", font: `500 ${s.oneRow ? 12 : 13}px/1 ${BODY}`, color: c, whiteSpace: "nowrap" }}>${m.city}</span>`}
            </div>
            ${m.role && !m.half && html`<div style=${{ marginTop: 4, font: `400 ${s.roleSize || 15}px/1.25 ${BODY}`, color: muted }}>${m.role}</div>`}
            ${m.half && html`<div style=${{ marginTop: 4, display: "grid", gridTemplateColumns: "1fr 1fr", font: `500 ${Math.min(15, (s.roleSize || 15) - 1)}px/1.3 ${BODY}`, color: "#fff" }}><span>½ ${m.role}</span><span style=${{ textAlign: "right" }}>½ ${m.half.text}</span></div>`}
            ${m.note && html`<div style=${{ marginTop: m.role ? 8 : 5, ...(m.role ? { paddingTop: 8, borderTop: `1px dashed ${c}66` } : {}), font: `500 ${s.oneRow ? 13 : s.roleSize || 15}px/1.3 ${BODY}`, color: c }}>★ ${m.note}</div>`}
          <//>`)}
          ${t.points && html`<${Pop} delay=${70 + i * 8} y=${18} style=${{ marginTop: 10, gridColumn: "1 / -1", padding: "14px 22px 16px", borderRadius: 12, border: `1px dashed ${c}88`, background: `${c}0f` }}>
            ${t.points.map((p, pi) => html`<div key=${pi} style=${{ marginTop: pi ? 8 : 0, display: "flex", gap: 10, font: `400 18px/1.35 ${BODY}`, color: "rgba(255,255,255,.85)" }}><span style=${{ color: c }}>›</span><span>${p}</span></div>`)}
          <//>`}
        </div>
      </div>`;
    })}
    ${s.callout && html`<${Fade} delay=${84} style=${{ position: "absolute", left: s.callout.x, top: s.callout.y, width: s.callout.w, height: s.callout.h, boxSizing: "border-box", padding: "0 20px", borderRadius: 12, border: `1px dashed ${s.callout.color}`, background: `${s.callout.color}12`, display: "flex", alignItems: "center", font: `400 18px/1.35 ${BODY}` }}><span><span style=${{ color: s.callout.color, fontWeight: 600 }}>${s.callout.label} </span>${s.callout.text}</span><//>`}
    ${s.note && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 120, ...(cp ? { right: 120 } : {}), bottom: s.lift && cp ? 104 : 112, font: s.noteRed ? `600 21px/1.4 ${BODY}` : `400 17px/1.4 ${BODY}`, color: s.noteRed ? RED : muted }}>${s.note}${[].concat(s.star || []).map((x, i) => html`<div key=${"st" + i} style=${{ marginTop: 6, font: `600 19px/1.4 ${BODY}`, color: "#fff" }}><span style=${{ color: C.amber }}>★ </span>${x}</div>`)}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 25. gorev tanimlari: her ekip icin sutun (ekip, yonetici, misyon, sorumluluklar, kurallar) ----------
// s.roles [{team, head, title, color, mission, owns:[...], rules:[...]}] · s.ownsLabel · s.rulesLabel
function CRoles({ s, meta, index, total }) {
  const roles = s.roles || [];
  const n = Math.max(roles.length, 1), g = 18, W = 1680, cw = (W - g * (n - 1)) / n;
  const sub = (t, c) => html`<div style=${{ marginTop: 18, font: `600 13px/1 ${HEAD}`, letterSpacing: ".16em", textTransform: "uppercase", color: c }}>${t}</div>`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${54} max=${1400} />
    </div>
    ${roles.map((r, i) => {
      const c = r.color || C.green, d = 14 + i * 7;
      return html`<${Pop} key=${i} delay=${d} style=${{ ...glass, position: "absolute", left: 120 + i * (cw + g), top: 262, width: cw, bottom: 120,
        borderRadius: 18, borderTop: `3px solid ${c}`, padding: "18px 20px", boxSizing: "border-box", overflow: "hidden" }}>
        <div style=${{ font: `600 13px/1 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase", color: c }}>${r.team}</div>
        <div style=${{ marginTop: 10, font: `600 25px/1.05 ${HEAD}` }}>${r.head}</div>
        <div style=${{ marginTop: 4, font: `400 15px/1.2 ${BODY}`, color: muted }}>${r.title}</div>
        <div style=${{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,.12)", font: `600 18px/1.3 ${HEAD}`, color: "#fff" }}>${r.mission}</div>
        ${sub(s.ownsLabel || "Owns", c)}
        ${(r.owns || []).map((p, k) => html`<div key=${k} style=${{ marginTop: 8, display: "flex", gap: 8, font: `400 16px/1.35 ${BODY}`, color: "rgba(255,255,255,.82)", opacity: useT(d + 12 + k * 3, 14) }}>
          <span style=${{ color: c, flexShrink: 0 }}>›</span><span>${p}</span></div>`)}
        ${r.rules && r.rules.length ? sub(s.rulesLabel || "Rules", c) : null}
        ${(r.rules || []).map((p, k) => html`<div key=${"r" + k} style=${{ marginTop: 8, display: "flex", gap: 8, font: `500 16px/1.35 ${BODY}`, color: "#fff", opacity: useT(d + 26 + k * 3, 14) }}>
          <span style=${{ color: c, flexShrink: 0 }}>■</span><span>${p}</span></div>`)}
      <//>`;
    })}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- 23. asamali yol haritasi: fazlar + aralarinda karar kapilari ----------
function CRoadmap({ s, meta, index, total }) {
  const frame = useCurrentFrame();
  const ph = s.phases || [];
  const n = ph.length, gap = 54, W = 1680, cw = (W - gap * (n - 1)) / n, top = 300;
  const line = useT(10, 60);
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${58} max=${1500} />
    </div>
    <div style=${{ position: "absolute", left: 120, top: top + 34, width: W * line, height: 3, borderRadius: 2,
      background: `linear-gradient(90deg, ${C.teal}, ${C.green}, ${C.amber})`, boxShadow: `0 0 18px ${C.green}` }} />
    ${ph.map((p, i) => {
      const x = 120 + i * (cw + gap);
      return html`<div key=${i}>
        <${Pop} delay=${16 + i * 10} style=${{ position: "absolute", left: x, top: top + 70, width: cw, height: 400, ...glass, borderRadius: 20, padding: "22px 22px",
          borderColor: `${p.color || C.green}66` }}>
          <div style=${{ font: `700 44px/1 ${HEAD}`, color: p.color || C.green }}>${p.key}</div>
          <div style=${{ marginTop: 12, font: `600 24px/1.15 ${HEAD}` }}>${p.title}</div>
          ${(p.points || []).map((t, k) => html`<div key=${k} style=${{ marginTop: 10, display: "flex", gap: 8, font: `400 17px/1.35 ${BODY}`, color: "rgba(255,255,255,.8)" }}>
            <span style=${{ color: p.color || C.green }}>›</span><span>${t}</span></div>`)}
        <//>
        <div style=${{ position: "absolute", left: x + cw / 2 - 9, top: top + 26, width: 18, height: 18, borderRadius: "50%", background: p.color || C.green,
          boxShadow: `0 0 14px ${p.color || C.green}`, opacity: useT(16 + i * 10, 12) }} />
        ${p.gate && html`<${Pop} delay=${22 + i * 10} style=${{ position: "absolute", left: x + cw + gap / 2 - 60, top: top - 6, width: 120, textAlign: "center" }}>
          <div style=${{ width: 34, height: 34, margin: "0 auto", transform: "rotate(45deg)", border: `2px solid ${C.amber}`, background: "rgba(255,181,71,.18)" }} />
          <div style=${{ marginTop: 10, font: `600 16px/1.2 ${HEAD}`, color: C.amber }}>${p.gate}</div>
        <//>`}
      </div>`;
    })}
    ${s.note && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 120, right: 120, top: top + 500, padding: "14px 22px", borderRadius: 14, border: `1px solid ${C.amber}55`,
      background: "rgba(255,181,71,.07)", font: `400 20px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "Note"} · </span>${s.note}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- kisi bazli karne: s.years, s.rows [{name, sub, cells:[{t,a,tag}|{text}], noSum}], s.total ----------
const pctCol = (p) => (p >= 100 ? C.green : p >= 60 ? C.amber : RED);
function CScorecard({ s, meta, index, total }) {
  const ys = s.years || [];
  const rows = [...(s.rows || []), ...(s.total ? [{ ...s.total, team: true, split: true }] : []), ...(s.after || []).map((r, i) => ({ ...r, minor: true, split: i === 0 }))];
  const side = s.side || [], sideW = s.sideW || 380;
  const L = 120, W = side.length ? 1680 - sideW - 40 : 1680, base = 812, PX = s.px || 2.3, big = !!s.barW;
  const wt = (r) => (r.minor ? 0.72 : 1), tw = rows.reduce((x, r) => x + wt(r), 0), unit = W / tw;
  const xs = rows.reduce((a, r, i) => (a.push(i ? a[i - 1] + wt(rows[i - 1]) * unit : 0), a), []);
  const sum = (r) => {
    const cs = r.cells.filter((c) => c && !c.text && !c.tag);
    const t = cs.reduce((x, c) => x + c.t, 0), a = cs.reduce((x, c) => x + c.a, 0);
    return t ? Math.round((a / t) * 100) : null;
  };
  const p100 = base - 100 * PX, lineP = useT(10, 30);
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${58} max=${1680} /></div>
    <div style=${{ position: "absolute", left: L, top: 0, width: W, height: 1080 }}>
      ${rows.map((r, i) => {
        const mn = !!r.minor, slot = wt(r) * unit, x = xs[i];
        const BW = mn ? 34 : s.barW || 50, BG = mn ? 6 : big ? 14 : 8;
        const sm = r.noSum ? null : sum(r), col = r.team ? C.teal : sm == null ? "#8FA3B8" : pctCol(sm);
        const d = 16 + i * 8, q = useT(d, 16);
        const gw = ys.length * BW + (ys.length - 1) * BG, gx = x + (slot - gw) / 2;
        const [first, ...rest] = r.name.split(" ");
        const bTop = mn ? 410 : 300, inset = mn ? 18 : 10;
        return html`<div key=${i} style=${{ opacity: mn ? 0.8 : 1 }}>
          ${r.split && html`<div style=${{ position: "absolute", left: x - 1, top: 300, height: 660, width: 0, borderLeft: "2px dashed rgba(255,255,255,.18)", opacity: q }} />`}
          <div style=${{ position: "absolute", left: x + inset, width: slot - 2 * inset, top: bTop, height: 960 - bTop - (mn ? 20 : 0), borderRadius: mn ? 16 : 22, opacity: q,
            background: `linear-gradient(180deg, ${col}06, ${col}${r.team ? "24" : mn ? "10" : "1c"})`, border: `${mn ? 1 : 1.5}px solid ${col}${r.team ? "88" : mn ? "33" : "55"}` }} />
          ${r.cells.map((c, k) => {
            const bx = gx + k * (BW + BG), bq = useT(d + 10 + k * 6, 36);
            if (c && c.vert) return html`<div key=${k} style=${{ position: "absolute", left: bx, width: BW, top: base - 170, height: 170, boxSizing: "border-box", borderRadius: "10px 10px 3px 3px", border: "1.5px dashed rgba(255,255,255,.35)", borderBottom: "none", display: "flex", alignItems: "center", justifyContent: "center", opacity: bq }}>
              <span style=${{ writingMode: "vertical-rl", transform: "rotate(180deg)", font: `600 16px/1 ${HEAD}`, letterSpacing: ".06em", color: "rgba(255,255,255,.75)", whiteSpace: "nowrap" }}>${c.text}</span>
            </div>`;
            if (!c || c.text) return html`<div key=${k} style=${{ position: "absolute", left: bx - 12, width: BW + 24, top: base - 30, textAlign: "center", font: `500 ${mn ? 12 : 14}px/1.1 ${BODY}`, color: "rgba(255,255,255,.45)", opacity: bq }}>${c ? c.text : "—"}</div>`;
            const p = Math.round((c.a / c.t) * 100), ins = big && p < 100, bc = c.tag ? "rgba(255,255,255,.32)" : pctCol(p), h = Math.min(p, 200) * PX * bq;
            return html`<div key=${k}>
              <div style=${{ position: "absolute", left: bx, width: BW, top: base - h, height: h, borderRadius: mn ? "7px 7px 2px 2px" : "10px 10px 3px 3px",
                background: c.tag ? bc : `linear-gradient(180deg, ${bc}, ${bc}99)`, boxShadow: c.tag || mn ? "none" : `0 0 18px ${bc}55` }} />
              <div style=${{ position: "absolute", left: bx - 18, width: BW + 36, top: c.ghost || ins ? base - h + 14 : base - h - (mn ? 40 : big ? 58 : 50), textAlign: "center", opacity: bq }}>
                <div style=${{ font: `600 ${c.tag ? (mn ? 13 : 15) : mn ? 16 : big ? 27 : 21}px/1 ${HEAD}`, color: ins ? "#06121f" : c.tag ? "rgba(255,255,255,.6)" : c.ghost ? "#fff" : bc, whiteSpace: "nowrap" }}>${c.tag || p + "%"}</div>
                <div style=${{ marginTop: 4, font: `${ins ? 600 : 400} ${mn ? 11 : big ? 17 : 13}px/1 ${BODY}`, color: ins ? "#06121f" : c.ghost ? "#fff" : muted, whiteSpace: "nowrap" }}>€${fmt(c.a / 1e6, c.a < 1e6 ? 2 : 1)}m</div>
              </div>
              ${c.ghost && html`<div style=${{ position: "absolute", left: bx, width: BW, top: p100 + 6, height: base - h - p100 - 6, boxSizing: "border-box", borderRadius: "10px 10px 0 0", border: "1.5px dashed rgba(255,255,255,.35)", borderBottom: "none", display: "flex", alignItems: "center", justifyContent: "center", opacity: bq }}>
                <span style=${{ writingMode: "vertical-rl", transform: "rotate(180deg)", font: `600 16px/1 ${HEAD}`, letterSpacing: ".03em", color: "rgba(255,255,255,.75)", whiteSpace: "nowrap" }}>${c.ghost}</span>
              </div>`}
            </div>`;
          })}
          ${ys.map((y, k) => html`<div key=${"y" + k} style=${{ position: "absolute", left: gx + k * (BW + BG) - 8, width: BW + 16, top: base + 10, textAlign: "center", font: `500 ${mn ? 12 : big ? 17 : 14}px/1 ${BODY}`, color: k === ys.length - 1 ? "#fff" : muted, opacity: q }}>${y}</div>`)}
          <div style=${{ position: "absolute", left: x, width: slot, top: base + (mn ? 34 : 38), textAlign: "center", opacity: q }}>
            <div style=${{ font: `600 ${mn ? 19 : 25}px/1.05 ${HEAD}` }}>${r.team ? r.name : first}</div>
            <div style=${{ marginTop: 4, font: `400 ${mn ? 13 : 15}px/1.1 ${BODY}`, color: muted, height: 17 }}>${r.team ? (s.teamSub || "") : rest.join(" ")}</div>
            <div style=${{ marginTop: mn ? 8 : 10 }}>
              ${mn
                ? html`<span style=${{ display: "inline-block", padding: "4px 10px", borderRadius: 999, font: `600 14px/1.2 ${HEAD}`, color: sm == null ? "#8FA3B8" : col, background: `${sm == null ? "#8FA3B8" : col}14`, border: `1px solid ${sm == null ? "#8FA3B8" : col}44`, whiteSpace: "nowrap", opacity: useT(d + 40, 14) }}>${sm == null ? (r.sumText || "—") : (r.sumText ? `${sm}% · ${r.sumText}` : `${sm}%`)}</span>`
                : html`<${Badge} text=${sm == null ? (r.sumText || "—") : (r.sumText ? `${sm}% · ${r.sumText}` : `${sm}%`)} color=${sm == null ? "#8FA3B8" : r.team ? C.teal : pctCol(sm)} delay=${d + 40} />`}
            </div>
          </div>
        </div>`;
      })}
      <div style=${{ position: "absolute", left: 0, width: W * lineP, top: p100, height: 0, borderTop: "2px dashed rgba(255,255,255,.75)" }} />
      <div style=${{ position: "absolute", left: big ? W + 16 : 18, top: big ? p100 - 7 : p100 - 26, whiteSpace: "nowrap", font: `600 15px/1 ${BODY}`, letterSpacing: ".12em", color: "rgba(255,255,255,.8)", opacity: lineP }}>TARGET 100%</div>
      <div style=${{ position: "absolute", left: 0, width: W, top: base, height: 0, borderTop: "1px solid rgba(255,255,255,.3)" }} />
    </div>
    ${side.length > 0 && html`<${Fade} delay=${70} style=${{ position: "absolute", left: L + W + 40, width: sideW, top: s.sideTop || 330, display: "flex", flexDirection: "column", gap: 18 }}>
      ${s.sideLabel && html`<${Label} style=${{ fontSize: 15 }}>${s.sideLabel}<//>`}
      ${side.map((n, i) => html`<div key=${i} style=${{ padding: "18px 22px", borderRadius: 16, background: "rgba(255,255,255,.05)", borderLeft: "4px solid #8FA3B8" }}>
        <div style=${{ font: `600 24px/1.1 ${HEAD}` }}>${n.name}</div>
        <div style=${{ marginTop: 8, font: `400 18px/1.4 ${BODY}`, color: "rgba(255,255,255,.72)" }}>${n.text}</div>
      </div>`)}
    <//>`}
    ${s.note && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 120, right: 120, top: 966, font: `400 15px/1.3 ${BODY}`, color: "rgba(255,255,255,.5)" }}>${s.note}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- kisi bazli pipeline: s.kpis [{value,label}], s.quarters [{label,value}], s.rows [{name, tag, pipe, qty, best, w}] ----------
function CPipeline({ s, meta, index, total }) {
  const rows = s.rows || [], qs = s.quarters || [];
  const mx = Math.max(...rows.map((r) => r.pipe)), qmx = Math.max(...qs.map((q) => q.value));
  const top = 266, RH = 74, cols = "280px 1fr 140px 120px 140px 100px";
  const m1 = (v) => `€${fmt(v / 1e6, v < 1e6 ? 2 : 1)}m`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${58} max=${1680} /></div>
    <div style=${{ position: "absolute", left: 120, top, width: 470, display: "flex", flexDirection: "column", gap: 14 }}>
      ${(s.kpis || []).map((k, i) => html`<${Pop} key=${i} delay=${14 + i * 8} style=${{ ...glass, padding: "14px 24px", borderLeft: `5px solid ${i === 2 ? C.green : i ? C.teal : "rgba(255,255,255,.4)"}` }}>
        <div style=${{ font: `600 46px/1 ${HEAD}`, letterSpacing: "-0.03em", ...(i === 2 ? gradText(`linear-gradient(120deg, ${C.green}, ${C.teal})`) : {}) }}>${k.value}</div>
        <div style=${{ marginTop: 8, font: `400 19px/1.35 ${BODY}`, color: muted }}>${k.label}</div>
      <//>`)}
      ${qs.length > 0 && html`<${Pop} delay=${44} style=${{ ...glass, padding: "14px 24px 14px" }}>
        <${Label} style=${{ fontSize: 16 }}>${s.quartersLabel || "Weighted, by quarter"}<//>
        <div style=${{ marginTop: 12, display: "flex", alignItems: "flex-end", gap: 16, height: 104 }}>
          ${qs.map((q, i) => {
            const h = (q.value / qmx) * 70 * useT(50 + i * 6, 30), low = q.value / qmx < 0.4;
            return html`<div key=${i} style=${{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
              <div style=${{ font: `600 19px/1 ${HEAD}`, color: low ? C.amber : "#fff", marginBottom: 6 }}>€${fmt(q.value, 1)}m</div>
              <div style=${{ width: "100%", height: h, borderRadius: "8px 8px 3px 3px", background: low ? C.amber : `linear-gradient(180deg, ${C.green}, ${C.teal})` }} />
            </div>`;
          })}
        </div>
        <div style=${{ marginTop: 8, display: "flex", gap: 16 }}>${qs.map((q, i) => html`<div key=${i} style=${{ flex: 1, textAlign: "center", font: `500 16px/1 ${BODY}`, color: muted }}>${q.label}</div>`)}</div>
        ${s.quartersNote && html`<div style=${{ marginTop: 12, font: `400 17px/1.35 ${BODY}`, color: C.amber }}>${s.quartersNote}</div>`}
      <//>`}
    </div>
    <div style=${{ position: "absolute", left: 650, right: 120, top }}>
      <div style=${{ display: "grid", gridTemplateColumns: cols, columnGap: 22, height: 44, alignItems: "center" }}>
        <${Label} style=${{ fontSize: 16 }}>Seller<//>
        <div style=${{ display: "flex", gap: 22, font: `400 16px/1 ${BODY}`, color: muted }}>
          <span><i style=${{ display: "inline-block", width: 14, height: 10, borderRadius: 3, background: "rgba(255,255,255,.22)", marginRight: 8 }} />Pipeline</span>
          <span><i style=${{ display: "inline-block", width: 14, height: 10, borderRadius: 3, background: C.green, marginRight: 8 }} />Weighted</span>
        </div>
        ${["Pipeline", "Best case", "Weighted", "Share"].map((h, i) => html`<${Label} key=${i} style=${{ fontSize: 16, letterSpacing: ".1em", textAlign: "right" }}>${h}<//>`)}
      </div>
      ${rows.map((r, i) => {
        const d = 26 + i * 7, q = useT(d, 40), sh = Math.round((r.w / r.pipe) * 100), shc = sh >= 50 ? C.green : sh >= 35 ? C.amber : "rgba(255,255,255,.7)";
        return html`<div key=${i} style=${{ display: "grid", gridTemplateColumns: cols, columnGap: 22, alignItems: "center", height: RH, borderTop: "1px solid rgba(255,255,255,.12)", opacity: useT(d, 14) }}>
          <div>
            <div style=${{ font: `600 25px/1.1 ${HEAD}` }}>${r.name}</div>
            ${r.tag && html`<div style=${{ marginTop: 5, font: `500 15px/1 ${BODY}`, color: C.amber }}>${r.tag}</div>`}
          </div>
          <div style=${{ position: "relative", height: 26 }}>
            <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(r.pipe / mx) * 100 * q}%`, borderRadius: 7, background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.18)", boxSizing: "border-box" }} />
            <div style=${{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(r.w / mx) * 100 * q}%`, borderRadius: 7, background: `linear-gradient(90deg, ${C.teal}, ${C.green})`, boxShadow: `0 0 14px ${C.green}66` }} />
          </div>
          <div style=${{ textAlign: "right" }}>
            <div style=${{ font: `600 24px/1 ${HEAD}` }}>${m1(r.pipe)}</div>
            <div style=${{ marginTop: 5, font: `400 15px/1 ${BODY}`, color: muted }}>${r.qty} projects</div>
          </div>
          <div style=${{ textAlign: "right", font: `500 22px/1 ${HEAD}`, color: "rgba(255,255,255,.8)" }}>${m1(r.best)}</div>
          <div style=${{ textAlign: "right", font: `600 26px/1 ${HEAD}`, color: C.green }}>${m1(r.w)}</div>
          <div style=${{ textAlign: "right", font: `600 24px/1 ${HEAD}`, color: shc }}>${sh}%</div>
        </div>`;
      })}
      ${s.total && html`<div style=${{ display: "grid", gridTemplateColumns: cols, columnGap: 22, alignItems: "center", height: RH + 4, borderTop: `2px solid ${C.green}`, opacity: useT(80, 14) }}>
        <div style=${{ font: `600 28px/1.1 ${HEAD}` }}>${s.total.name}</div>
        <div style=${{ font: `400 18px/1.3 ${BODY}`, color: muted }}>${s.total.text || ""}</div>
        <div style=${{ textAlign: "right" }}>
          <div style=${{ font: `600 27px/1 ${HEAD}` }}>${m1(s.total.pipe)}</div>
          <div style=${{ marginTop: 5, font: `400 15px/1 ${BODY}`, color: muted }}>${s.total.qty} projects</div>
        </div>
        <div style=${{ textAlign: "right", font: `500 24px/1 ${HEAD}`, color: "rgba(255,255,255,.8)" }}>${m1(s.total.best)}</div>
        <div style=${{ textAlign: "right", font: `600 30px/1 ${HEAD}`, color: C.green }}>${m1(s.total.w)}</div>
        <div style=${{ textAlign: "right", font: `600 26px/1 ${HEAD}`, color: C.amber }}>${Math.round((s.total.w / s.total.pipe) * 100)}%</div>
      </div>`}
    </div>
    ${s.note && html`<${Fade} delay=${90} style=${{ position: "absolute", left: 650, right: 120, top: 942, font: `400 16px/1.35 ${BODY}`, color: "rgba(255,255,255,.55)" }}>${s.note}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}

// ---------- video karti: tiklaninca (ya da P tusu) video buyuk acilir; bitince ya da kapatinca slayda doner ----------
// video: { src: "medya/x.mp4", title, sub, w, h }. Medya cluster.js'teki yukleyiciyle cozulur (yayinda .enc).
function VideoCard({ video, left, top, width, height = 112, delay = 60 }) {
  const [url, setUrl] = React.useState(null);
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const q = useT(delay, 24), frame = useCurrentFrame();
  const pulse = 0.5 + 0.5 * Math.sin(frame / 14);
  React.useEffect(() => {
    let live = true;
    window.deckMedia?.(video.src).then((u) => { if (live) setUrl(u); }).catch((e) => console.error(e));
    return () => { live = false; };
  }, [video.src]);
  React.useEffect(() => {
    // Video acikken ileri/geri tuslari slayt degistirmez, videoyu kapatir; bosluk duraklatir
    const key = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!open) { if (e.key === "p" || e.key === "P") setOpen(true); return; }
      const v = ref.current;
      if (e.key === " " || e.key === "p" || e.key === "P") { if (v) v.paused ? v.play() : v.pause(); }
      else if (["Escape", "Enter", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Backspace"].includes(e.key)) setOpen(false);
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open]);
  React.useEffect(() => { if (open && url) ref.current?.play().catch(() => {}); }, [open, url]);
  const stop = (e) => e.stopPropagation();
  const vh = 980, vw = vh * ((video.w || 16) / (video.h || 9));
  return html`<${React.Fragment}>
    <div role="button" aria-label=${"Play video: " + video.title} onClick=${(e) => { stop(e); setOpen(true); }} style=${{ position: "absolute", left, top, width, height, boxSizing: "border-box", opacity: q, cursor: "pointer",
      display: "flex", alignItems: "center", gap: 24, padding: "0 26px", borderRadius: 20, background: "rgba(0,228,135,.10)", border: "1.5px solid rgba(0,228,135,.55)" }}>
      <div style=${{ width: 68, height: 68, flexShrink: 0, borderRadius: "50%", background: C.green, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 ${14 + pulse * 22}px ${C.green}99` }}>
        <div style=${{ marginLeft: 6, width: 0, height: 0, borderTop: "14px solid transparent", borderBottom: "14px solid transparent", borderLeft: "23px solid #04121a" }} />
      </div>
      <div>
        <div style=${{ font: `600 27px/1.15 ${HEAD}` }}>${video.title}</div>
        ${video.sub && html`<div style=${{ marginTop: 8, font: `400 19px/1.2 ${BODY}`, color: muted }}>${video.sub}</div>`}
      </div>
    </div>
    ${open && html`<div onClick=${(e) => { stop(e); setOpen(false); }} onTouchStart=${stop} onTouchEnd=${stop} style=${{ position: "absolute", inset: 0, zIndex: 50, background: "rgba(2,6,10,.94)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      ${url
        ? html`<video ref=${ref} src=${url} controls playsInline preload="auto" onClick=${stop} onEnded=${() => setOpen(false)} style=${{ width: vw, height: vh, borderRadius: 18, background: "#000", boxShadow: "0 0 90px rgba(0,0,0,.7)" }} />`
        : html`<div style=${{ font: `500 26px/1 ${BODY}`, color: muted }}>Loading video…</div>`}
      <div role="button" aria-label="Close video" onClick=${(e) => { stop(e); setOpen(false); }} style=${{ position: "absolute", right: 60, top: 50, width: 64, height: 64, borderRadius: "50%", cursor: "pointer", border: "1.5px solid rgba(255,255,255,.4)", background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center", font: `400 34px/1 ${BODY}` }}>×</div>
    </div>`}
  <//>`;
}

// ---------- esit mesafe: s.bars [ustCizgi, altCizgi], s.origin, s.points [{tag, text, color}], s.note ----------
// ---------- prim plani: s.key {pct,name,text} acarsa s.items [{pct,name,text,color}] odenir; ustte oranli %100 seridi, altta kural s.rule ----------
function CBonus({ s, meta, index, total }) {
  const items = s.items || [], K = s.key, rest = 100 - K.pct;
  const all = [{ ...K, color: K.color || C.green }, ...items];
  const grow = useT(14, 34), key = useT(52, 16);
  const pctCard = (it, i, big) => html`<${Pop} key=${it.name} delay=${(big ? 26 : 56) + i * 7} style=${{ ...glass, position: "relative", overflow: "hidden", boxSizing: "border-box", padding: big ? "34px 38px" : "84px 26px 30px", display: "flex", flexDirection: "column", justifyContent: big ? "center" : "flex-start",
    ...(big ? { border: `2px solid ${it.color}`, background: `${it.color}1c`, boxShadow: `0 0 46px ${it.color}2e` } : {}) }}>
    <div style=${{ position: "absolute", left: 0, top: 0, right: 0, height: 4, background: it.color }} />
    <div style=${{ font: `600 ${big ? 132 : 72}px/1 ${HEAD}`, letterSpacing: "-0.04em", color: it.color }}>${it.pct}%</div>
    <div style=${{ marginTop: big ? 20 : 16, font: `600 ${big ? 40 : 27}px/1.15 ${HEAD}` }}>${it.name}</div>
    <div style=${{ marginTop: 10, font: `400 ${big ? 23 : 20}px/1.35 ${BODY}`, color: "rgba(255,255,255,.78)" }}>${it.text}</div>
  <//>`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, right: 0, top: 196, height: 62, display: "flex", gap: 5, clipPath: `inset(0 ${(1 - grow) * 100}% 0 0 round 16px)` }}>
        ${all.map((it, i) => html`<div key=${i} style=${{ flex: `${it.pct} 0 0`, minWidth: 0, background: i ? `${it.color}b8` : it.color, display: "grid", placeItems: "center", font: `700 25px/1 ${HEAD}`, color: "#07131c", whiteSpace: "nowrap" }}>${it.pct}%</div>`)}
      </div>
      <div style=${{ position: "absolute", left: 0, right: 0, top: 290, display: "grid", gridTemplateColumns: "500px 84px 1fr", font: `600 19px/1 ${HEAD}`, letterSpacing: ".14em", textTransform: "uppercase" }}>
        <${Fade} delay=${24} style=${{ color: all[0].color }}>First<//><span />
        <${Fade} delay=${54} style=${{ color: "rgba(255,255,255,.72)" }}>Then the other ${rest}%<//>
      </div>
      <div style=${{ position: "absolute", left: 0, right: 0, top: 326, bottom: 104, display: "grid", gridTemplateColumns: "500px 84px 1fr" }}>
        ${pctCard(all[0], 0, true)}
        <div style=${{ display: "grid", placeItems: "center", opacity: key }}>
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke=${all[0].color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </div>
        <div style=${{ display: "grid", gridTemplateColumns: `repeat(${items.length}, 1fr)`, gap: 18 }}>${items.map((it, i) => pctCard(it, i))}</div>
      </div>
      <${Fade} delay=${92} style=${{ position: "absolute", left: 0, right: 0, bottom: 0, height: 76, boxSizing: "border-box", padding: "0 28px", display: "flex", alignItems: "center", borderRadius: 16, border: `1.5px solid ${RED}`, background: `${RED}1a`, font: `600 27px/1.2 ${HEAD}` }}>${s.rule}<//>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
// partner limitleri: iki panel, her satir ad + vade + cubuk + tutar (value yoksa pill yazisi)
function CLimits({ s, meta, index, total }) {
  const groups = s.groups || [];
  const max = Math.max(...groups.flatMap((g) => g.items.map((x) => x.value || 0)), 1);
  const p = useT(30, 40);
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, right: 0, top: 200, bottom: 100, display: "grid", gridTemplateColumns: `repeat(${groups.length}, 1fr)`, gap: 28 }}>
        ${groups.map((g, i) => html`<${Pop} key=${i} delay=${14 + i * 10} style=${{ ...glass, position: "relative", overflow: "hidden", boxSizing: "border-box", padding: "30px 36px 22px", display: "flex", flexDirection: "column" }}>
          <div style=${{ position: "absolute", left: 0, top: 0, right: 0, height: 4, background: g.color }} />
          <div style=${{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <span style=${{ font: `600 36px/1.1 ${HEAD}`, color: g.color }}>${g.name}</span>
            <span style=${{ font: `500 21px/1 ${BODY}`, color: muted }}>${g.sub}</span>
          </div>
          <div style=${{ flex: 1, marginTop: 14, display: "flex", flexDirection: "column" }}>
            ${g.items.map((x, k) => html`<div key=${k} style=${{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", borderTop: k ? "1px solid rgba(255,255,255,.1)" : "none" }}>
              <div style=${{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style=${{ font: `600 27px/1 ${HEAD}` }}>${x.name}</span>
                ${x.term && html`<span style=${{ padding: "6px 12px", borderRadius: 99, font: `600 17px/1 ${BODY}`, color: x.hl ? "#07131c" : "rgba(255,255,255,.8)", background: x.hl ? C.amber : "rgba(255,255,255,.1)" }}>${x.term}</span>`}
                <span style=${{ marginLeft: "auto", font: `600 ${x.value ? 32 : 25}px/1 ${HEAD}`, color: x.value ? "#fff" : C.amber }}>${x.show}</span>
              </div>
              ${x.value && html`<div style=${{ marginTop: 11, height: 8, borderRadius: 8, background: "rgba(255,255,255,.08)" }}><div style=${{ width: `${(x.value / max) * 100 * p}%`, height: "100%", borderRadius: 8, background: g.color }} /></div>`}
            </div>`)}
          </div>
        <//>`)}
      </div>
      <${Fade} delay=${70} style=${{ position: "absolute", left: 0, right: 0, bottom: 0, height: 72, boxSizing: "border-box", padding: "0 26px", display: "flex", alignItems: "center", borderRadius: 14, border: `1px solid ${C.amber}66`, background: "rgba(255,181,71,.07)", font: `500 23px/1.3 ${BODY}` }}>${s.note}<//>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
// surec: ustte adimlar, altta iki serit; both = iki partner tipi icin ortak hucre
function CLanes({ s, meta, index, total }) {
  const st = s.steps || [], lanes = s.lanes || [];
  const line = useT(12, 50);
  const cell = (text, color, key, area, delay, shared) => html`<${Pop} key=${key} delay=${delay} y=${18} style=${{ ...glass, ...area, borderRadius: 18, boxSizing: "border-box", padding: "12px 20px", display: "flex", alignItems: "center", border: `1.5px solid ${color}${shared ? "44" : "99"}`, background: `${color}${shared ? "0d" : "1a"}`, font: `500 22px/1.34 ${BODY}` }}><span>${text}</span><//>`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}>
      <${Head} s=${s} size=${60} max=${1500} />
      <div style=${{ position: "absolute", left: 0, right: 0, top: 200, bottom: 100, display: "grid", gridTemplateColumns: `170px repeat(${st.length}, 1fr)`, gridTemplateRows: "112px minmax(0,1fr) minmax(0,1fr)", gap: 14 }}>
        <div style=${{ gridColumn: `2 / span ${st.length}`, gridRow: 1, alignSelf: "start", marginTop: 27, height: 3, width: `${line * 100}%`, background: `linear-gradient(90deg, ${C.green}, ${C.teal})`, opacity: 0.6 }} />
        ${st.map((x, i) => html`<${Pop} key=${"h" + i} delay=${14 + i * 8} style=${{ gridColumn: i + 2, gridRow: 1 }}>
          <div style=${{ width: 56, height: 56, borderRadius: "50%", display: "grid", placeItems: "center", font: `700 26px/1 ${HEAD}`, color: "#07131c", background: C.green, boxShadow: `0 0 26px ${C.green}66` }}>${i + 1}</div>
          <div style=${{ marginTop: 16, font: `600 28px/1.1 ${HEAD}` }}>${x.title}</div>
        <//>`)}
        ${lanes.map((l, r) => html`<${Fade} key=${"l" + r} delay=${20} style=${{ gridColumn: 1, gridRow: r + 2, display: "flex", alignItems: "center", font: `600 28px/1.15 ${HEAD}`, color: l.color }}>${l.name}<//>`)}
        ${st.map((x, i) => x.both ? cell(x.both, "#FFFFFF", "b" + i, { gridColumn: i + 2, gridRow: "2 / span 2" }, 26 + i * 8, true)
          : lanes.map((l, r) => cell(x.lanes[r], l.color, i + "-" + r, { gridColumn: i + 2, gridRow: r + 2 }, 26 + i * 8 + r * 5)))}
      </div>
      <${Fade} delay=${76} style=${{ position: "absolute", left: 0, right: 0, bottom: 0, height: 72, boxSizing: "border-box", padding: "0 26px", display: "flex", alignItems: "center", borderRadius: 14, border: `1px solid ${C.amber}66`, background: "rgba(255,181,71,.07)", font: `500 23px/1.3 ${BODY}` }}>${s.note}<//>
    </div>
    <${Footer} index=${index} total=${total} title=${meta.title} />
  <//>`;
}
function CEqual({ s, meta, index, total }) {
  const bars = s.bars || [], pts = s.points || [];
  const BL = 640, BH = 58, X = 120, Y1 = 400, Y2 = 540;
  const b1 = useT(14, 34), b2 = useT(24, 34), dim = useT(56, 24);
  const bar = (y, p, lab, k) => html`<div key=${k}>
    <div style=${{ position: "absolute", left: X, top: y, width: BL * p, height: BH, borderRadius: 14,
      background: `linear-gradient(90deg, ${C.teal}, ${C.green})`, boxShadow: `0 0 36px ${C.green}55` }} />
    <div style=${{ position: "absolute", left: X + 26, top: y, height: BH, display: "flex", alignItems: "center", font: `600 26px/1 ${HEAD}`, color: "#04121a", opacity: p > 0.6 ? 1 : 0 }}>${lab}</div>
  </div>`;
  return html`<${Frame} dark=${true}>
    <div style=${pad}><${Head} s=${s} size=${64} max=${1500} /></div>
    ${bars[0] != null && bar(Y1, b1, bars[0], 1)}
    ${bars[1] != null && bar(Y2, b2, bars[1], 2)}
    <div style=${{ position: "absolute", left: X, width: BL, top: Y2 + BH + 26, opacity: dim }}>
      <div style=${{ position: "relative", height: 18, borderLeft: "2px solid rgba(255,255,255,.5)", borderRight: "2px solid rgba(255,255,255,.5)" }}>
        <div style=${{ position: "absolute", left: 0, right: 0, top: 8, borderTop: "2px dashed rgba(255,255,255,.5)" }} />
      </div>
      <div style=${{ marginTop: 10, textAlign: "center", font: `500 20px/1 ${BODY}`, letterSpacing: ".14em", textTransform: "uppercase", color: "rgba(255,255,255,.75)" }}>${s.dimLabel || "Same length, same distance"}</div>
    </div>
    ${s.origin && html`<${Fade} delay=${64} style=${{ position: "absolute", left: X, width: BL, top: 760, font: `italic 400 20px/1.45 ${BODY}`, color: "rgba(255,255,255,.6)" }}>${s.origin}<//>`}
    <div style=${{ position: "absolute", left: 880, right: 120, top: 330, display: "flex", flexDirection: "column", gap: 20 }}>
      ${pts.map((p, i) => html`<${Pop} key=${i} delay=${40 + i * 10} style=${{ ...glass, padding: "22px 28px", borderLeft: `5px solid ${p.color || C.teal}` }}>
        <div style=${{ font: `600 17px/1 ${BODY}`, letterSpacing: ".14em", textTransform: "uppercase", color: p.color || C.teal }}>${p.tag}</div>
        <div style=${{ marginTop: 10, font: `500 27px/1.3 ${HEAD}` }}>${p.text}</div>
      <//>`)}
    </div>
    ${s.note && html`<${Fade} delay=${84} style=${{ position: "absolute", left: 120, right: 120, top: 880, padding: "16px 24px", borderRadius: 14, border: "1px solid rgba(255,181,71,.45)",
      background: "rgba(255,181,71,.08)", font: `500 23px/1.4 ${BODY}` }}><span style=${{ color: C.amber, fontWeight: 600 }}>${s.noteLabel || "So"} · </span>${s.note}<//>`}
    <${Footer} index=${index} total=${total} title=${meta.title} />
    ${s.video && html`<${VideoCard} video=${s.video} left=${X} top=${736} width=${BL} />`}
  <//>`;
}

registerSlideTypes({
  "c-cover": CCover, "c-map": CMap, "c-skyline": CSkyline, "c-section": CSection, "c-flow": CFlow,
  "c-tr-map": CTrMap, "c-race": CRace, "c-strip": CStrip, "c-funnel": CFunnel, "c-gauges": CGauges,
  "c-orbit": COrbit, "c-summary": CSummary, "c-real": CReal, "c-duo": CDuo, "c-rally": CRally, "c-ranked": CRanked, "c-partner-map": CPartnerMap, "c-finale": CFinale, "c-plays": CPlays, "c-road": CRoad, "c-country": CCountry, "c-stairs": CStairs,
  "c-bonus": CBonus, "c-limits": CLimits, "c-lanes": CLanes, "c-bubbles": CBubbles, "c-heat": CHeat, "c-priorities": CPriorities, "c-cards": CCards, "c-gap": CGap, "c-region": CRegion, "c-org": COrg, "c-roadmap": CRoadmap, "c-team": CTeam, "c-roles": CRoles, "c-scorecard": CScorecard, "c-pipeline": CPipeline, "c-equal": CEqual,
});
