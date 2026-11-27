/* Scene group B: Outputs, integrations, planning, tools.
   Owns templates: S.gate, S.graph, S.form, S.screen, S.edit, S.check
   Owns terms: 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79
   Everything sits in one block so local helper names cannot collide with other groups' files. */
{
// ---------- local helpers ----------
// Tinted chip with an optional icon. Returns {g, w, h}; positioned with a plain translate (only its opacity is animated).
const bc = (p, x, y, txt, tone, o = {}) => {
  const fs = o.fs || 10, w = o.w || tw(txt, fs, o.mono) + (o.icon ? 30 : 16), h = 20;
  const g = E("g", {transform:`translate(${x},${y})`}, p);
  E("rect", {x:0, y:0, width:w, height:h, rx:6, fill:K[tone + "50"] || K.white, stroke:o.stroke || "none", "stroke-width":1}, g);
  if (o.icon) I(g, o.icon, 12, h / 2, 14, K[tone] || K.grey);
  T(g, o.icon ? 22 : 8, h / 2 + FS(fs) * 0.36, txt, {"font-size":fs, fill:o.fg || K[tone] || K.text, "text-anchor":"start", "font-weight":500, ...(o.mono ? {"font-family":"Roboto Mono, monospace"} : {})});
  return {g, w, h};
};
// Pill with no transform, so GSAP can move it with x/y.
const bm = (p, txt, o) => { const q = pill(p, 0, 0, txt, o); q.g.removeAttribute("transform"); return q; };
// Line with an arrow head at (x2, y2).
const barrow = (p, x1, y1, x2, y2, col = K.line) => {
  const g = E("g", {}, p), a = Math.atan2(y2 - y1, x2 - x1), hl = 6;
  E("line", {x1, y1, x2:x2 - Math.cos(a) * hl * .7, y2:y2 - Math.sin(a) * hl * .7, stroke:col, "stroke-width":1.5, "stroke-linecap":"round"}, g);
  const q = d => [x2 - Math.cos(a + d) * hl, y2 - Math.sin(a + d) * hl];
  const [p1, p2] = [q(.5), q(-.5)];
  E("path", {d:`M${x2} ${y2}L${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}z`, fill:col}, g);
  return g;
};
const halo = {stroke:"#fff", "stroke-width":3, "paint-order":"stroke"};
const MONO = {"font-family":"Roboto Mono, monospace"};

// ---------- templates ----------

// Gate: an allowed item passes a guard to the target; a blocked item stops at the wall. Both outcomes stay on screen.
S.gate = (s, tl, o) => {
  const srcX = 28, gx = 118, tx = 212, y = 32;
  E("line", {x1:gx, y1:6, x2:gx, y2:50, stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"3 4"}, s);
  const src = ring(s, srcX, y, 16, o.src, 18), tgt = ring(s, tx, y, 16, o.tgt, 18);
  [[srcX, o.srcL, K.grey3], [tx, o.tgtL, K.grey3], [gx, o.guardL, K.green]].forEach(([x, l, c]) => l && T(s, x, 66, l, {"font-size":10, fill:c}));
  const guard = I(s, o.guard || "shield", gx, y, 30, K.green);
  const mk = (txt, tone) => bm(s, txt, {fs:10, bg:K[tone], fg:K.white, bold:true, mono:o.mono});
  const goods = (o.good || []).map(t => mk(t, "blue")), bad = o.bad ? mk(o.bad, "red") : null;
  const okc = goods.length ? bc(s, 6, 76, "allowed: " + o.good.join(", "), "green", {icon:"check", mono:o.mono}) : null;
  const nc = bad ? bc(s, 6, 98, "blocked: " + o.bad, "red", {icon:"x", mono:o.mono}) : null;
  tl.set(guard, {opacity:0, scale:.6, svgOrigin:`${gx} ${y}`});
  [okc, nc].forEach(c => c && tl.set(c.g, {opacity:0}, 0));
  resetRing(tl, tgt); resetRing(tl, src);
  goods.forEach(g => tl.set(g.g, {x:Math.max(4, srcX - g.w / 2), y:y - g.h / 2, opacity:0}));
  if (bad) tl.set(bad.g, {x:Math.max(4, srcX - bad.w / 2), y:y - bad.h / 2, opacity:0, rotation:0});
  const passGood = () => {
    goods.forEach((g, i) => tl.to(g.g, {opacity:1, duration:.15}, i ? "<.25" : ">").to(g.g, {x:Math.min(tx - g.w / 2, W - 6 - g.w), duration:1, ease:"power1.inOut"}, "<").to(g.g, {opacity:0, duration:.15}, ">-.1"));
    if (okc){ litRing(tl, tgt, "green"); tl.to(okc.g, {opacity:1, duration:.25}, "<"); }
  };
  const block = () => {
    tl.to(bad.g, {opacity:1, duration:.2}).to(guard, {opacity:1, scale:1, duration:.3, ease:"back.out(2)"}, "<");
    tl.to(bad.g, {x:Math.max(4, gx - 18 - bad.w), duration:.6, ease:"power2.in"});
    tl.to(guard, {scale:1.18, duration:.08, yoyo:true, repeat:1});
    tl.to(bad.g, {y:y + 6, rotation:-6, opacity:0, duration:.45, ease:"power2.out"}, "<").to(nc.g, {opacity:1, duration:.25}, "<");
  };
  litRing(tl, src, "blue");
  if (o.badFirst){ if (bad) block(); passGood(); } else { tl.to(guard, {opacity:1, scale:1, duration:.3}); passGood(); if (bad) block(); }
  hold(tl, 1.4);
};

// Graph: pill nodes joined by labelled edges; a path (or groups of nodes) lights up; optional answer box and bracket.
S.graph = (s, tl, o) => {
  const N = o.nodes.map(([x, y, label, icon]) => {
    const w = tw(label, 10) + (icon ? 34 : 18), p = pill(s, 0, 0, label, {fs:10, bg:K.white, stroke:K.line, rx:9, h:20, w});
    if (icon){ p.t.setAttribute("x", w / 2 + 8); I(p.g, icon, 14, 10, 13, K.grey); }
    p.g.setAttribute("transform", `translate(${x - w / 2},${y - 10})`); return {p, x, y};
  });
  const edges = o.edges.map(([a, b, label, dx, dy, anc]) => {
    const A = N[a], B = N[b];
    const ln = E("line", {x1:A.x, y1:A.y, x2:B.x, y2:B.y, stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(ln, s.firstChild);
    const len = Math.hypot(B.x - A.x, B.y - A.y); ln.setAttribute("stroke-dasharray", len);
    const lt = label ? T(s, (A.x + B.x) / 2 + (dx ?? 12), (A.y + B.y) / 2 + (dy ?? 4), label, {"font-size":10, fill:K.grey3, "text-anchor":anc || "start", "font-style":"italic", ...halo}) : null;
    return {ln, len, lt};
  });
  const q = o.q ? pill(s, 6, 4, o.q, {fs:10, bg:"#F1F3F4", fg:K.text, rx:10, h:20}) : null;
  let ans = null, br = null;
  if (o.answer){
    const L = [].concat(o.answer), w = o.aw || 100, h = L.length * 13 + 9;
    ans = E("g", {}, s); E("rect", {x:o.ax - w / 2, y:o.ay - h / 2, width:w, height:h, rx:6, fill:K.green50}, ans);
    L.forEach((l, i) => T(ans, o.ax, o.ay - h / 2 + 14 + i * 13, l, {"font-size":10, fill:K.green, "font-weight":i ? 500 : 400}));
  }
  if (o.bracket){
    const [bx, y1, y2] = o.bracket;
    br = E("path", {d:`M${bx} ${y1} C ${bx + 16} ${y1}, ${bx + 16} ${y2}, ${bx} ${y2}`, fill:"none", stroke:K.green, "stroke-width":1.5, "stroke-dasharray":"4 3"}, s);
  }
  const notes = (o.notes || []).map(([x, y, t]) => T(s, x, y, t, {"font-size":10, fill:K.grey3, "font-style":"italic", ...halo}));
  tl.set(N.map(n => n.p.g), {opacity:0}).set(edges.map(e => e.ln), {attr:{"stroke-dashoffset":i => edges[i].len, stroke:K.line}}).set(edges.filter(e => e.lt).map(e => e.lt), {opacity:0}).set(N.map(n => n.p.r), {attr:{fill:K.white, stroke:K.line}});
  [ans, br, ...notes].forEach(e => e && tl.set(e, {opacity:0}, 0));
  if (q) tl.from(q.g, {opacity:0, duration:.3});
  const order = o.order || o.nodes.map((_, i) => i);
  order.forEach((i, k) => tl.to(N[i].p.g, {opacity:1, duration:.25}, k ? "<.12" : ">"));
  edges.forEach((e, i) => { tl.to(e.ln, {attr:{"stroke-dashoffset":0}, duration:.4}, i ? "<.2" : ">"); if (e.lt) tl.to(e.lt, {opacity:1, duration:.2}, "<.2"); });
  const groups = (o.path || []).map(g => [].concat(g));
  groups.forEach((grp, k) => {
    grp.forEach((i, j) => {
      tl.to(N[i].p.r, {attr:{fill:K.blue50, stroke:K.blue}, duration:.25}, j ? "<" : (k ? ">.15" : ">.3"));
      if (k > 0) groups[k - 1].forEach(pv => { const ei = o.edges.findIndex(([a, b]) => (a === pv && b === i) || (b === pv && a === i)); if (ei >= 0) tl.to(edges[ei].ln, {attr:{stroke:K.blue}, duration:.25}, "<"); });
    });
  });
  notes.forEach(n => tl.to(n, {opacity:1, duration:.25}, "<"));
  if (br) tl.to(br, {opacity:1, duration:.3});
  if (ans) tl.to(ans, {opacity:1, duration:.3}, br ? "<.1" : ">");
  hold(tl, 1.6);
};

// Form: free text becomes fields, or fields change value (old value stays visible, struck through).
S.form = (s, tl, o) => {
  const mono = o.mono ? MONO : {}, step = o.step || 16, vx = 6 + (o.kw || 60), n = o.fields.length;
  let fy = 4, srcEl = null;
  if (o.text){
    const h = o.text.length * 13 + 8;
    srcEl = E("g", {}, s); E("rect", {x:6, y:4, width:228, height:h, rx:6, fill:K.white, stroke:K.line}, srcEl);
    o.text.forEach((ln, i) => T(srcEl, 14, 18 + i * 13, ln, {"font-size":10, fill:K.text, "text-anchor":"start"}));
    E("path", {d:`M114 ${h + 6} l6 5 l6 -5`, fill:"none", stroke:K.grey3, "stroke-width":1.5, "stroke-linecap":"round", "stroke-linejoin":"round"}, srcEl);
    fy = h + 14;
  }
  const fh = (o.title ? 28 : 15) + (n - 1) * step + 8;
  E("rect", {x:6, y:fy, width:228, height:fh, rx:6, fill:K.white, stroke:K.line}, s);
  if (o.title) T(s, 14, fy + 14, o.title, {"font-size":10, fill:K.grey3, "text-anchor":"start", ...mono});
  const rows = o.fields.map(([k, v, tone, v2, tone2], i) => {
    const y = fy + (o.title ? 28 : 15) + i * step;
    T(s, 14, y, k, {"font-size":10, fill:K.grey, "text-anchor":"start", ...mono});
    const base = {"font-size":10, "text-anchor":"start", "font-weight":500, ...mono};
    const vt = T(s, vx, y, "", {...base, fill:K[tone || "text"] || K.text});
    let nt = null, st = null; const keep = v2 != null && o.keepOld !== false && v;
    if (v2 != null){
      nt = T(s, keep ? vx + tw(v, 10, o.mono) + 10 : vx, y, "", {...base, fill:K[tone2 || "green"]});
      if (keep) st = E("line", {x1:vx, y1:y - 3.5, x2:vx + tw(v, 10, o.mono), y2:y - 3.5, stroke:K.grey3, "stroke-width":1.5}, s);
    }
    return {vt, nt, st, v, v2, keep, tone};
  });
  const chips = (o.chips || []).map(([ic, t, tone]) => bc(s, 0, 0, t, tone, {icon:ic}));
  let cx = 6; chips.forEach(c => { c.g.setAttribute("transform", `translate(${cx},${fy + fh + 8})`); cx += c.w + 6; });
  tl.set(rows.map(r => r.vt), {opacity:1, fill:i => K[rows[i].tone || "text"] || K.text}, 0);
  rows.forEach(r => { if (r.st) tl.set(r.st, {opacity:0}, 0); });
  chips.forEach(c => tl.set(c.g, {opacity:0}, 0));
  if (srcEl) tl.from(srcEl, {opacity:0, duration:.4});
  rows.forEach((r, i) => typeIn(tl, r.vt, r.v, Math.min(.7, Math.max(.2, r.v.length * .05)), i ? ">.12" : ">.2"));
  if (chips[0]) tl.to(chips[0].g, {opacity:1, duration:.25}, ">.2");
  rows.forEach((r, i) => {
    if (r.v2 == null) return;
    if (r.keep){ tl.to(r.vt, {fill:K.grey3, duration:.2}, i ? ">.3" : ">.4").to(r.st, {opacity:1, duration:.2}, "<"); }
    else tl.to(r.vt, {opacity:0, duration:.2}, ">.4");
    typeIn(tl, r.nt, r.v2, Math.min(.6, Math.max(.2, r.v2.length * .05)), ">");
  });
  if (chips[1]) tl.to(chips[1].g, {opacity:1, duration:.25}, ">.2");
  for (let k = 2; k < chips.length; k++) tl.to(chips[k].g, {opacity:1, duration:.25}, ">.1");
  hold(tl, 1.5);
};

// Screen: a pointer operates small windows; a status bar names the current action. The cursor rests away from labels at the end.
S.screen = (s, tl, o) => {
  o.wins.forEach(w => {
    E("rect", {x:w.x, y:w.y, width:w.w, height:w.h, rx:6, fill:K.white, stroke:K.line}, s);
    E("rect", {x:w.x, y:w.y, width:w.w, height:15, rx:6, fill:K.hair}, s); E("rect", {x:w.x, y:w.y + 8, width:w.w, height:7, fill:K.hair}, s);
    T(s, w.x + 8, w.y + 12, w.title, {"font-size":10, fill:K.grey, "text-anchor":"start"});
    if (w.url) E("rect", {x:w.x + 66, y:w.y + 3.5, width:w.w - 74, height:8, rx:4, fill:K.white}, s);
  });
  const els = o.ui.map(([x, y, label, kind, w]) => {
    const g = E("g", {}, s), btn = kind === "btn";
    const r = E("rect", {x, y, width:w, height:18, rx:4, fill:btn ? K.blue : K.white, stroke:btn ? "none" : K.line, "stroke-width":1}, g);
    const t = T(g, btn ? x + w / 2 : x + 7, y + 13, label, {"font-size":10, fill:btn ? K.white : K.grey3, "text-anchor":btn ? "middle" : "start"});
    const ty = kind === "in" ? T(g, x + 7, y + 13, "", {"font-size":10, fill:K.text, "text-anchor":"start", "font-weight":500}) : null;
    return {g, r, t, ty, x, y, w, btn};
  });
  const outs = (o.results || []).map(([x, y, t]) => bc(s, x, y, t, "green", {icon:"check"}));
  const flash = E("rect", {x:6, y:4, width:228, height:88, rx:6, fill:K.blue, opacity:0}, s);
  E("rect", {x:6, y:96, width:228, height:20, rx:6, fill:K.s2, stroke:K.hair}, s);
  I(s, "robot", 17, 106, 13, K.grey3);
  const logs = o.steps.map(st => st.log ? T(s, 28, 110, st.log, {"font-size":10, fill:K.text, "text-anchor":"start", ...MONO}) : null);
  const ptr = E("path", {d:"M0 0l0 13 3.5-3.2 2.6 5.6 2.2-1-2.6-5.4 4.8-.3z", fill:K.text, stroke:"#fff", "stroke-width":1}, s);
  const ripple = E("circle", {cx:0, cy:0, r:7, fill:"none", stroke:K.blue, "stroke-width":1.5, opacity:0}, s);
  tl.set(ptr, {x:o.start[0], y:o.start[1]}).set(logs.filter(Boolean), {opacity:0}).set(flash, {opacity:0}); outs.forEach(c => tl.set(c.g, {opacity:0}));
  els.forEach(e => { tl.set(e.r, {attr:{fill:e.btn ? K.blue : K.white, stroke:e.btn ? "none" : K.line}}, 0); tl.set(e.t, {opacity:1, fill:e.btn ? K.white : K.grey3, "font-weight":400}, 0); });
  let prevLog = null;
  const moveTo = (e) => {
    const tx = e.x + Math.min(10, e.w * .25), ty = e.y + 15;
    tl.to(ptr, {x:tx, y:ty, duration:.45, ease:"power2.inOut"});
    return [tx, ty];
  };
  const press = (tx, ty) => tl.set(ripple, {attr:{cx:tx, cy:ty}, opacity:1, scale:.5, svgOrigin:`${tx} ${ty}`}).to(ripple, {scale:1.7, opacity:0, duration:.35});
  o.steps.forEach((st, k) => {
    if (logs[k]){ if (prevLog) tl.to(prevLog, {opacity:0, duration:.1}); tl.to(logs[k], {opacity:1, duration:.15}, prevLog ? "<" : ">"); prevLog = logs[k]; }
    if (st.k === "shot") tl.to(flash, {opacity:.18, duration:.1}).to(flash, {opacity:0, duration:.25});
    else if (st.k === "click"){
      const e = els[st.i], [tx, ty] = moveTo(e); press(tx, ty);
      if (st.fill) tl.to(e.r, {attr:{fill:K.blue50, stroke:K.blue}, duration:.15}, "<").to(e.t, {fill:K.blue700, "font-weight":500, duration:.15}, "<");
    }
    else if (st.k === "type"){
      const e = els[st.i], [tx, ty] = moveTo(e); press(tx, ty);
      tl.to(e.t, {opacity:0, duration:.1}, "<").to(e.r, {attr:{stroke:K.blue}, duration:.15}, "<");
      typeIn(tl, e.ty, st.text, .5, ">");
      tl.to(e.r, {attr:{stroke:K.line}, duration:.1});
    }
    else if (st.k === "result") tl.to(outs[st.r].g, {opacity:1, duration:.25});
    else if (st.k === "rest") tl.to(ptr, {x:st.x, y:st.y, duration:.5, ease:"power2.inOut"});
  });
  hold(tl, 1.4);
};

// Edit: a line is flagged and replaced by a better one. Before, flag and after stay stacked on the held frame.
S.edit = (s, tl, o) => {
  E("rect", {x:6, y:4, width:228, height:112, rx:6, fill:K.white, stroke:K.line}, s);
  if (o.title) T(s, 14, 20, o.title, {"font-size":10, fill:K.grey3, "text-anchor":"start"});
  const font = o.mono ? MONO : {};
  const aw = tw(o.before, 10, o.mono);
  const hl = E("rect", {x:12, y:28, width:aw + 4, height:18, rx:3, fill:K[o.hl || "red50"]}, s);
  const a = T(s, 14, 41, o.before, {"font-size":10, fill:K.text, "text-anchor":"start", ...font});
  const flag = pill(s, 14, 52, o.flag, {fs:10, bg:K[o.flagTone || "red"], fg:K.white, bold:true, rx:4, h:20});
  const b = T(s, 14, 90, o.after, {"font-size":10, fill:K.green, "text-anchor":"start", "font-weight":500, ...font});
  const ok = I(s, "check", Math.min(14 + tw(o.after, 10, o.mono) + 16, 222), 86, 15, K.green);
  tl.set([b, ok, flag.g], {opacity:0}).set(hl, {opacity:0}).set(a, {opacity:1, fill:K.text});
  if (o.typeBefore) typeIn(tl, a, o.before, Math.min(1, o.before.length * .04), ">");
  tl.to(hl, {opacity:1, duration:.25}, ">.3").to(flag.g, {opacity:1, duration:.25}, "<");
  tl.to(a, {fill:K.grey3, duration:.2}, ">.4");
  typeIn(tl, b, o.after, Math.min(1, o.after.length * .04), ">"); tl.set(b, {opacity:1}, "<");
  tl.to(ok, {opacity:1, duration:.2});
  hold(tl, 1.5);
};

// Checklist: rows get ticked / crossed / scored.
S.check = (s, tl, o) => {
  if (o.title) T(s, 10, 14, o.title, {"font-size":10, fill:K.grey3, "text-anchor":"start"});
  const n = o.rows.length, y0 = o.title ? 24 : 8, gap = Math.min(20, (112 - y0 - 12) / Math.max(1, n - 1 || 1));
  const rows = o.rows.map(([label, res, extra], i) => {
    const y = y0 + i * gap, cx = 10;
    E("rect", {x:cx, y, width:13, height:13, rx:3, fill:K.white, stroke:K.grey3}, s);
    const t = T(s, cx + 21, y + 10.5, label, {"font-size":10, fill:K.text, "text-anchor":"start"});
    const tone = res === "x" ? "red" : res === "!" ? "amber" : "green";
    const mk = I(s, res === "x" ? "x" : res === "!" ? "warn" : "check", cx + 6.5, y + 6.5, 15, K[tone]);
    const ex = extra ? bc(s, o.ex || 150, y - 3, extra, tone) : null;
    return {t, mk, ex};
  });
  const score = o.score ? T(s, 230, 70, o.score, {"font-size":18, fill:K.text, "text-anchor":"end", "font-weight":500}) : null;
  rows.forEach(r => { tl.set(r.mk, {opacity:0, scale:.5, transformOrigin:"50% 50%"}).set(r.t, {opacity:o.reveal ? 0 : 1}); if (r.ex) tl.set(r.ex.g, {opacity:0}); });
  if (score) tl.set(score, {opacity:0});
  if (o.reveal) tl.to(rows.map(r => r.t), {opacity:1, duration:.2, stagger:.2});
  rows.forEach(r => { tl.to(r.mk, {opacity:1, scale:1, duration:.25, ease:"back.out(3)"}, ">.2"); if (r.ex) tl.to(r.ex.g, {opacity:1, duration:.2}, "<"); });
  if (score) tl.to(score, {opacity:1, duration:.3});
  hold(tl, 1.5);
};

// ---------- one-off scenes ----------

// 48 Agentic RAG: first search looks outdated, so the agent chooses a new search and verifies.
X.b_loop = (s, tl) => {
  cap(s, "Searched again after finding the first result outdated");
  const q = pill(s, 6, 4, "What is the travel cap?", {fs:10, bg:"#F1F3F4", fg:K.text, rx:10, h:20});
  const row = (y, ql, rtxt, rtone, ric) => {
    const r = ring(s, 18, y, 11, "search", 13), qp = pill(s, 36, y - 10, ql, {fs:10, bg:K.white, stroke:K.line, rx:8, h:20});
    const rc = bc(s, 234 - (tw(rtxt, 10) + 30), y - 10, rtxt, rtone, {icon:ric});
    const ar = barrow(s, 36 + qp.w + 4, y, 234 - (tw(rtxt, 10) + 30) - 4, y, K.grey3);
    return {r, qp, rc, ar};
  };
  const r1 = row(40, "travel cap", "Outdated?", "amber", "warn"), r2 = row(82, "latest cap", "Verified", "green", "check");
  const loop = E("g", {}, s);
  E("path", {d:"M193 52 C193 62, 18 54, 18 70", fill:"none", stroke:K.amber, "stroke-width":1.5, "stroke-dasharray":"4 3"}, loop);
  T(loop, 105, 62, "search again", {"font-size":10, fill:K.amber, "font-weight":500, ...halo});
  const ans = bc(s, 6, 98, "Answer from the latest policy", "green", {icon:"check"});
  const first = [r1.r.g, r1.qp.g, r1.ar, r1.rc.g], second = [r2.r.g, r2.qp.g, r2.ar, r2.rc.g];
  tl.set([...first, ...second, loop, ans.g], {opacity:0}, 0);
  tl.from(q.g, {opacity:0, duration:.3});
  tl.to(first.slice(0, 3), {opacity:1, duration:.25, stagger:.12}).to(r1.rc.g, {opacity:1, duration:.25});
  tl.to(loop, {opacity:1, duration:.3}, ">.3");
  tl.to(second.slice(0, 3), {opacity:1, duration:.25, stagger:.12}, ">.2").to(r2.rc.g, {opacity:1, duration:.25});
  tl.to(ans.g, {opacity:1, duration:.3});
  hold(tl, 1.6);
};

// 51 Function Calling: one named function, structured arguments, a returned result.
X.b_call = (s, tl) => {
  cap(s, "One named function gets filled-in inputs");
  const u = pill(s, 6, 4, "Weather in Oslo?", {fs:10, bg:"#F1F3F4", fg:K.text, rx:10, h:20});
  const card = E("g", {}, s); E("rect", {x:6, y:30, width:196, height:22, rx:6, fill:K.blue50, stroke:K.blue100}, card);
  const ct = T(card, 14, 45, "", {"font-size":10, fill:K.blue700, "text-anchor":"start", "font-weight":500, ...MONO});
  const fn = E("g", {}, s); const fr = E("rect", {x:6, y:62, width:112, height:22, rx:6, fill:K.white, stroke:K.line}, fn);
  I(fn, "code", 19, 73, 14, K.grey); T(fn, 30, 77, "getWeather()", {"font-size":10, fill:K.text, "text-anchor":"start", ...MONO});
  const ar = barrow(s, 122, 73, 156, 73, K.green); const rl = T(s, 139, 66, "returns", {"font-size":10, fill:K.green});
  const res = bc(s, 160, 62, "12°C, rain", "green");
  const rep = bc(s, 6, 94, "Oslo is 12°C with rain", "green", {icon:"check"});
  tl.set([card, fn, ar, rl, res.g, rep.g], {opacity:0}, 0);
  tl.from(u.g, {opacity:0, duration:.3});
  tl.to(card, {opacity:1, duration:.2}, ">.2"); typeIn(tl, ct, 'getWeather({city: "Oslo"})', .9, ">");
  tl.to(fn, {opacity:1, duration:.25}, ">.3").to(fr, {attr:{stroke:K.blue}, duration:.2}, "<");
  tl.to([ar, rl, res.g], {opacity:1, duration:.3, stagger:.15}, ">.3");
  tl.to(rep.g, {opacity:1, duration:.3}, ">.3");
  hold(tl, 1.6);
};

// 52 Tool Calling: the model chooses one tool from several.
X.b_tools = (s, tl) => {
  cap(s, "The model chose the calculator from three tools");
  const u = pill(s, 6, 4, "What is 18 × 23?", {fs:10, bg:"#F1F3F4", fg:K.text, rx:10, h:20});
  const hint = T(s, 232, 18, "choice among three", {"font-size":10, fill:K.blue700, "text-anchor":"end", "font-weight":500});
  const defs = [[48, "calc", "Calculator"], [120, "search", "Search"], [192, "clock", "Calendar"]];
  const R = defs.map(([x, ic, l]) => { const r = ring(s, x, 52, 17, ic, 20); const t = T(s, x, 86, l, {"font-size":10, fill:K.grey}); return {r, t}; });
  const bg = E("g", {}, s); E("circle", {cx:62, cy:38, r:7, fill:K.white}, bg); I(bg, "check", 62, 38, 12, K.green);
  const res = bc(s, 6, 94, "18 × 23 = 414", "green", {icon:"check"});
  tl.set(hint, {opacity:0}, 0).set([res.g, bg], {opacity:0}, 0); R.forEach(o => { resetRing(tl, o.r); tl.set([o.r.g, o.t], {opacity:1}); });
  tl.from(u.g, {opacity:0, duration:.3}).from(R.map(o => [o.r.g, o.t]).flat(), {opacity:0, duration:.25, stagger:.06}, ">.2");
  tl.to(hint, {opacity:1, duration:.2}, ">.4");
  litRing(tl, R[0].r, "blue", ">.2"); tl.to(R[0].t, {fill:K.blue700, "font-weight":700, duration:.2}, "<");
  tl.to(R[0].r.c, {attr:{"stroke-width":3.5}, duration:.2}, "<").to(bg, {opacity:1, duration:.25}, "<");
  tl.to(res.g, {opacity:1, duration:.3}, ">.3");
  hold(tl, 1.6);
};

// 53 API: a request crosses a defined interface and an answer comes back.
X.b_api = (s, tl) => {
  cap(s, "Request in, answer out, through a defined interface");
  const a = ring(s, 30, 52, 16, "phone", 18), b = ring(s, 210, 52, 16, "flight", 18);
  T(s, 30, 82, "App", {"font-size":10, fill:K.grey3}); T(s, 210, 82, "Airline", {"font-size":10, fill:K.grey3});
  E("line", {x1:46, y1:52, x2:194, y2:52, stroke:K.line, "stroke-width":2, "stroke-dasharray":"2 5", "stroke-linecap":"round"}, s);
  const band = E("g", {}, s); E("rect", {x:104, y:30, width:32, height:44, rx:6, fill:K.blue50, stroke:K.blue100}, band);
  T(band, 120, 56, "API", {"font-size":10, fill:K.blue700, "font-weight":500});
  const rq = bm(s, "Ask flight status", {fs:10, bg:K.blue, fg:K.white, bold:true, h:20}), rs = bm(s, "On time", {fs:10, bg:K.green, fg:K.white, bold:true, h:20});
  tl.set(rq.g, {x:6, y:8, opacity:0}).set(rs.g, {x:234 - rs.w, y:94, opacity:0}); resetRing(tl, a); resetRing(tl, b);
  litRing(tl, a, "blue");
  tl.to(rq.g, {opacity:1, duration:.2}, ">.1").to(rq.g, {x:234 - rq.w, duration:1, ease:"power1.inOut"});
  tl.to(band, {scale:1.08, svgOrigin:"120 52", duration:.12, yoyo:true, repeat:1}, "<.4");
  litRing(tl, b, "blue");
  tl.to(rs.g, {opacity:1, duration:.2}, ">.2").to(rs.g, {x:6, duration:1, ease:"power1.inOut"});
  litRing(tl, a, "green");
  hold(tl, 1.6);
};

// 54 Webhook: polling keeps asking; a webhook pushes once, when the event happens.
X.b_hook = (s, tl) => {
  cap(s, "The event is pushed instead of asked for");
  T(s, 6, 14, "Polling: the CRM keeps asking", {"font-size":10, fill:K.grey3, "text-anchor":"start"});
  T(s, 6, 70, "Webhook: the form pushes the event", {"font-size":10, fill:K.blue700, "text-anchor":"start", "font-weight":500});
  const f1 = ring(s, 24, 38, 13, "list", 15), c1 = ring(s, 216, 38, 13, "table", 15), f2 = ring(s, 24, 96, 13, "list", 15), c2 = ring(s, 216, 96, 13, "table", 15);
  const p1 = bm(s, "new? no", {fs:10, bg:K.hair, fg:K.grey, h:20}), p2 = bm(s, "new? no", {fs:10, bg:K.hair, fg:K.grey, h:20});
  const ev = bm(s, "event", {fs:10, bg:K.amber, fg:K.white, bold:true, h:20});
  [f1, c1, f2, c2].forEach(r => resetRing(tl, r));
  tl.set(p1.g, {x:150, y:28, opacity:0}).set(p2.g, {x:150, y:28, opacity:0}).set(ev.g, {x:44, y:86, opacity:0});
  tl.to(p1.g, {opacity:1, duration:.15}).to(p1.g, {x:52, duration:.6, ease:"power1.inOut"});
  tl.to(p2.g, {opacity:1, duration:.15}).to(p2.g, {x:122, duration:.6, ease:"power1.inOut"}, ">-.1");
  tl.to(ev.g, {opacity:1, duration:.2}, ">.4").to(ev.g, {x:216 - 13 - 6 - ev.w, duration:.8, ease:"power1.inOut"});
  litRing(tl, f2, "amber", "<"); litRing(tl, c2, "green");
  hold(tl, 1.6);
};

// 55 Workflow Automation: trigger, condition, two branches; the taken one lights.
X.b_flow = (s, tl) => {
  cap(s, "A rule decides which branch runs");
  const tr = ring(s, 30, 60, 15, "list", 17), cd = ring(s, 92, 60, 15, "filter", 17), y1 = ring(s, 152, 22, 13, "mail", 15), n1 = ring(s, 152, 98, 13, "table", 15);
  T(s, 30, 88, "New form", {"font-size":10, fill:K.grey3}); T(s, 92, 88, "Budget over 500?", {"font-size":10, fill:K.grey3, wrap:70});
  const l1 = T(s, 172, 26, "Email sales", {"font-size":10, fill:K.grey3, "text-anchor":"start"}), l2 = T(s, 172, 102, "Add row", {"font-size":10, fill:K.grey3, "text-anchor":"start"});
  const eT = E("line", {x1:45, y1:60, x2:77, y2:60, stroke:K.line, "stroke-width":1.5}, s);
  const eY = E("line", {x1:103, y1:50, x2:141, y2:28, stroke:K.line, "stroke-width":1.5}, s), eN = E("line", {x1:103, y1:70, x2:141, y2:92, stroke:K.line, "stroke-width":1.5}, s);
  const yl = T(s, 128, 27, "yes", {"font-size":10, fill:K.green, "font-weight":500, ...halo}), nl = T(s, 130, 102, "no", {"font-size":10, fill:K.grey3, ...halo});
  const pk = E("circle", {cx:0, cy:0, r:5, fill:K.blue}, s);
  [tr, cd, y1, n1].forEach(r => resetRing(tl, r));
  tl.set(pk, {x:30, y:60, opacity:1}).set(l1, {fill:K.grey3}).set(eY, {attr:{stroke:K.line}});
  litRing(tl, tr, "blue");
  tl.to(pk, {x:92, duration:.6, ease:"power1.inOut"}); litRing(tl, cd, "amber");
  tl.to(pk, {x:152, y:22, duration:.7, ease:"power1.inOut"}, ">.3").to(eY, {attr:{stroke:K.green}, duration:.4}, "<");
  litRing(tl, y1, "green"); tl.to(l1, {fill:K.green, duration:.2}, "<").to(nl, {opacity:.5, duration:.2}, "<");
  tl.to(pk, {opacity:0, duration:.2});
  hold(tl, 1.6);
};

// 61 Planning: a goal split into ordered steps; each step names what it needs.
X.b_plan = (s, tl) => {
  cap(s, "Steps ordered by what each one needs");
  const goal = pill(s, 6, 4, "Goal: plan a weekend trip", {fs:10, bg:K.blue50, fg:K.blue, bold:true, rx:10, h:20});
  const defs = [["1", "Pick dates", "starts here", "green"], ["2", "Book travel", "needs 1", "amber"], ["3", "Make itinerary", "needs 2", "amber"]];
  E("line", {x1:17, y1:44, x2:17, y2:90, stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"3 4"}, s);
  const R = defs.map(([n, t, tag, tone], i) => {
    const y = 34 + i * 28, g = E("g", {}, s);
    E("circle", {cx:17, cy:y + 10, r:9, fill:K.blue}, g); T(g, 17, y + 14, n, {"font-size":10, fill:K.white, "font-weight":500});
    const p = pill(g, 34, y, t, {fs:10, bg:K.white, stroke:K.line, rx:8, h:20});
    const c = bc(s, 150, y, tag, tone, {w:tw(tag, 10) + 16});
    return {g, c};
  });
  tl.set(R.flatMap(r => [r.g, r.c.g]), {opacity:0}, 0);
  tl.from(goal.g, {opacity:0, duration:.3});
  R.forEach((r, i) => { tl.to(r.g, {opacity:1, duration:.25}, ">.25"); tl.to(r.c.g, {opacity:1, duration:.25}, ">.1"); });
  hold(tl, 1.6);
};

// 67 Tool Result: the reply travels back to the model, which then answers.
X.b_back = (s, tl) => {
  cap(s, "The tool result comes back to the model");
  const a = ring(s, 28, 46, 16, "robot", 18), b = ring(s, 212, 46, 16, "box", 18);
  T(s, 28, 80, "Agent", {"font-size":10, fill:K.grey3}); T(s, 212, 80, "Orders", {"font-size":10, fill:K.grey3});
  const rq = bm(s, "get_order(101)", {fs:10, bg:K.blue50, fg:K.blue, bold:true, mono:true, h:20}), rs = bm(s, "status: shipped", {fs:10, bg:K.green, fg:K.white, bold:true, mono:true, h:20});
  const a1 = barrow(s, 56, 31, 186, 31, K.blue100), a2 = barrow(s, 186, 60, 56, 60, K.green100);
  const ans = bc(s, 6, 92, "Reply: your order has shipped", "green", {icon:"check"});
  [a, b].forEach(r => resetRing(tl, r));
  tl.set(rq.g, {x:56, y:6, opacity:0}).set(rs.g, {x:234 - 48 - rs.w, y:35, opacity:0}).set([a1, a2], {opacity:0}).set(ans.g, {opacity:0});
  litRing(tl, a, "blue");
  tl.to(a1, {opacity:1, duration:.2}).to(rq.g, {opacity:1, duration:.2}, "<").to(rq.g, {x:186 - rq.w, duration:.8, ease:"power1.inOut"});
  litRing(tl, b, "blue");
  tl.to(a2, {opacity:1, duration:.2}, ">.2").to(rs.g, {opacity:1, duration:.2}, "<").to(rs.g, {x:56, duration:.8, ease:"power1.inOut"});
  litRing(tl, a, "green");
  tl.to(ans.g, {opacity:1, duration:.3}, ">.2");
  hold(tl, 1.6);
};

// 68 MCP: one standard plug connects one app to several servers.
X.b_mcp = (s, tl) => {
  cap(s, "One standard plug connects the app to many servers");
  const host = ring(s, 24, 52, 16, "forum", 18); T(s, 24, 84, "AI app", {"font-size":10, fill:K.grey3});
  const plug = pill(s, 58, 42, "MCP", {fs:10, bg:K.blue, fg:K.white, bold:true, rx:10, h:20, w:40});
  const defs = [["Files server", "folder", 10, false], ["Calendar server", "clock", 42, false], ["More servers", "db", 74, true]];
  const S2 = defs.map(([t, ic, y, ghost]) => {
    const w = tw(t, 10) + 30, c = bc(s, 234 - w, y, t, "text", {icon:ic, stroke:ghost ? K.grey3 : K.line, fg:K.text});
    if (ghost) c.g.firstChild.setAttribute("stroke-dasharray", "3 3");
    const ln = E("path", {d:`M98 52 C 112 52, ${234 - w - 18} ${y + 10}, ${234 - w - 3} ${y + 10}`, fill:"none", stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(ln, s.firstChild);
    return {c, ln, ghost};
  });
  const lnH = E("line", {x1:40, y1:52, x2:58, y2:52, stroke:K.line, "stroke-width":1.5}, s);
  T(s, 120, 114, "Any compatible server plugs in", {"font-size":10, fill:K.grey3});
  const pk = E("circle", {r:4, fill:K.blue}, s);
  resetRing(tl, host); tl.set(pk, {opacity:0}).set(S2.map(x => x.c.g), {opacity:0}).set(S2.map(x => x.ln), {attr:{stroke:K.line}}).set(plug.g, {opacity:0});
  litRing(tl, host, "blue");
  tl.to(plug.g, {opacity:1, duration:.25}, ">.1");
  S2.forEach((x, i) => {
    tl.set(pk, {x:98, y:52, opacity:1}, i ? "<.25" : ">").to(pk, {x:234 - (tw(defs[i][0], 10) + 30), y:defs[i][2] + 10, duration:.5, ease:"power1.in"}, "<").to(x.ln, {attr:{stroke:K.blue100}, duration:.3}, "<");
    tl.set(pk, {opacity:0}).to(x.c.g, {opacity:x.ghost ? .6 : 1, duration:.25}, "<");
  });
  hold(tl, 1.6);
};

// 69 MCP Server: the provider side, offering tools, resources and prompts.
X.b_server = (s, tl) => {
  cap(s, "A server offers tools, resources and prompts");
  const app = ring(s, 26, 60, 16, "forum", 18); T(s, 26, 90, "AI app", {"font-size":10, fill:K.grey3});
  const box = E("g", {}, s); E("rect", {x:64, y:6, width:170, height:108, rx:8, fill:K.s2, stroke:K.line}, box);
  const head = bc(s, 72, 12, "MCP server", "blue", {icon:"server"});
  const ar = barrow(s, 46, 60, 62, 60, K.grey3);
  const defs = [["puzzle", "Tools", "search_files", true], ["doc", "Resources", "policy doc", false], ["chat", "Prompts", "summarize", false]];
  const R = defs.map(([ic, l, ex, mono], i) => {
    const y = 40 + i * 24, g = E("g", {}, s);
    E("rect", {x:72, y, width:154, height:20, rx:6, fill:K.white, stroke:K.line}, g);
    I(g, ic, 84, y + 10, 14, K.blue); T(g, 98, y + 14.5, l, {"font-size":10, fill:K.text, "text-anchor":"start", "font-weight":500});
    T(g, 218, y + 14.5, ex, {"font-size":10, fill:K.grey3, "text-anchor":"end", ...(mono ? MONO : {})});
    return g;
  });
  resetRing(tl, app); tl.set([box, head.g, ar, ...R], {opacity:0});
  litRing(tl, app, "blue"); tl.to(ar, {opacity:1, duration:.2}).to(box, {opacity:1, duration:.3}, "<").to(head.g, {opacity:1, duration:.25});
  R.forEach(g => tl.to(g, {opacity:1, duration:.3}, ">.25"));
  hold(tl, 1.6);
};

// 70 MCP Client: a small piece inside the AI app reaches outward to the server.
X.b_client = (s, tl) => {
  cap(s, "The client sits inside the app and reaches out");
  const host = E("g", {}, s); E("rect", {x:6, y:6, width:112, height:108, rx:8, fill:K.s2, stroke:K.line}, host);
  T(host, 14, 22, "AI app", {"font-size":10, fill:K.grey, "text-anchor":"start", "font-weight":500});
  const m = E("g", {}, s); E("rect", {x:14, y:32, width:96, height:22, rx:6, fill:K.white, stroke:K.line}, m); I(m, "brain", 26, 43, 14, K.grey); T(m, 38, 47, "Model", {"font-size":10, fill:K.text, "text-anchor":"start"});
  const mc = E("g", {}, s); const cr = E("rect", {x:14, y:65, width:96, height:22, rx:6, fill:K.blue50, stroke:K.blue}, mc); I(mc, "link", 26, 76, 14, K.blue); T(mc, 38, 80, "MCP client", {"font-size":10, fill:K.blue700, "text-anchor":"start", "font-weight":500});
  const dn = barrow(s, 62, 56, 62, 63, K.grey3);
  const sv = ring(s, 208, 76, 16, "server", 18); T(s, 208, 106, "MCP server", {"font-size":10, fill:K.grey3});
  E("line", {x1:110, y1:76, x2:192, y2:76, stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"3 4"}, s);
  const rq = bm(s, "tools?", {fs:10, bg:K.blue, fg:K.white, bold:true, h:20}), rs = bm(s, "3 tools", {fs:10, bg:K.green, fg:K.white, bold:true, h:20});
  resetRing(tl, sv); tl.set([m, mc, dn], {opacity:0}).set(rq.g, {x:122, y:44, opacity:0}).set(rs.g, {x:122, y:82, opacity:0}).set(host, {opacity:0});
  tl.to(host, {opacity:1, duration:.3}).to([m, dn, mc], {opacity:1, duration:.25, stagger:.2});
  tl.to(cr, {attr:{stroke:K.blue}, duration:.1});
  tl.to(rq.g, {opacity:1, duration:.2}, ">.2").to(rq.g, {x:132, duration:.5}); litRing(tl, sv, "blue", "<.3");
  tl.to(rs.g, {opacity:1, duration:.25}, ">.2");
  hold(tl, 1.6);
};

// 71 MCP Resource: read-only text flows back to the app.
X.b_resource = (s, tl) => {
  cap(s, "The app reads the policy text from the server");
  const app = ring(s, 26, 20, 16, "forum", 18), sv = ring(s, 214, 20, 16, "server", 18);
  T(s, 26, 50, "AI app", {"font-size":10, fill:K.grey3}); T(s, 208, 50, "MCP server", {"font-size":10, fill:K.grey3});
  const arr = barrow(s, 192, 20, 46, 20, K.blue);
  const card = E("g", {}, s); E("rect", {x:0, y:0, width:92, height:38, rx:6, fill:K.white, stroke:K.blue}, card);
  T(card, 8, 15, "Travel policy", {"font-size":10, fill:K.text, "text-anchor":"start", "font-weight":500});
  [[22, 76], [30, 58]].forEach(([y, w]) => E("rect", {x:8, y, width:w, height:4, rx:2, fill:K.hair}, card));
  const note = bc(s, 6, 98, "Read-only content, read as context", "blue", {icon:"lock"});
  resetRing(tl, app); resetRing(tl, sv);
  tl.set(card, {x:140, y:58, opacity:0}).set([note.g, arr], {opacity:0});
  litRing(tl, sv, "blue");
  tl.to(arr, {opacity:1, duration:.25}).to(card, {opacity:1, duration:.25}, "<");
  tl.to(card, {x:8, duration:.9, ease:"power1.inOut"});
  litRing(tl, app, "green"); tl.to(note.g, {opacity:1, duration:.3}, ">.1");
  hold(tl, 1.6);
};

// 72 MCP Tool: a callable action with inputs; a row comes back.
X.b_tool = (s, tl) => {
  cap(s, "A tool call runs an action and returns a row");
  const call = E("g", {}, s); E("rect", {x:6, y:6, width:200, height:22, rx:6, fill:K.blue50, stroke:K.blue100}, call);
  const ct = T(call, 14, 21, "", {"font-size":10, fill:K.blue700, "text-anchor":"start", "font-weight":500, ...MONO});
  const sh = ring(s, 28, 58, 15, "table", 17); T(s, 28, 86, "Sheet", {"font-size":10, fill:K.grey3});
  const d1 = barrow(s, 28, 30, 28, 41, K.grey3), d2 = barrow(s, 46, 58, 62, 58, K.grey3);
  const row = E("g", {}, s); E("rect", {x:66, y:44, width:168, height:28, rx:6, fill:K.green50, stroke:K.green}, row);
  [["Acme", 74], ["Ana", 130], ["open", 184]].forEach(([t, x]) => T(row, x, 62, t, {"font-size":10, fill:K.text, "text-anchor":"start", "font-weight":500}));
  [122, 176].forEach(x => E("line", {x1:x, y1:50, x2:x, y2:66, stroke:K.green100, "stroke-width":1}, row));
  const lab = T(s, 150, 88, "returned row", {"font-size":10, fill:K.green, "font-weight":500});
  const fin = bc(s, 6, 96, "Action ran, one row came back", "green", {icon:"check"});
  resetRing(tl, sh); tl.set([call, d1, d2, row, lab, fin.g], {opacity:0});
  tl.to(call, {opacity:1, duration:.2}); typeIn(tl, ct, 'search_sheet(query: "Acme")', .9, ">");
  tl.to(d1, {opacity:1, duration:.2}, ">.2"); litRing(tl, sh, "blue");
  tl.to(d2, {opacity:1, duration:.2}, ">.3").to(row, {opacity:1, duration:.3}, "<").to(lab, {opacity:1, duration:.25}, "<.1");
  tl.to(fin.g, {opacity:1, duration:.3}, ">.3");
  hold(tl, 1.6);
};

// 66 Tool Schema: the same call is rejected without the required field and accepted with it.
X.b_schema = (s, tl) => {
  cap(s, "The schema checks the shape of the call, not whether to send it");
  const panel = (y, head, line, msg, tone) => {
    const g = E("g", {}, s);
    E("rect", {x:6, y, width:228, height:48, rx:6, fill:K[tone + "50"], stroke:K[tone]}, g);
    T(g, 14, y + 13, head, {"font-size":10, fill:K[tone], "text-anchor":"start", "font-weight":700});
    const ln = T(g, 14, y + 27, "", {"font-size":10, fill:K.text, "text-anchor":"start", ...MONO});
    const m = T(g, 14, y + 41, msg, {"font-size":10, fill:K[tone], "text-anchor":"start", "font-weight":500});
    return {g, ln, line, m};
  };
  const a = panel(2, "Before: rejected", "send_email  to: (missing)", "Required recipient missing", "red");
  const b = panel(53, "After: accepted", "send_email  to: ana@example.com", "Valid input", "green");
  const note = T(s, 120, 114, "Schema checks shape, not intent", {"font-size":10, fill:K.grey3});
  tl.set([a.g, b.g, note], {opacity:0}, 0);
  tl.to(a.g, {opacity:1, duration:.3}); a.ln.textContent = a.line;
  tl.to(b.g, {opacity:1, duration:.3}, ">.5"); b.ln.textContent = b.line;
  tl.to(note, {opacity:1, duration:.3}, ">.3");
  hold(tl, 1.6);
};

// 77 Agent Framework: ready-made parts plug into an agent that you run.
X.b_stack = (s, tl) => {
  cap(s, "A framework supplies parts for building an agent");
  T(s, 6, 12, "Framework parts", {"font-size":10, fill:K.grey3, "text-anchor":"start"});
  const defs = [["brain", "Model", 20], ["puzzle", "Tools", 48], ["db", "Memory", 76]];
  const ag = ring(s, 134, 58, 17, "robot", 20); T(s, 134, 90, "Your agent", {"font-size":10, fill:K.grey3});
  const run = ring(s, 214, 58, 15, "play", 17); T(s, 214, 88, "Run", {"font-size":10, fill:K.grey3});
  const B2 = defs.map(([ic, l, y]) => {
    const c = bc(s, 6, y, l, "text", {icon:ic, w:78, stroke:K.line, fg:K.text});
    const ln = E("path", {d:`M84 ${y + 10} C 104 ${y + 10}, 100 58, 116 58`, fill:"none", stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(ln, s.firstChild);
    return {c, ln};
  });
  const ln2 = E("line", {x1:152, y1:58, x2:198, y2:58, stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(ln2, s.firstChild);
  resetRing(tl, ag); resetRing(tl, run); tl.set(B2.map(b => b.c.g), {opacity:0}).set(B2.map(b => b.ln), {attr:{stroke:K.line}});
  B2.forEach((b, i) => { tl.to(b.c.g, {opacity:1, duration:.25}, i ? ">.15" : ">"); tl.to(b.ln, {attr:{stroke:K.blue}, duration:.3}, "<"); });
  litRing(tl, ag, "blue", ">.1"); litRing(tl, run, "green", ">.5");
  tl.to(ln2, {attr:{stroke:K.green}, duration:.3}, "<");
  hold(tl, 1.6);
};

const bx = k => (s, tl) => X[k](s, tl);

Object.assign(SPEC, {
  46: Sc("graph", {nodes:[[62, 16, "Maya", "person"], [62, 60, "Project Atlas", "folder"], [62, 104, "Vendor North", "box"]], edges:[[0, 1, "manages"], [1, 2, "uses"]], path:[0, 1, 2], answer:["two connections", "away"], ax:188, ay:60, aw:92, bracket:[120, 16, 104]}),
  47: (s, tl) => { cap(s, "Following the links finds the supporting vendor"); S.graph(s, tl, {q:"Vendor for Maya's project?", nodes:[[58, 44, "Maya", "person"], [58, 74, "Atlas", "folder"], [58, 104, "Vendor North", "box"]], edges:[[0, 1], [1, 2]], path:[0, 1, 2], answer:["Answer:", "Vendor North", "reached by", "following links"], ax:182, ay:78, aw:100, bracket:[116, 44, 104]}); },
  48: bx("b_loop"),
  49: (s, tl) => { cap(s, "Messy text becomes a consistent form"); S.form(s, tl, {text:["Hi, Sam from Acme here.", "Need 15 licences by Friday."], fields:[["Name", "Sam"], ["Company", "Acme"], ["Quantity", "15"], ["Due", "Friday"]], kw:70, step:14}); },
  50: (s, tl) => { cap(s, "A schema rejects bad data and accepts valid data"); S.form(s, tl, {title:"Rule: quantity must be a number", fields:[["company", "Acme"], ["quantity", "fifteen", "red", "15", "green"], ["due", "Friday"]], kw:70, chips:[["x", "Rejected", "red"], ["check", "Accepted", "green"]]}); },
  51: bx("b_call"),
  52: bx("b_tools"),
  53: bx("b_api"),
  54: bx("b_hook"),
  55: bx("b_flow"),
  61: bx("b_plan"),
  62: (s, tl) => { cap(s, "A failed step led to a revised plan"); S.check(s, tl, {reveal:true, title:"Plan, run, revise", rows:[["1 Read data", "ok", "ran: 1,240 rows"], ["2 Check totals", "x", "mismatch"], ["2b Fix, re-check", "ok", "ran: totals ok"], ["3 Draft update", "ok"]], ex:128}); },
  63: (s, tl) => { cap(s, "Self-review flagged a vague line before sending"); S.edit(s, tl, {title:"Self-review of a draft", before:"We will be sending it soon-ish.", flag:"vague, no date", flagTone:"amber", after:"Your refund ships by Friday."}); },
  64: (s, tl) => { cap(s, "A failed test exposed the wrong formula"); S.edit(s, tl, {title:"Test: total should be 950", mono:true, before:"=SUM(B2:B4) → 720", flag:"test fails: expected 950", after:"=SUM(B2:B5) → 950"}); },
  65: P([{i:"robot", l:"Refund 450"}, {i:"hand", l:"Human approves"}, {i:"tick", l:"Executed"}], [["light", 0], ["go", 1, "amber"], ["wait", .8], ["light", 1, "green"], ["go", 2, "green"]], {cap:"The refund waits until a person approves"}),
  66: bx("b_schema"),
  67: bx("b_back"),
  68: bx("b_mcp"),
  69: bx("b_server"),
  70: bx("b_client"),
  71: bx("b_resource"),
  72: bx("b_tool"),
  73: (s, tl) => { cap(s, "Clicks and typing across an app and a website"); S.screen(s, tl, {start:[116, 86], wins:[{x:6, y:4, w:108, h:88, title:"Desktop app"}, {x:126, y:4, w:108, h:88, title:"Website"}], ui:[[12, 24, "Customer ID", "in", 96], [12, 48, "Search", "btn", 52], [132, 24, "Name", "in", 96], [132, 48, "Save", "btn", 44]], results:[[12, 68, "Ana, active"], [132, 68, "Saved"]], steps:[{k:"shot", log:"screenshot"}, {k:"type", i:0, text:"C-1042", log:"type: \"C-1042\""}, {k:"click", i:1, log:"click: Search"}, {k:"result", r:0, log:"read result"}, {k:"type", i:2, text:"Ana", log:"type: \"Ana\""}, {k:"click", i:3, log:"click: Save"}, {k:"result", r:1, log:"done"}, {k:"rest", x:204, y:62}]}); },
  74: (s, tl) => { cap(s, "The agent works only inside the browser page"); S.screen(s, tl, {start:[200, 70], wins:[{x:6, y:4, w:228, h:88, title:"Browser", url:true}], ui:[[14, 24, "Under 150", "chip", 72], [96, 24, "Fri to Sun", "chip", 74], [14, 46, "Lake View Inn, 4.5 stars", "chip", 158]], results:[[14, 68, "Saved to shortlist"]], steps:[{k:"click", i:0, fill:true, log:"click: price filter"}, {k:"click", i:1, fill:true, log:"click: dates"}, {k:"click", i:2, fill:true, log:"open listing"}, {k:"result", r:0, log:"save to shortlist"}, {k:"rest", x:204, y:52}]}); },
  75: (s, tl) => { cap(s, "The code actually ran and returned 16.0"); S.edit(s, tl, {title:"Generated code, then run", mono:true, typeBefore:true, before:"sum([12,15,21])/3", flag:"run it", flagTone:"blue", hl:"blue50", after:"Result: 16.0"}); },
  76: (s, tl) => { cap(s, "The calculation ran; the secret read was blocked"); S.gate(s, tl, {src:"code", srcL:"Script", guard:"lock", guardL:"sandbox wall", tgt:"terminal", tgtL:"Output", good:["sum = 48"], bad:"read ~/secrets", mono:true}); },
  77: bx("b_stack"),
  78: (s, tl) => { cap(s, "Independent jobs run together, then merge"); S.graph(s, tl, {nodes:[[42, 60, "Collect", "db"], [122, 24, "Validate", "check"], [122, 96, "Charts", "monitor"], [198, 60, "Slides", "layers"]], edges:[[0, 1], [0, 2], [1, 3], [2, 3]], path:[0, [1, 2], 3], notes:[[122, 64, "in parallel"]]}); },
  79: (s, tl) => { cap(s, "State records exactly where the run is now"); S.form(s, tl, {mono:true, title:"state.json (current run)", fields:[["status", "\"pending\"", "amber", "\"done\"", "green"], ["steps_done", "1", "text", "3", "green"], ["last_tool", "\"search\"", "text", "\"write\"", "green"]], kw:84}); },
});
}
