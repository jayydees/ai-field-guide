/* Scene group A: Foundations, prompting, training, retrieval. Canvas is 240x120.
   Owns templates: S.chat, S.cut, S.verify, S.reorder, S.scatter, S.network, S.fan, S.quant, X.sort, X.nextword, X.sliders, X.race, X.compute, X.local, X.openweight
   Owns terms: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41, 43, 44, 45 */

// Local helpers (prefixed so they never collide with other groups' files).
const aMono = {"font-family":"Roboto Mono, monospace"};
const aArr = (p, x1, y, x2, c = K.grey3) => E("path", {d:`M${x1} ${y}H${x2 - 1}m-4 -4 4 4-4 4`, fill:"none", stroke:c, "stroke-width":1.6, "stroke-linecap":"round", "stroke-linejoin":"round"}, p);
const aArrD = (p, x, y1, y2, c = K.grey3) => E("path", {d:`M${x} ${y1}V${y2 - 1}m-4 -4 4 4 4-4`, fill:"none", stroke:c, "stroke-width":1.6, "stroke-linecap":"round", "stroke-linejoin":"round"}, p);
const aHead = (s, text, tone = "blue", y = 12) => T(s, 120, y, text, {fill:K[tone], "font-weight":700});
const aHide = (tl, ...els) => tl.set(els.flat(), {opacity:0}, 0);
const aIn = (tl, els, pos, o = {}) => tl.to(els, {opacity:1, duration:.3, ...o}, pos);
// A dot that follows a path (path must be attached when the timeline plays).
const aAlong = (tl, pth, dot, dur, pos) => {
  const o = {p:0};
  tl.fromTo(o, {p:0}, {p:1, duration:dur, ease:"power1.inOut", onUpdate:() => { const pt = pth.getPointAtLength(o.p * pth.getTotalLength()); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); }}, pos);
};

// Chat: optional top layer (system rule / examples), user bubble, optional chips, assistant reply lines.
S.chat = (s, tl, o) => {
  const lh = 13.5, gap = 6; let y = 5;
  const first = [], reveal = [];
  let layerG = null;
  if (o.layer){
    const L = o.layer, tone = L.tone || "blue", h = 11 + (L.lines.length + 1) * lh;
    layerG = E("g", {}, s);
    E("rect", {x:6, y, width:228, height:h, rx:8, fill:K[tone + "50"], stroke:K[tone], "stroke-opacity":.45}, layerG);
    T(layerG, 14, y + 5 + lh, L.label, {fill:K[tone], "font-weight":700, "text-anchor":"start"});
    L.lines.forEach((t, i) => T(layerG, 14, y + 5 + (i + 2) * lh, t, {fill:K.text, "text-anchor":"start"}));
    y += h + gap;
  }
  const uw = Math.min(228, tw(o.user, 10) + 18), ux = 234 - uw;
  const ub = E("g", {}, s); E("rect", {x:ux, y, width:uw, height:20, rx:10, fill:"#F1F3F4"}, ub);
  const ut = T(ub, ux + 9, y + 14.5, "", {"text-anchor":"start", fill:K.text});
  y += 20 + gap;
  let chips = [];
  if (o.chips){
    const ps = o.chips.map(c => pill(s, 0, 0, c, {fs:10, pad:10, bg:K.green50, fg:K.green, bold:true, rx:9}));
    let x = 234 - ps.reduce((a, p) => a + p.w + 4, -4);
    ps.forEach(p => { p.g.setAttribute("transform", `translate(${x},${y - 2})`); x += p.w + 4; });
    chips = ps.map(p => p.g); y += 20 + gap - 2;
  }
  const av = E("circle", {cx:14, cy:y + 8, r:6, fill:K.blue}, s);
  let tag = null;
  if (o.tag){ tag = pill(s, 26, y - 1, o.tag, {fs:10, pad:10, bg:K.blue50, fg:K.blue, bold:true, rx:9}); y += 22; }
  const parts = o.reply.map((r, i) => typeof r === "string" ? {t:r} : r);
  let lastW = 0;
  const segs = parts.map((r, i) => {
    const t = T(s, 26, y + 11 + i * lh, r.t, {"text-anchor":"start", fill:r.tone ? K[r.tone] : K.text, "font-weight":r.tone ? 500 : 400});
    lastW = tw(r.t, 10); return t;
  });
  const ok = o.ok ? I(s, "check", Math.min(26 + lastW + 12, 226), y + 11 + (parts.length - 1) * lh - 4, 14, K.green) : null;
  const rule = o.rule ? T(s, 120, 113, o.rule, {fill:K.grey3}) : null;
  aHide(tl, layerG || [], ub, chips, av, tag ? tag.g : [], segs, ok || [], rule || []);
  if (layerG) tl.to(layerG, {opacity:1, duration:.35});
  tl.to(ub, {opacity:1, duration:.15}, layerG ? ">.25" : ">");
  typeIn(tl, ut, o.user, Math.min(1.3, o.user.length * .035), ">.05");
  if (chips.length) tl.to(chips, {opacity:1, duration:.25, stagger:.3}, ">.3");
  tl.to([av, ...(tag ? [tag.g] : [])], {opacity:1, duration:.2}, ">.3");
  segs.forEach((t, i) => tl.to(t, {opacity:1, duration:.3}, i ? ">.3" : ">.2"));
  if (ok) tl.to(ok, {opacity:1, duration:.25});
  if (rule) tl.to(rule, {opacity:1, duration:.3});
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Cut: a word is cut into labelled pieces.
S.cut = (s, tl, o) => {
  const cw = 11 * .61, ww = o.word.length * cw + 20, x0 = 120 - ww / 2;
  const word = E("g", {}, s); E("rect", {x:x0, y:12, width:ww, height:26, rx:7, fill:K.white, stroke:K.line}, word);
  T(word, 120, 29.5, o.word, {fill:K.text, ...aMono});
  const tones = [["blue50", "blue"], ["green50", "green"], ["amber50", "amber"], ["red50", "red"]];
  let at = x0 + 10; const cutsX = [], widths = o.parts.map(t => t.length * cw + 14), total = widths.reduce((a, b) => a + b, 0) + 8 * (o.parts.length - 1);
  let fx = 120 - total / 2;
  const tiles = o.parts.map((txt, i) => {
    const w = widths[i], [bg, fg] = tones[i % 4];
    const g = E("g", {}, s); E("rect", {x:0, y:0, width:w, height:26, rx:7, fill:K[bg], stroke:K[fg], "stroke-opacity":.4}, g);
    T(g, w / 2, 17.5, txt, {fill:K[fg], "font-weight":500, ...aMono});
    const lb = T(s, 0, 0, "token", {fill:K.grey3});
    const from = at; at += txt.length * cw; if (i < o.parts.length - 1) cutsX.push(at);
    const to = fx; fx += w + 8; return {g, w, from, to, lb};
  });
  const cuts = cutsX.map(x => E("line", {x1:x, y1:10, x2:x, y2:40, stroke:K.blue, "stroke-width":1.5, "stroke-dasharray":"3 3"}, s));
  const sc = I(s, "cut", 0, 0, 18, K.blue);
  const arrow = aArrD(s, 120, 42, 58);
  tl.set(cuts, {opacity:0}, 0).set(sc, {x:x0 + 10, y:10, opacity:1}, 0).set(arrow, {opacity:0}, 0);
  tiles.forEach(t => { tl.set(t.g, {x:t.from, y:12, opacity:0}, 0); tl.set(t.lb, {attr:{x:t.to + t.w / 2, y:100}, opacity:0}, 0); });
  cutsX.forEach((x, i) => tl.to(sc, {x, duration:.45}).to(cuts[i], {opacity:1, duration:.12}));
  tl.to(sc, {x:x0 + ww, opacity:0, duration:.3});
  tl.to(word, {opacity:.45, duration:.2}).to(cuts, {opacity:0, duration:.2}, "<").to(arrow, {opacity:1, duration:.2}, "<");
  tiles.forEach((t, i) => tl.to(t.g, {opacity:1, x:t.to, y:62, duration:.55, ease:"back.out(1.4)"}, i ? "<.12" : ">"));
  tl.to(tiles.map(t => t.lb), {opacity:1, duration:.3});
  const n = T(s, 120, 116, o.note, {fill:K.grey3}); tl.set(n, {opacity:0}, 0).to(n, {opacity:1, duration:.3});
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Tokenization is a process: text -> tokens -> IDs, three visible states.
X.a_tokenize = (s, tl) => {
  const rows = [["text", 26], ["tokens", 62], ["IDs", 100]];
  rows.forEach(([l, y]) => T(s, 8, y, l, {fill:K.grey3, "text-anchor":"start"}));
  const toks = ["I", "am", "a", "human"], ids = ["#40", "#939", "#261", "#5888"], cw = 11 * .61;
  const sent = T(s, 62, 26, "", {fill:K.text, "text-anchor":"start", ...aMono});
  const tones = [["blue50", "blue"], ["green50", "green"], ["amber50", "amber"], ["red50", "red"]];
  let x = 62; const tiles = toks.map((t, i) => {
    const w = t.length * cw + 14, [bg, fg] = tones[i];
    const g = E("g", {}, s); E("rect", {x:0, y:0, width:w, height:24, rx:6, fill:K[bg], stroke:K[fg], "stroke-opacity":.4}, g);
    T(g, w / 2, 16, t, {fill:K[fg], "font-weight":500, ...aMono});
    const id = T(s, x + w / 2, 100, ids[i], {fill:K.text, ...aMono});
    const o = {g, x, id}; x += w + 14; return o;
  });
  const a1 = aArrD(s, 36, 32, 46, K.grey3), a2 = aArrD(s, 36, 70, 86, K.grey3);
  aHide(tl, a1, a2, tiles.map(t => t.g), tiles.map(t => t.id));
  tiles.forEach(t => tl.set(t.g, {x:t.x, y:44}, 0));
  typeIn(tl, sent, "I am a human", .7, ">.2");
  tl.to([a1], {opacity:1, duration:.2});
  tiles.forEach((t, i) => tl.to(t.g, {opacity:1, duration:.25}, i ? "<.12" : ">"));
  tl.to([a2], {opacity:1, duration:.2}, ">.1");
  tiles.forEach((t, i) => tl.to(t.id, {opacity:1, duration:.25}, i ? "<.12" : ">"));
  cap(s, "Tokenizing: text, then tokens, then IDs");
  hold(tl, 1.6);
};

// Chunking: a document is split into overlapping passages that can each be searched.
X.a_chunks = (s, tl) => {
  T(s, 12, 13, "handbook.pdf", {fill:K.grey3, "text-anchor":"start", ...aMono});
  const strip = E("g", {}, s);
  const sec = [0, 1, 2, 3].map(i => E("rect", {x:12 + i * 54, y:20, width:54, height:24, fill:i === 1 || i === 2 ? K.amber50 : K.white, stroke:K.line}, strip));
  [0, 1, 2, 3].forEach(i => T(strip, 12 + i * 54 + 27, 36, "Part " + (i + 1), {fill:K.grey}));
  const spec = [["Chunk 1", 12, "blue"], ["Chunk 2", 66, "green"], ["Chunk 3", 120, "amber"]];
  const bars = spec.map(([l, x, tone], i) => {
    const g = E("g", {}, s); E("rect", {x, y:0, width:108, height:16, rx:5, fill:K[tone + "50"], stroke:K[tone], "stroke-opacity":.5}, g);
    T(g, x + 54, 12, l, {fill:K[tone], "font-weight":500}); return g;
  });
  const sh = sec.slice(1, 3);
  const note = T(s, 120, 113, "Parts 2 and 3 sit in two chunks", {fill:K.amber});
  const cuts = [1, 2, 3].map(i => E("line", {x1:12 + i * 54, y1:18, x2:12 + i * 54, y2:46, stroke:K.blue, "stroke-width":1.5, "stroke-dasharray":"3 3"}, s));
  tl.set(sh, {attr:{fill:K.white}}, 0).set(cuts, {opacity:0}, 0).set(note, {opacity:0}, 0);
  bars.forEach((b, i) => tl.set(b, {y:50 + i * 17, opacity:0}, 0));
  tl.to(cuts, {opacity:1, duration:.2, stagger:.2}).to(cuts, {opacity:0, duration:.2}, ">.3");
  bars.forEach((b, i) => tl.to(b, {opacity:1, y:50 + i * 17, duration:.4}, i ? "<.25" : ">"));
  tl.to(sh, {attr:{fill:K.amber50}, duration:.3}).to(note, {opacity:1, duration:.3}, "<");
  cap(s, "Long document split into overlapping passages");
  hold(tl, 1.6);
};

// Verify: a claim with a citation is checked against a source. good=true finds the line, false does not.
S.verify = (s, tl, o) => {
  const b = E("g", {}, s);
  E("rect", {x:6, y:5, width:228, height:34, rx:10, fill:K.white, stroke:K.line}, b);
  const ct = E("text", {x:14, y:27, "font-size":FS(10), fill:K.text, "text-anchor":"start"}, b);
  E("tspan", {}, ct).textContent = o.claim + " ";
  const val = E("tspan", {"font-weight":700, fill:K.text}, ct); val.textContent = o.val;
  const cx = 216;
  const cite = E("g", {}, b); E("circle", {cx, cy:22, r:8, fill:K.blue50}, cite); T(cite, cx, 26, "1", {fill:K.blue, "font-weight":700});
  const doc = E("g", {}, s); E("rect", {x:6, y:46, width:228, height:70, rx:8, fill:K.white, stroke:K.line}, doc);
  T(doc, 14, 62, o.src, {fill:K.grey3, "text-anchor":"start", ...aMono});
  const rows = [76, 92, 108], bw = [150, 120, 140];
  let hl = null, found = null;
  const bars = rows.map((y, i) => {
    if (o.good && i === 1){
      hl = E("rect", {x:12, y:y - 9, width:tw(o.line, 10) + 10, height:15, rx:4, fill:K.green50}, doc);
      found = T(doc, 17, y + 2, o.line, {fill:K.green, "font-weight":500, "text-anchor":"start"}); return null;
    }
    return E("rect", {x:14, y:y - 3, width:bw[i], height:5, rx:2.5, fill:K.hair}, doc);
  });
  const mag = I(s, "search", 0, 0, 20, K.blue);
  const res = pill(s, 0, 0, o.good ? "Match" : "No match", {fs:10, bg:o.good ? K.green50 : K.red50, fg:o.good ? K.green : K.red, bold:true, rx:9, pad:12});
  res.g.setAttribute("transform", `translate(${14 + tw(o.src, 10, true) + 12},50)`);
  const link = o.good ? E("path", {d:`M${cx} 32V${rows[1] - 2}H${14 + tw(o.line, 10) + 14}`, fill:"none", stroke:K.green, "stroke-width":1.5, "stroke-dasharray":"3 3"}, s) : null;
  aHide(tl, mag, res.g, link || [], hl || [], found || []);
  tl.set(val, {fill:K.text, attr:{"text-decoration":"none"}}, 0).set(mag, {x:200, y:70}, 0);
  tl.to(cite, {scale:1.25, svgOrigin:`${cx} 22`, duration:.18, yoyo:true, repeat:1});
  tl.to(mag, {opacity:1, duration:.2});
  rows.forEach((y, i) => { tl.to(mag, {y:y - 2, x:i === 1 && o.good ? 170 : 200, duration:.45}); });
  if (o.good){ tl.to([hl, found], {opacity:1, duration:.2}, "<-.2"); }
  tl.to(mag, {opacity:0, duration:.2});
  tl.to(res.g, {opacity:1, duration:.3});
  if (o.good) tl.to(val, {fill:K.green, duration:.2}, "<").to(link, {opacity:1, duration:.3}, "<");
  else tl.to(val, {fill:K.red, duration:.2}, "<").set(val, {attr:{"text-decoration":"line-through"}}, "<");
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Reorder: named result rows get re-ranked; the best one moves up and keeps a "was #N" tag.
S.reorder = (s, tl, o) => {
  const n = o.cards.length, pitch = n > 3 ? 18 : 22, rh = pitch - 2, y0 = 27;
  const q = E("g", {}, s); E("rect", {x:6, y:4, width:228, height:18, rx:9, fill:K.white, stroke:K.line}, q);
  T(q, 14, 17, o.query, {fill:K.text, "text-anchor":"start"});
  const slotY = i => y0 + i * pitch, order = o.rank;
  const hlSet = new Set((o.hl || []).map(w => w.toLowerCase()));
  const rows = o.cards.map((c, i) => {
    const g = E("g", {}, s), win = i === o.ans;
    const r = E("rect", {x:6, y:0, width:228, height:rh, rx:6, fill:K.white, stroke:K.line, "stroke-width":1}, g);
    const t = E("text", {x:36, y:rh / 2 + 4, "font-size":FS(10), fill:K.text, "text-anchor":"start"}, g);
    c.split(" ").forEach((w, k, a) => { const ts = E("tspan", hlSet.has(w.toLowerCase()) ? {fill:K.amber, "font-weight":700} : {}, t); ts.textContent = w + (k < a.length - 1 ? " " : ""); });
    let was = null; if (win && o.was){ was = T(g, 36 + tw(c, 10) + 10, rh / 2 + 4, o.was, {fill:K.amber, "font-weight":700, "text-anchor":"start"}); }
    let bar = null, fill = null, sc = null;
    if (o.bars){ E("rect", {x:166, y:rh / 2 - 3, width:60, height:6, rx:3, fill:K.hair}, g); fill = E("rect", {x:166, y:rh / 2 - 3, width:0, height:6, rx:3, fill:win ? K.green : K.blue}, g); }
    if (o.scores){ sc = T(g, 226, rh / 2 + 4, o.scores[i], {fill:win ? K.green : K.grey, "font-weight":500, "text-anchor":"end", ...aMono}); }
    return {g, r, was, fill, sc, win};
  });
  order.forEach((ci, slot) => T(s, 14, slotY(slot) + rh / 2 + 4, "#" + (slot + 1), {fill:K.grey3, "text-anchor":"start", ...aMono}));
  const scan = E("rect", {x:5, y:0, width:230, height:rh + 2, rx:7, fill:"none", stroke:K.blue, "stroke-width":1.6}, s);
  const badge = pill(s, 0, 0, o.badge, {fs:10, bg:K.green50, fg:K.green, bold:true, rx:9, pad:14});
  badge.g.setAttribute("transform", `translate(${120 - badge.w / 2},${y0 + n * pitch + 3})`);
  const sl = i => i;  // initial slot = card index
  rows.forEach((r, i) => { tl.set(r.g, {x:0, y:slotY(i), opacity:o.show ? 1 : 0}, 0); if (r.was) tl.set(r.was, {opacity:0}, 0); if (r.fill) tl.set(r.fill, {attr:{width:0}}, 0); if (r.sc) tl.set(r.sc, {opacity:0}, 0); tl.set(r.r, {attr:{stroke:K.line, "stroke-width":1}}, 0); });
  tl.set(scan, {opacity:0, y:slotY(0) - 1}, 0).set(badge.g, {opacity:0}, 0);
  rows.forEach((r, i) => tl.to(r.g, {opacity:1, duration:.25}, i ? "<.1" : ">"));
  tl.to(scan, {opacity:1, duration:.1});
  rows.forEach((r, i) => {
    tl.to(scan, {y:slotY(i) - 1, duration:i ? .3 : .05});
    if (r.fill) tl.to(r.fill, {attr:{width:60 * o.bars[i]}, duration:.35}, "<.1");
    if (r.sc) tl.to(r.sc, {opacity:1, duration:.25}, "<.1");
    tl.to({}, {duration:.15});
  });
  tl.to(scan, {opacity:0, duration:.15});
  const w = rows[o.ans];
  tl.to(w.g, {opacity:.2, duration:.15});
  rows.forEach((r, i) => tl.to(r.g, {y:slotY(order.indexOf(i)), duration:.8, ease:"power3.inOut"}, i ? "<" : ">"));
  tl.to(w.g, {opacity:1, duration:.2});
  tl.to(w.r, {attr:{stroke:K.green, "stroke-width":1.8, fill:K.green50}, duration:.25});
  if (w.was) tl.to(w.was, {opacity:1, duration:.25}, "<");
  tl.to(badge.g, {opacity:1, duration:.3}, "<.1");
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Scatter: data points with a learned line (fit), a vector as an arrow (vec), or nearest neighbours (nn).
S.scatter = (s, tl, o) => {
  if (o.mode === "fit"){
    const ox = 34, oy = 92;
    E("line", {x1:ox, y1:oy, x2:228, y2:oy, stroke:K.line, "stroke-width":1.5}, s); E("line", {x1:ox, y1:oy, x2:ox, y2:16, stroke:K.line, "stroke-width":1.5}, s);
    T(s, 6, 12, "Sales", {fill:K.grey3, "text-anchor":"start"}); T(s, 140, 112, "Ad spend", {fill:K.grey3});
    const pts = [[20, 13], [36, 18], [52, 28], [70, 29], [88, 41], [106, 42], [122, 53], [138, 56]];
    const dots = pts.map(([x, y]) => E("circle", {cx:ox + x, cy:oy - y, r:3.2, fill:K.grey3}, s));
    const line = E("line", {x1:ox + 6, y1:oy - 8, x2:ox + 170, y2:oy - 70.6, stroke:K.blue, "stroke-width":2.2, "stroke-linecap":"round"}, s);
    const lab = T(s, 56, 12, "Line learned from data", {fill:K.blue, "text-anchor":"start", "font-weight":500});
    const nx = ox + 160, ny = oy - 66.8;
    const drop = E("line", {x1:nx, y1:ny + 6, x2:nx, y2:oy - 24, stroke:K.blue, "stroke-width":1.3, "stroke-dasharray":"3 3"}, s);
    const nd = E("circle", {cx:nx, cy:ny, r:5.5, fill:K.white, stroke:K.blue, "stroke-width":2.2}, s);
    const res = T(s, nx, oy - 11, "prediction", {fill:K.blue, "font-weight":500});
    aHide(tl, lab, drop, nd, res);
    tl.set(dots, {opacity:0, scale:0, transformOrigin:"50% 50%"}, 0).set(line, {opacity:0, rotation:-16, svgOrigin:`${ox + 88} ${oy - 39}`}, 0);
    tl.to(dots, {opacity:1, scale:1, duration:.2, stagger:.12});
    tl.to(line, {opacity:1, duration:.2}).to(line, {rotation:0, duration:.8, ease:"elastic.out(1,.6)"}, "<").to(lab, {opacity:1, duration:.3}, "<.3");
    tl.to(nd, {opacity:1, duration:.3}).to([drop, res], {opacity:1, duration:.3});
  } else if (o.mode === "vec"){
    const wp = pill(s, 8, 6, o.word, {fs:10, bg:K.white, stroke:K.line, rx:9, pad:16});
    const nums = T(s, 8, 44, "", {fill:K.blue, "text-anchor":"start", ...aMono});
    const ox = 30, oy = 108;
    E("line", {x1:ox, y1:oy, x2:112, y2:oy, stroke:K.line, "stroke-width":1.5}, s); E("line", {x1:ox, y1:oy, x2:ox, y2:60, stroke:K.line, "stroke-width":1.5}, s);
    E("line", {x1:ox, y1:oy, x2:62, y2:90, stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"2 3"}, s);
    const arr = E("line", {x1:ox, y1:oy, x2:ox, y2:oy, stroke:K.blue, "stroke-width":2.5, "stroke-linecap":"round"}, s);
    const head = E("circle", {cx:96, cy:70, r:4.5, fill:K.blue}, s);
    const note = T(s, 124, 84, "Numbers locate one point in space", {fill:K.text, "text-anchor":"start", wrap:108});
    aHide(tl, wp.g, head, note);
    tl.to(wp.g, {opacity:1, duration:.3});
    typeIn(tl, nums, o.nums, 1.1, ">.2");
    tl.to(arr, {attr:{x2:96, y2:70}, duration:.8, ease:"power2.out"}, "<.3").to(head, {opacity:1, duration:.2}).to(note, {opacity:1, duration:.3});
  } else {
    const C = [[34, 34, K.blue], [84, 40, K.green], [52, 76, K.amber]];
    const dots = [];
    C.forEach(([x, y, c], ci) => [[0, 0], [9, 6], [-8, 7], [6, -8], [-7, -6]].forEach(([dx, dy]) => dots.push({d:E("circle", {cx:x + dx, cy:y + dy, r:3, fill:c, opacity:.55}, s), ci})));
    const qx = 44, qy = 40;
    const q = E("circle", {cx:qx, cy:qy, r:5.5, fill:K.white, stroke:K.text, "stroke-width":2}, s);
    const rings = [14, 24].map(r => E("circle", {cx:qx, cy:qy, r, fill:"none", stroke:K.blue, "stroke-width":1, opacity:0}, s));
    T(s, 124, 12, "nearest matches", {fill:K.grey3, "text-anchor":"start"});
    const res = o.results.map((t, i) => pill(s, 124, 20 + i * 27, t, {fs:10, bg:K.white, stroke:K.line, rx:9, pad:14}).g);
    T(s, 120, 114, "2D sketch of stored vectors", {fill:K.grey3});
    tl.set(q, {opacity:0, scale:2, svgOrigin:`${qx} ${qy}`}, 0).set(rings, {opacity:0, scale:.3, svgOrigin:`${qx} ${qy}`}, 0).set(res, {opacity:0, x:134}, 0).set(dots.map(x => x.d), {opacity:.5, attr:{r:3}}, 0);
    tl.to(q, {opacity:1, scale:1, duration:.4, ease:"back.out(2)"});
    rings.forEach(r => tl.to(r, {opacity:.6, scale:1, duration:.4}, "<.15").to(r, {opacity:0, duration:.3}));
    tl.to(dots.filter(x => x.ci === 0).map(x => x.d), {opacity:1, attr:{r:4.2}, duration:.3, stagger:.06});
    tl.to(res, {opacity:1, x:124, duration:.3, stagger:.15});
  }
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Network: "layers" shows features growing layer by layer; "learn" shows a wrong answer, adjusted connections, a right answer.
S.network = (s, tl, o) => {
  const learn = o.mode === "learn";
  const cols = learn ? [66, 106, 146] : [48, 75, 102, 129, 156];
  const ys = learn ? [[24, 48, 72], [16, 38, 60, 82], [28, 68]] : cols.map((_, c) => [26, 44, 62, 80]);
  const iy = learn ? 48 : 53;
  const inp = ring(s, 24, iy, 14, o.input || "pets", 18);
  const nodes = cols.map((x, c) => ys[c].map(y => E("circle", {cx:x, cy:y, r:4.5, fill:K.white, stroke:K.grey3, "stroke-width":1.5}, s)));
  const edges = [], lg = E("g", {}, s); s.insertBefore(lg, s.firstChild);
  ys[0].forEach(y => edges.push(E("line", {x1:38, y1:iy, x2:cols[0] - 4.5, y2:y, stroke:K.line, "stroke-width":1}, lg)));
  for (let c = 0; c < cols.length - 1; c++) ys[c].forEach(y1 => ys[c + 1].forEach(y2 => edges.push(E("line", {x1:cols[c] + 4.5, y1, x2:cols[c + 1] - 4.5, y2, stroke:K.line, "stroke-width":1}, lg))));
  const last = cols[cols.length - 1];
  const wrongP = learn ? pill(s, 0, 0, "Dog", {fs:10, bg:K.red50, fg:K.red, bold:true, rx:9, pad:32}) : null;
  if (wrongP) wrongP.t.setAttribute("x", wrongP.w / 2 + 7);
  const rightP = pill(s, 0, 0, o.right, {fs:10, bg:K.green50, fg:K.green, bold:true, rx:9, pad:28});
  rightP.t.setAttribute("x", rightP.w / 2 + 7);
  const ox = learn ? 180 : 172;
  rightP.g.setAttribute("transform", `translate(${ox},${learn ? 58 : iy - 9})`);
  let wrongIc = null, rightIc = I(s, "check", ox + 12, learn ? 67 : iy, 13, K.green);
  if (learn){ wrongP.g.setAttribute("transform", `translate(${ox},26)`); wrongIc = I(s, "x", ox + 12, 35, 13, K.red); }
  const feats = (o.features || []).map(([i, f]) => T(s, cols[i], 104, f, {fill:K.blue, "font-weight":500}));
  const head = o.head ? T(s, 120, 12, o.head, {fill:K.grey3}) : null;
  const adj = learn ? T(s, 120, 112, "connections adjusted", {fill:K.amber, "font-weight":500}) : null;
  tl.set(edges, {attr:{stroke:K.line, "stroke-width":1}}, 0).set(nodes.flat(), {attr:{fill:K.white, stroke:K.grey3}}, 0);
  aHide(tl, rightP.g, rightIc, wrongP ? wrongP.g : [], wrongIc || [], feats, adj || [], head || []);
  resetRing(tl, inp); litRing(tl, inp, "blue");
  if (head) tl.to(head, {opacity:1, duration:.3});
  const wave = () => nodes.forEach((col, c) => { tl.to(col, {attr:{fill:K.blue, stroke:K.blue}, duration:.2, stagger:.04}, c ? ">-.05" : ">"); const f = feats.find((_, k) => o.features && o.features[k][0] === c); if (f) tl.to(f, {opacity:1, duration:.25}, "<"); });
  if (learn){
    wave(); tl.to([wrongP.g, wrongIc], {opacity:1, duration:.25});
    tl.to(edges, {attr:{stroke:K.amber, "stroke-width":(i) => [0.6, 2.4, 1.2, 0.8, 2.2][i % 5]}, duration:.6, stagger:{each:.008, from:"end"}}, ">.3");
    tl.to(adj, {opacity:1, duration:.3}, "<.2");
    tl.to(nodes.flat(), {attr:{fill:K.white, stroke:K.grey3}, duration:.2}, ">.2").to(wrongP.g, {opacity:.5, duration:.2}, "<");
    tl.to(edges, {attr:{stroke:K.blue}, duration:.2}); wave(); tl.to([rightP.g, rightIc], {opacity:1, duration:.3});
  } else {
    tl.to(edges, {attr:{stroke:K.blue100}, duration:.3}); wave(); tl.to([rightP.g, rightIc], {opacity:1, duration:.3});
  }
  cap(s, o.cap);
  hold(tl, 1.6);
};

// Attention (#6): while reading "it", the model weighs the other input words; the thickest link goes to "cat" (weights illustrative).
X.a_attn = (s, tl) => {
  const rowsDef = [[["The", 0], ["cat", 1], ["slept", 2], ["because", 3]], [["it", 4], ["was", 5], ["tired", 6]]], ys = [16, 58], chips = [];
  rowsDef.forEach((row, ri) => {
    const ps = row.map(([w, k]) => ({k, p:pill(s, 0, 0, w, {fs:10, bg:K.white, stroke:K.line, rx:9, pad:14})}));
    let x = (240 - (ps.reduce((a, c) => a + c.p.w, 0) + 4 * (ps.length - 1))) / 2;
    ps.forEach(c => { c.p.g.setAttribute("transform", `translate(${x},${ys[ri]})`); c.cx = x + c.p.w / 2; c.y = ys[ri]; x += c.p.w + 4; chips[c.k] = c; });
  });
  const it = chips[4], links = [[1, 5, .6, "0.6"], [2, 1.6, .2, "0.2"], [6, 1.6, .15, "0.15"]];
  const els = links.map(([k, wd, , lab]) => {
    const c = chips[k], above = c.y < it.y;
    const d = above ? `M${it.cx} ${it.y} C ${it.cx} ${it.y - 14}, ${c.cx} ${c.y + 36}, ${c.cx} ${c.y + 18}` : `M${it.cx} ${it.y + 18} C ${it.cx} ${it.y + 42}, ${c.cx} ${it.y + 42}, ${c.cx} ${it.y + 18}`;
    const ln = E("path", {d, fill:"none", stroke:K.blue, "stroke-width":wd, "stroke-linecap":"round", "stroke-opacity":.8}, s); s.insertBefore(ln, s.firstChild);
    const tag = above ? T(s, c.cx, 11, lab, {fill:K.blue, "font-weight":500, ...aMono}) : T(s, c.cx + c.p.w / 2 + 4, it.y + 13, lab, {fill:K.blue, "font-weight":500, "text-anchor":"start", ...aMono});
    return {ln, tag, c};
  });
  const foot = T(s, 120, 104, "Attention weighs input parts for this step", {fill:K.grey3, wrap:216});
  aHide(tl, chips.map(c => c.p.g), els.map(e => e.ln), els.map(e => e.tag), foot);
  tl.to(chips.map(c => c.p.g), {opacity:1, duration:.25, stagger:.07});
  tl.to([it.p.r], {attr:{fill:K.amber50, stroke:K.amber}, duration:.25}, ">.2");
  els.forEach((e, i) => {
    tl.set(e.ln, {opacity:1, attr:{"stroke-dasharray":200, "stroke-dashoffset":200}});
    tl.to(e.ln, {attr:{"stroke-dashoffset":0}, duration:.55, ease:"power2.out"}, i ? "<.25" : ">");
    tl.to(e.tag, {opacity:1, duration:.25}, "<.3");
  });
  tl.to(chips[1].p.r, {attr:{fill:K.blue50, stroke:K.blue}, duration:.25}, "<");
  tl.to(foot, {opacity:1, duration:.3});
  cap(s, "'it' looks hardest at 'cat'");
  hold(tl, 1.6);
};

// Transformer (#5): an attention block sits inside a larger stack of layers; zoomed in, it links related words.
X.a_transformer = (s, tl) => {
  T(s, 52, 11, "Output", {fill:K.grey3});
  const box = E("rect", {x:6, y:16, width:92, height:80, rx:9, fill:K.s2, stroke:K.line}, s);
  T(s, 52, 30, "Transformer", {fill:K.text, "font-weight":500});
  const att = E("g", {}, s); E("rect", {x:12, y:36, width:80, height:20, rx:6, fill:K.blue50, stroke:K.blue}, att); T(att, 52, 50, "Attention", {fill:K.blue, "font-weight":700});
  const ff = E("g", {}, s); E("rect", {x:12, y:60, width:80, height:20, rx:6, fill:K.white, stroke:K.line}, ff); T(ff, 52, 74, "Feed-forward", {fill:K.grey});
  T(s, 52, 91, "× many layers", {fill:K.grey3});
  T(s, 52, 112, "Input", {fill:K.grey3});
  const zoom = [E("path", {d:"M92 36 L108 22", stroke:K.blue, "stroke-width":1, "stroke-dasharray":"3 3", fill:"none"}, s), E("path", {d:"M92 56 L108 98", stroke:K.blue, "stroke-width":1, "stroke-dasharray":"3 3", fill:"none"}, s)];
  const panel = E("rect", {x:108, y:20, width:126, height:80, rx:9, fill:K.white, stroke:K.blue, "stroke-opacity":.6}, s);
  T(s, 171, 35, "Inside attention", {fill:K.blue, "font-weight":700});
  const words = ["Maya", "toy", "She", "it"]; let x = 117;
  const tiles = words.map(w => { const p = pill(s, x, 62, w, {fs:10, bg:K.white, stroke:K.line, rx:6, pad:6}); const cx = x + p.w / 2; x += p.w + 4; return {p, cx}; });
  const mk = (a, b, tone, wd, h) => { const pth = E("path", {d:`M${tiles[a].cx} 61 C ${tiles[a].cx} ${61 - h}, ${tiles[b].cx} ${61 - h}, ${tiles[b].cx} 61`, fill:"none", stroke:K[tone], "stroke-width":wd, "stroke-linecap":"round"}, s); return pth; };
  const arcs = [mk(2, 0, "blue", 2.6, 34), mk(3, 1, "green", 2.6, 24)];
  const note = T(s, 171, 94, "linked words, this input", {fill:K.grey3, "font-size":10});
  tl.set(arcs, {attr:{"stroke-dasharray":120, "stroke-dashoffset":120}}, 0);
  aHide(tl, att, zoom, panel, tiles.map(t => t.p.g), note);
  tl.set(att, {opacity:1}, 0);
  tl.to(att, {scale:1.04, svgOrigin:"52 46", duration:.2, yoyo:true, repeat:1});
  tl.to(zoom, {opacity:1, duration:.25}).to(panel, {opacity:1, duration:.3}, "<");
  tl.to(tiles.map(t => t.p.g), {opacity:1, duration:.25, stagger:.08});
  arcs.forEach((a, i) => tl.to(a, {attr:{"stroke-dashoffset":0}, duration:.6, ease:"power2.out"}, i ? "<.25" : ">"));
  tl.to([tiles[0].p.r, tiles[2].p.r], {attr:{fill:K.blue50, stroke:K.blue}, duration:.25}, "<.3").to([tiles[1].p.r, tiles[3].p.r], {attr:{fill:K.green50, stroke:K.green}, duration:.25}, "<");
  tl.to(note, {opacity:1, duration:.3});
  cap(s, "Attention is one block inside the transformer");
  hold(tl, 1.6);
};

// Fan: one thing feeds many (out) or many feed one (in). Used by several groups.
S.fan = (s, tl, o) => {
  const items = o.items, n = items.length, out = o.dir !== "in";
  const cy = 52, cx = out ? 40 : 158, ix = out ? 118 : 20, lx = out ? 134 : 36;
  const span = Math.min(72, 36 * (n - 1)), ys = items.map((_, i) => n === 1 ? cy : cy - span / 2 + i * span / (n - 1));
  const cR = ring(s, cx, cy, 16, o.center, 20);
  if (o.centerL) T(s, cx, cy + 30, o.centerL, {fill:K.grey3, wrap:out ? 72 : 80});
  const sx = out ? cx + 16 : 126, ex = out ? ix - 11 : cx - 16;
  const nodes = items.map((it, i) => {
    const y = ys[i];
    const d = out ? `M${sx} ${cy} C ${sx + 36} ${cy}, ${ex - 36} ${y}, ${ex} ${y}` : `M${sx} ${y} C ${sx + 14} ${y}, ${ex - 22} ${cy}, ${ex} ${cy}`;
    const ln = E("path", {d, fill:"none", stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(ln, s.firstChild);
    const r = ring(s, ix, y, 11, it.i, 14);
    const lb = T(s, lx, y + 4, it.l || "", {fill:K.grey3, "text-anchor":"start", wrap:out ? 100 : 86});
    const pk = E("circle", {cx:0, cy:0, r:3, fill:K.blue}, s);
    return {ln, r, lb, pk, y};
  });
  let res = null;
  if (o.result){
    res = ring(s, 204, cy, 14, o.result, 16);
    if (o.resultL) T(s, 204, cy - 22, o.resultL, {fill:K.grey3});
    const l = E("line", {x1:cx + 16, y1:cy, x2:190, y2:cy, stroke:K.line, "stroke-width":1.5}, s); s.insertBefore(l, s.firstChild);
  }
  nodes.forEach(nd => { resetRing(tl, nd.r); tl.set(nd.lb, {fill:K.grey3}, 0).set(nd.ln, {attr:{stroke:K.line}}, 0).set(nd.pk, {opacity:0}, 0); });
  resetRing(tl, cR); if (res) resetRing(tl, res);
  const tone = i => (o.tones && o.tones[i]) || "blue";
  if (out){
    litRing(tl, cR, "blue");
    nodes.forEach((nd, i) => {
      tl.set(nd.pk, {opacity:1}, i ? "<.35" : ">");
      aAlong(tl, nd.ln, nd.pk, .5, "<");
      tl.to(nd.ln, {attr:{stroke:K.blue100}, duration:.3}, "<");
      tl.set(nd.pk, {opacity:0}, ">");
      litRing(tl, nd.r, tone(i)); tl.to(nd.lb, {fill:K.text, duration:.2}, "<");
    });
  } else {
    nodes.forEach((nd, i) => { litRing(tl, nd.r, tone(i), i ? "<.2" : ">"); tl.to(nd.lb, {fill:K.text, duration:.2}, "<"); });
    nodes.forEach((nd, i) => { tl.set(nd.pk, {opacity:1}, i ? "<.1" : ">.1"); aAlong(tl, nd.ln, nd.pk, .5, "<"); tl.to(nd.ln, {attr:{stroke:K.blue100}, duration:.3}, "<"); tl.set(nd.pk, {opacity:0}, ">"); });
    litRing(tl, cR, "blue");
  }
  if (res) litRing(tl, res, "green");
  cap(s, o.cap);
  hold(tl, 1.5);
};

// Quantization: the same weights stored with fewer bits: less precision, smaller memory.
S.quant = (s, tl) => {
  T(s, 62, 14, "number", {fill:K.grey3, "text-anchor":"start"}); T(s, 118, 14, "memory", {fill:K.grey3, "text-anchor":"start"});
  const rows = [[16, "0.7391", 1], [8, "0.74", .5], [4, "0.7", .25]].map(([b, v, f], i) => {
    const y = 30 + i * 26, g = E("g", {}, s);
    T(g, 8, y + 11, b + "-bit", {fill:K.blue, "font-weight":500, "text-anchor":"start", ...aMono});
    T(g, 62, y + 11, v, {fill:K.text, "text-anchor":"start", ...aMono});
    E("rect", {x:118, y:y + 1, width:108, height:12, rx:6, fill:K.hair}, g);
    const bar = E("rect", {x:118, y:y + 1, width:108 * f, height:12, rx:6, fill:i === 2 ? K.green : K.blue}, g);
    return {g, bar, f};
  });
  const note = T(s, 120, 110, "less precision, smaller file", {fill:K.amber, "font-weight":500});
  aHide(tl, rows.map(r => r.g), note);
  rows.forEach((r, i) => { tl.set(r.bar, {attr:{width:108}}, 0); tl.to(r.g, {opacity:1, duration:.3}, i ? ">.4" : ">"); if (i) tl.to(r.bar, {attr:{width:108 * r.f}, duration:.5, ease:"power2.inOut"}, "<.2"); });
  tl.to(note, {opacity:1, duration:.3});
  cap(s, "Fewer bits per number, smaller model, less precision");
  hold(tl, 1.6);
};

X.sort = (s, tl) => { // 1 AI: a mixed pile is sorted into parallel groups by a machine
  const pile = [["Apple", 4, 8, "food"], ["Dog", 54, 14, "animals"], ["Bus", 8, 40, "transport"], ["Pizza", 44, 48, "food"], ["Cat", 6, 74, "animals"], ["Train", 40, 80, "transport"]];
  const groups = {animals:["Animals", "amber", 0], food:["Food", "green", 1], transport:["Transport", "blue", 2]};
  const ai = ring(s, 104, 52, 14, "chip", 16); T(s, 104, 80, "AI", {fill:K.grey3});
  Object.values(groups).forEach(([l, tone, k]) => { const by = k * 38; T(s, 134, by + 11, l, {fill:K[tone], "font-weight":500, "text-anchor":"start"}); E("rect", {x:132, y:by + 15, width:104, height:24, rx:7, fill:"none", stroke:K[tone], "stroke-opacity":.6, "stroke-dasharray":"3 3"}, s); });
  const fill = {animals:0, food:0, transport:0};
  const ps = pile.map(([w, x, y, g]) => { const p = pill(s, 0, 0, w, {fs:10, bg:K.white, stroke:K.line, rx:9, pad:10}); const k = groups[g][2], bx = 136 + fill[g]; fill[g] += p.w + 4; return {p, x, y, tone:groups[g][1], k, bx}; });
  resetRing(tl, ai);
  ps.forEach(o => tl.set(o.p.g, {x:o.x, y:o.y, opacity:1, scale:1}, 0));
  litRing(tl, ai, "blue");
  ps.forEach((o, i) => {
    tl.to(o.p.g, {keyframes:[{x:104 - o.p.w / 2, y:43, duration:.3}, {x:o.bx, y:o.k * 38 + 18, duration:.4}]}, i ? "<.25" : ">");
    tl.to(o.p.r, {attr:{fill:K[o.tone + "50"], stroke:K[o.tone]}, duration:.2}, "<.3");
    tl.to(o.p.t, {fill:K[o.tone], duration:.2}, "<");
  });
  cap(s, "A machine sorts mixed items into matching groups");
  hold(tl, 1.5);
};

X.nextword = (s, tl) => { // 9 LLM: scores possible next words, the likeliest drops into the gap
  T(s, 8, 12, "Predicts the next piece of text", {fill:K.blue, "font-weight":500, "text-anchor":"start"});
  const sentence = "The puppy curled up and fell";
  T(s, 8, 38, sentence, {fill:K.text, "text-anchor":"start"});
  const sw = 8 + tw(sentence, 10) + 4;
  const slot = E("rect", {x:sw, y:25, width:46, height:18, rx:5, fill:K.blue50, stroke:K.blue, "stroke-dasharray":"3 2"}, s);
  const C = [["asleep", .78], ["silent", .12], ["blue", .02]];
  const rows = C.map(([w, p], i) => { const y = 54 + i * 17; T(s, 8, y + 8, w, {fill:K.grey, "text-anchor":"start"}); E("rect", {x:60, y, width:110, height:8, rx:4, fill:K.hair}, s); const b = E("rect", {x:60, y, width:0, height:8, rx:4, fill:i ? K.grey3 : K.blue}, s); const t = T(s, 178, y + 8, Math.round(p * 100) + "%", {fill:K.grey, "text-anchor":"start", ...aMono}); return {b, p, t}; });
  T(s, 120, 114, "illustrative percentages", {fill:K.grey3});
  const word = T(s, sw + 23, 38, "asleep", {fill:K.blue, "font-weight":500});
  tl.set(rows.map(r => r.b), {attr:{width:0}}, 0).set(rows.map(r => r.t), {opacity:0}, 0).set(word, {opacity:0}, 0);
  rows.forEach((r, i) => tl.to(r.b, {attr:{width:110 * r.p}, duration:.6, ease:"power2.out"}, i ? "<.1" : ">.3").to(r.t, {opacity:1, duration:.2}, "<.3"));
  tl.to(word, {opacity:1, duration:.01}).fromTo(word, {y:30}, {y:0, duration:.5, ease:"back.out(1.6)"});
  cap(s, "Predicts the next piece of text, one step at a time");
  hold(tl, 1.5);
};

X.sliders = (s, tl) => { // 14 Parameter: nudging toy weights changes the prediction
  const xs = [16, 36, 56, 76];
  const knobs = xs.map(x => { E("line", {x1:x, y1:14, x2:x, y2:74, stroke:K.line, "stroke-width":3, "stroke-linecap":"round"}, s); return E("circle", {cx:x, cy:0, r:6, fill:K.white, stroke:K.blue, "stroke-width":2}, s); });
  T(s, 46, 94, "toy weights", {fill:K.grey3});
  aArr(s, 96, 44, 114);
  const lab = T(s, 122, 30, "", {fill:K.text, "text-anchor":"start", "font-weight":500});
  E("rect", {x:122, y:38, width:108, height:10, rx:5, fill:K.hair}, s);
  const bar = E("rect", {x:122, y:38, width:0, height:10, rx:5, fill:K.blue}, s);
  const mk = E("line", {x1:122 + 108 * .62, y1:34, x2:122 + 108 * .62, y2:52, stroke:K.grey, "stroke-width":1.5, "stroke-dasharray":"2 2"}, s);
  const was = T(s, 122 + 108 * .62, 68, "was 62%", {fill:K.grey});
  T(s, 120, 114, "real models have billions", {fill:K.grey3});
  const start = [46, 28, 54, 36], end = [30, 20, 34, 48];
  knobs.forEach((k, i) => tl.set(k, {attr:{cy:start[i]}}, 0));
  tl.set(bar, {attr:{width:108 * .62, fill:K.blue}}, 0).set([mk, was], {opacity:0}, 0).call(() => lab.textContent = "Cat 62%", null, 0);
  tl.to({}, {duration:.6});
  tl.to(mk, {opacity:1, duration:.2});
  knobs.forEach((k, i) => tl.to(k, {attr:{cy:end[i]}, duration:.5, ease:"power2.inOut"}, i ? "<.12" : ">"));
  tl.to(bar, {attr:{width:108 * .71, fill:K.green}, duration:.5}, "<").call(() => lab.textContent = "Cat 71%").to(was, {opacity:1, duration:.3});
  cap(s, "Nudging weights changes the prediction");
  hold(tl, 1.5);
};

X.race = (s, tl) => { // 23 Reasoning model: quick answer versus a checked one (illustrative)
  const rows = [["Fast", "~1 s", 6, .22, "450, unchecked", "amber"], ["Reasoning", "~9 s", 54, .95, "420, checked", "green"]], made = [];
  rows.forEach(([l, t, y, w, res, tone]) => {
    T(s, 8, y + 12, l, {fill:K.text, "font-weight":500, "text-anchor":"start"});
    T(s, 70, y + 12, t, {fill:K.grey3, "text-anchor":"start", ...aMono});
    E("rect", {x:8, y:y + 22, width:224, height:9, rx:4.5, fill:K.hair}, s);
    const b = E("rect", {x:8, y:y + 22, width:0, height:9, rx:4.5, fill:K[tone === "green" ? "blue" : "grey3"]}, s);
    const ticks = tone === "green" ? [.3, .55, .8].map(f => E("circle", {cx:8 + 224 * f, cy:y + 26.5, r:4, fill:K.white, stroke:K.blue, "stroke-width":1.8}, s)) : [];
    const r = pill(s, 0, 0, res, {fs:10, bg:K[tone + "50"], fg:K[tone], bold:true, rx:9, pad:14});
    r.g.setAttribute("transform", `translate(${232 - r.w},${y})`);
    tl.set(b, {attr:{width:0}}, 0).set(r.g, {opacity:0}, 0).set(ticks, {opacity:0}, 0);
    made.push({b, w, r, ticks});
  });
  T(s, 120, 114, "illustrative, either can be wrong", {fill:K.grey3});
  const [f, rz] = made;
  tl.to(f.b, {attr:{width:224 * f.w}, duration:.4}).to(f.r.g, {opacity:1, duration:.2});
  tl.to(rz.b, {attr:{width:224 * rz.w}, duration:2, ease:"none"}, "<-.3");
  rz.ticks.forEach((t, i) => tl.to(t, {opacity:1, duration:.15}, `<${.55 + i * .55}`));
  tl.to(rz.r.g, {opacity:1, duration:.25}, ">.2");
  cap(s, "Extra thinking time can help, not guarantee");
  hold(tl, 1.5);
};

X.compute = (s, tl) => { // 24 Test-time compute: more processing while answering is a trade-off
  T(s, 8, 13, "More processing while answering", {fill:K.blue, "font-weight":500, "text-anchor":"start"});
  E("rect", {x:8, y:22, width:224, height:8, rx:4, fill:K.hair}, s);
  const meter = E("rect", {x:8, y:22, width:0, height:8, rx:4, fill:K.blue}, s);
  T(s, 8, 46, "short", {fill:K.grey3, "text-anchor":"start"}); T(s, 232, 46, "long", {fill:K.grey3, "text-anchor":"end"});
  const att = [["try", "grey3"], ["check", "blue"], ["retry", "grey3"], ["check", "blue"], ["verify", "green"]].map(([l, t], i) => pill(s, 8 + i * 45, 54, l, {fs:10, pad:6, bg:K[t === "grey3" ? "hair" : t + "50"], fg:K[t === "grey3" ? "grey" : t], rx:9, w:41, bold:true}).g);
  const tr = [["Can help on hard tasks", "green", 8, 78], ["Slower", "amber", 8, 99], ["Costs more", "amber", 66, 99]];
  const pls = tr.map(([l, t, x, y]) => pill(s, x, y, l, {fs:10, pad:12, bg:K[t + "50"], fg:K[t], rx:9, bold:true}).g);
  aHide(tl, att, pls); tl.set(meter, {attr:{width:0}}, 0);
  att.forEach((a, i) => tl.to(a, {opacity:1, duration:.25}, i ? ">.15" : ">").to(meter, {attr:{width:224 * (i + 1) / 5}, duration:.3}, "<"));
  tl.to(pls, {opacity:1, duration:.3, stagger:.2});
  cap(s, "More processing can help, but is slower and costlier");
  hold(tl, 1.5);
};

X.local = (s, tl) => { // 33 SLM: a smaller model, which may run on a device
  const big = E("g", {}, s); E("rect", {x:14, y:6, width:64, height:48, rx:8, fill:K.hair, stroke:K.line}, big); I(big, "chip", 46, 30, 22, K.grey3);
  const sm = E("g", {}, s); E("rect", {x:104, y:30, width:28, height:24, rx:6, fill:K.blue50, stroke:K.blue}, sm); I(sm, "chip", 118, 42, 14, K.blue);
  const bl = T(s, 46, 70, "Large model", {fill:K.grey}), sl = T(s, 118, 70, "Small model", {fill:K.blue, "font-weight":500});
  const ph = E("g", {}, s); E("rect", {x:182, y:8, width:34, height:46, rx:7, fill:K.white, stroke:K.grey, "stroke-width":1.5}, ph); I(ph, "chip", 199, 36, 14, K.blue);
  const ar = aArr(s, 140, 38, 174);
  const l1 = T(s, 120, 94, "may run on-device", {fill:K.blue, "font-weight":500}), l2 = T(s, 120, 110, "then no network call needed", {fill:K.grey3});
  aHide(tl, big, sm, bl, sl, ph, ar, l1, l2);
  tl.to([big, bl], {opacity:1, duration:.3}).to([sm, sl], {opacity:1, duration:.3}, ">.2");
  tl.to(ar, {opacity:1, duration:.2}).to(ph, {opacity:1, duration:.3}).to(l1, {opacity:1, duration:.3}).to(l2, {opacity:1, duration:.3}, ">.15");
  cap(s, "Smaller model, may run on a phone");
  hold(tl, 1.5);
};

X.openweight = (s, tl) => { // 34 Open-weight model: downloadable weights vs API-only access
  T(s, 8, 14, "Open weights", {fill:K.green, "font-weight":700, "text-anchor":"start"});
  const lic = pill(s, 0, 0, "license applies", {fs:10, bg:K.amber50, fg:K.amber, rx:9, pad:14, bold:true});
  lic.g.setAttribute("transform", `translate(${232 - lic.w},2)`);
  const file = I(s, "download", 22, 36, 18, K.green); T(s, 22, 58, "weights", {fill:K.grey3});
  const lap = ring(s, 78, 38, 13, "chip", 15); T(s, 98, 42, "your machine", {fill:K.text, "text-anchor":"start"});
  const pk = E("rect", {x:-6, y:-4, width:12, height:8, rx:2, fill:K.green}, s);
  T(s, 8, 80, "API only", {fill:K.grey, "font-weight":700, "text-anchor":"start"});
  const lock = I(s, "lock", 22, 101, 16, K.grey);
  const cl = ring(s, 78, 101, 13, "cloud", 15); T(s, 98, 105, "their servers", {fill:K.text, "text-anchor":"start"});
  const req = E("path", {d:"M38 101H62", stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"3 3"}, s);
  tl.set(pk, {x:34, y:38, opacity:0}, 0); aHide(tl, lic.g); resetRing(tl, lap); resetRing(tl, cl);
  tl.to(pk, {opacity:1, duration:.15}).to(pk, {x:62, duration:.6}).to(pk, {opacity:0, duration:.1}); litRing(tl, lap, "green");
  tl.to(lic.g, {opacity:1, duration:.3}, ">.1");
  tl.to(lock, {x:"+=2", duration:.05, repeat:5, yoyo:true}, ">.2"); litRing(tl, cl, "blue");
  tl.set(lock, {x:0});
  cap(s, "Open weights can be downloaded, license applies");
  hold(tl, 1.5);
};

// Context window (#13): finite capacity; what happens past the limit depends on the system.
X.a_context = (s, tl) => {
  T(s, 8, 15, "Context window: room for 4 pages", {fill:K.blue, "font-weight":500, "text-anchor":"start"});
  const slots = [0, 1, 2, 3].map(i => { const g = E("g", {}, s); const r = E("rect", {x:8 + i * 44, y:26, width:40, height:32, rx:6, fill:K.white, stroke:K.line}, g); const t = T(g, 28 + i * 44, 46, String(i + 1), {fill:K.grey3}); return {g, r, t}; });
  const ov = E("g", {}, s); E("rect", {x:184, y:26, width:40, height:32, rx:6, fill:K.red50, stroke:K.red, "stroke-dasharray":"4 3"}, ov); T(ov, 204, 46, "5", {fill:K.red, "font-weight":700});
  T(s, 120, 82, "Past the limit, systems differ:", {fill:K.grey3});
  const outs = [["cut oldest", "amber"], ["summarize", "blue"], ["error", "red"]];
  const ps = outs.map(([l, t]) => pill(s, 0, 0, l, {fs:10, pad:14, bg:K[t + "50"], fg:K[t], bold:true, rx:9}));
  let x = 120 - (ps.reduce((a, p) => a + p.w + 6, -6)) / 2; ps.forEach(p => { p.g.setAttribute("transform", `translate(${x},92)`); x += p.w + 6; });
  aHide(tl, ps.map(p => p.g), ov); tl.set(slots.map(x => x.t), {fill:K.grey3}, 0);
  slots.forEach((sl, i) => { tl.to(sl.r, {attr:{fill:K.blue50, stroke:K.blue}, duration:.25}, i ? ">.1" : ">"); tl.to(sl.t, {fill:K.blue, duration:.2}, "<"); });
  tl.fromTo(ov, {opacity:0, x:14}, {opacity:1, x:0, duration:.4}, ">.2");
  tl.to(ov, {x:"+=3", duration:.05, repeat:5, yoyo:true, ease:"none"});
  tl.to(ps.map(p => p.g), {opacity:1, duration:.3, stagger:.2});
  cap(s, "Over the limit: cut, summarize or reject");
  hold(tl, 1.6);
};

// Fine-tuning (#27): a general model trained further on one domain's examples becomes a specialist.
X.a_ft = (s, tl) => {
  aHead(s, "Specialize knowledge/style", "blue", 13);
  const g1 = ring(s, 30, 58, 16, "robot", 20); T(s, 30, 88, "General model", {fill:K.grey, wrap:56});
  const g2 = ring(s, 208, 58, 16, "robot", 20); T(s, 208, 88, "Specialist", {fill:K.green, "font-weight":500});
  const ar = aArr(s, 52, 62, 184, K.grey3);
  const cards = [0, 1, 2].map(i => { const g = E("g", {}, s); E("rect", {x:0, y:0, width:38, height:22, rx:5, fill:K.white, stroke:K.line}, g); E("rect", {x:6, y:6, width:22, height:3.5, rx:1.7, fill:K.hair}, g); E("rect", {x:6, y:13, width:16, height:3.5, rx:1.7, fill:K.hair}, g); return g; });
  const lb = T(s, 118, 84, "examples from one domain", {fill:K.grey3, wrap:100});
  resetRing(tl, g1); resetRing(tl, g2); aHide(tl, cards, lb, ar, g2.g);
  tl.set(g2.g, {opacity:1}, 0);
  cards.forEach((c, i) => tl.set(c, {x:99 + i * 5, y:24 + i * 5 - 14, opacity:0}, 0));
  litRing(tl, g1, "grey3" === "x" ? "blue" : "blue");
  cards.forEach((c, i) => tl.to(c, {opacity:1, y:"+=14", duration:.35}, i ? "<.2" : ">"));
  tl.to(lb, {opacity:1, duration:.3}).to(ar, {opacity:1, duration:.4});
  litRing(tl, g2, "green", ">.1");
  cap(s, "Trained further on examples from one domain");
  hold(tl, 1.6);
};

// Instruction tuning (#28): many instruction -> answer pairs teach the model to follow new directions.
X.a_it = (s, tl) => {
  aHead(s, "Follow instructions", "blue", 13);
  const pairs = [["Summarize", "blue"], ["Rewrite", "blue"], ["Classify", "blue"]];
  const rows = pairs.map(([l, t], i) => { const g = E("g", {}, s), y = 24 + i * 22; const p = pill(g, 8, y, l, {fs:10, pad:14, bg:K[t + "50"], fg:K[t], bold:true, rx:9, w:66}); aArr(g, 78, y + 9, 94, K.grey3); E("rect", {x:98, y:y + 5, width:30, height:8, rx:4, fill:K.grey3, opacity:.5}, g); return g; });
  const nw = E("g", {}, s); const y4 = 94;
  pill(nw, 8, y4, "Translate", {fs:10, pad:14, bg:K.amber50, fg:K.amber, bold:true, rx:9, w:66}); aArr(nw, 78, y4 + 9, 94, K.grey3);
  const nb = E("rect", {x:98, y:y4 + 5, width:30, height:8, rx:4, fill:K.green}, nw); const nk = I(nw, "check", 144, y4 + 9, 14, K.green); T(nw, 156, y4 + 13, "new ask", {fill:K.amber, "text-anchor":"start", "font-weight":500});
  E("line", {x1:8, y1:88, x2:128, y2:88, stroke:K.line, "stroke-dasharray":"3 3"}, s);
  const arrow = aArr(s, 134, 44, 160, K.grey3);
  const mr = ring(s, 190, 44, 16, "robot", 20); T(s, 190, 74, "Tuned model", {fill:K.grey, wrap:60});
  aHide(tl, rows, nw, arrow); resetRing(tl, mr);
  tl.to(rows, {opacity:1, duration:.3, stagger:.25});
  tl.to(arrow, {opacity:1, duration:.3}); litRing(tl, mr, "green");
  tl.to(nw, {opacity:1, duration:.4}, ">.3");
  cap(s, "A common kind of fine-tuning, on instruction pairs");
  hold(tl, 1.6);
};

// Preference learning (#29 RLHF with a separate reward model, #30 DPO updating directly).
X.a_pref = (s, tl, direct) => {
  aHead(s, direct ? "Direct update, no reward model" : "Separate reward model", "blue", 13);
  const A = E("g", {}, s), B = E("g", {}, s);
  E("rect", {x:8, y:26, width:64, height:22, rx:7, fill:K.white, stroke:K.line}, A); T(A, 34, 41, "Reply A", {fill:K.grey}); I(A, "x", 61, 37, 12, K.red);
  E("rect", {x:8, y:52, width:64, height:22, rx:7, fill:K.green50, stroke:K.green}, B); T(B, 34, 67, "Reply B", {fill:K.green, "font-weight":500}); I(B, "check", 61, 63, 12, K.green);
  T(s, 40, 92, "human picks B", {fill:K.grey3, wrap:84});
  const my = 50;
  const model = ring(s, 204, my, 15, "robot", 18); T(s, 204, 78, direct ? "Model updated" : "Model improves", {fill:K.grey, wrap:60});
  resetRing(tl, model);
  const dot = E("circle", {cx:78, cy:my, r:4, fill:K.blue}, s);
  aHide(tl, A, B, dot);
  tl.to([A, B], {opacity:1, duration:.3, stagger:.2});
  tl.to(B, {scale:1.06, svgOrigin:"40 63", duration:.2, yoyo:true, repeat:1});
  if (!direct){
    const sc = ring(s, 122, my, 15, "scale", 18); T(s, 122, 78, "Reward model", {fill:K.grey, wrap:58});
    const a1 = aArr(s, 78, my, 104, K.line), a2 = aArr(s, 140, my, 186, K.line);
    resetRing(tl, sc);
    tl.set(dot, {opacity:1, attr:{cx:78}}, ">").to(dot, {attr:{cx:104}, duration:.5}); litRing(tl, sc, "blue");
    tl.to(dot, {attr:{cx:188}, duration:.6}); litRing(tl, model, "green");
    tl.to(dot, {opacity:0, duration:.15}, "<.4");
    cap(s, "A reward model scores replies, then the model improves");
  } else {
    const ghost = E("g", {opacity:.35}, s); E("circle", {cx:122, cy:my, r:15, fill:K.white, stroke:K.grey3, "stroke-dasharray":"3 3"}, ghost); I(ghost, "scale", 122, my, 18, K.grey3);
    T(s, 122, 78, "no reward model", {fill:K.grey3, wrap:58});
    const arc = E("path", {d:"M78 38 C 98 14, 156 14, 186 38", fill:"none", stroke:K.line, "stroke-width":1.6}, s);
    E("path", {d:"M181 31l6 7-8 2", fill:"none", stroke:K.line, "stroke-width":1.6, "stroke-linecap":"round", "stroke-linejoin":"round"}, s);
    tl.set(dot, {opacity:1}, ">"); aAlong(tl, arc, dot, 1.1, ">");
    litRing(tl, model, "green"); tl.to(dot, {opacity:0, duration:.15}, "<.1");
    cap(s, "Preference pairs update the model directly");
  }
  hold(tl, 1.6);
};

// Distillation (#31): a large teacher's answers train a smaller student.
X.a_distill = (s, tl) => {
  const t = ring(s, 34, 46, 24, "robot", 28), st = ring(s, 206, 46, 11, "robot", 14);
  T(s, 34, 86, "Large teacher", {fill:K.grey, wrap:64}); T(s, 206, 78, "Small student", {fill:K.grey, wrap:60});
  const ar = aArr(s, 66, 46, 188, K.line); T(s, 120, 68, "its answers", {fill:K.grey3});
  const qa = [0, 1, 2].map(() => { const g = E("g", {}, s); E("rect", {x:-14, y:-9, width:28, height:18, rx:5, fill:K.white, stroke:K.blue}, g); T(g, 0, 4, "Q&A", {fill:K.blue, "font-weight":700}); return g; });
  const note = T(s, 120, 114, "copies behavior, may lose some quality", {fill:K.amber, "font-weight":500});
  resetRing(tl, t); resetRing(tl, st); aHide(tl, qa, note);
  litRing(tl, t, "blue");
  qa.forEach((q, i) => { tl.set(q, {x:76, y:46, opacity:1}, i ? "<.45" : ">"); tl.to(q, {x:170, duration:.8, ease:"power1.inOut"}, "<"); tl.to(q, {opacity:0, duration:.15}, ">-.1"); });
  litRing(tl, st, "green");
  tl.to(note, {opacity:1, duration:.3});
  cap(s, "Student copies the teacher, may lose some quality");
  hold(tl, 1.6);
};

// Query rewriting (#45): an unclear search is rewritten into a clearer one that keeps the intent.
X.a_rewrite = (s, tl) => {
  const orig = E("g", {}, s); const op = pill(orig, 8, 6, "Jaguar service cost", {fs:10, bg:K.white, stroke:K.line, rx:9, pad:16});
  const fl = pill(orig, 8 + op.w + 6, 6, "unclear", {fs:10, bg:K.amber50, fg:K.amber, bold:true, rx:9, pad:14});
  const chips = E("g", {}, s); const a = pill(chips, 20, 42, "the animal?", {fs:10, bg:K.hair, fg:K.grey, rx:9, pad:14}); const c = pill(chips, 20 + a.w + 8, 42, "the car?", {fs:10, bg:K.blue50, fg:K.blue, bold:true, rx:9, pad:14});
  const dn = aArrD(s, 120, 26, 40, K.grey3);
  const dn2 = aArrD(s, 120, 64, 78, K.grey3);
  const rw = E("g", {}, s); const rp = pill(rw, 8, 82, "Jaguar car servicing price", {fs:10, bg:K.green50, fg:K.green, bold:true, rx:9, pad:16}); I(rw, "check", 8 + rp.w + 12, 91, 14, K.green);
  const nt = T(s, 120, 114, "same intent, clearer words", {fill:K.grey3});
  aHide(tl, orig, chips, dn, dn2, rw, nt);
  tl.to(orig, {opacity:1, duration:.3}).to(dn, {opacity:1, duration:.2}).to(chips, {opacity:1, duration:.3});
  tl.to(dn2, {opacity:1, duration:.2}, ">.3").to(rw, {opacity:1, duration:.4}).to(nt, {opacity:1, duration:.3});
  cap(s, "Clearer query, same intent");
  hold(tl, 1.6);
};

// Hybrid search (#40): one query, a keyword lane and a meaning lane, merged into one list.
X.a_hybrid = (s, tl) => {
  const q = pill(s, 8, 4, "XR-40 won't charge", {fs:10, bg:K.white, stroke:K.line, rx:9, pad:16});
  const l1 = E("g", {}, s), l2 = E("g", {}, s);
  E("rect", {x:8, y:30, width:108, height:36, rx:8, fill:K.blue50, stroke:K.blue, "stroke-opacity":.5}, l1); T(l1, 62, 44, "Keyword", {fill:K.blue, "font-weight":700}); T(l1, 62, 59, "XR-40 manual", {fill:K.text});
  E("rect", {x:124, y:30, width:108, height:36, rx:8, fill:K.green50, stroke:K.green, "stroke-opacity":.5}, l2); T(l2, 178, 44, "Meaning", {fill:K.green, "font-weight":700}); T(l2, 178, 59, "Battery fix", {fill:K.text});
  const d1 = aArrD(s, 62, 68, 78), d2 = aArrD(s, 178, 68, 78);
  const list = E("g", {}, s); E("rect", {x:8, y:80, width:224, height:34, rx:8, fill:K.white, stroke:K.line}, list);
  T(list, 16, 94, "#1", {fill:K.grey3, "text-anchor":"start", ...aMono}); T(list, 38, 94, "XR-40 manual", {fill:K.text, "text-anchor":"start"}); I(list, "search", 148, 90, 12, K.blue);
  T(list, 16, 109, "#2", {fill:K.grey3, "text-anchor":"start", ...aMono}); T(list, 38, 109, "Battery fix", {fill:K.text, "text-anchor":"start"}); I(list, "hub", 148, 105, 12, K.green);
  T(list, 160, 94, "keyword", {fill:K.blue, "text-anchor":"start"}); T(list, 160, 109, "meaning", {fill:K.green, "text-anchor":"start"});
  aHide(tl, q.g, l1, l2, d1, d2, list);
  tl.to(q.g, {opacity:1, duration:.3}).to(l1, {opacity:1, duration:.3}).to(l2, {opacity:1, duration:.3}, ">.15");
  tl.to([d1, d2], {opacity:1, duration:.25}).to(list, {opacity:1, duration:.4});
  cap(s, "Keyword and meaning matches in one list");
  hold(tl, 1.6);
};

Object.assign(SPEC, {
  1: (s, tl) => X.sort(s, tl),
  2: Sc("scatter", {mode:"fit", cap:"A line learned from data predicts a new case"}),
  3: Sc("network", {mode:"layers", input:"pets", head:"Many layers, simple to complex", features:[[0, "edges"], [2, "shapes"], [4, "animal"]], right:"Puppy", cap:"Many layers build from edges to whole objects"}),
  4: Sc("network", {mode:"learn", input:"pets", right:"Cat", cap:"A mistake adjusts the connections, then the answer improves"}),
  5: (s, tl) => X.a_transformer(s, tl),
  6: (s, tl) => X.a_attn(s, tl),
  7: Sc("fan", {center:"chip", centerL:"one broad model", items:[{i:"summarize", l:"Summarize text"}, {i:"forum", l:"Answer questions"}, {i:"mail", l:"Draft an email"}], cap:"One broad model reused for many tasks"}),
  8: Sc("fan", {center:"chat", centerL:"one prompt", items:[{i:"article", l:"Written copy"}, {i:"image", l:"Image"}, {i:"code", l:"Website code"}], cap:"One prompt in, new content out"}),
  9: (s, tl) => X.nextword(s, tl),
  10: Sc("fan", {dir:"in", center:"brain", centerL:"one model", items:[{i:"image", l:"Photo"}, {i:"mic", l:"Voice note"}, {i:"article", l:"Text"}], result:"chat", resultL:"one answer", cap:"Several input types combine into one answer"}),
  11: Sc("cut", {word:"unbelievable", parts:["un", "believ", "able"], note:"splits vary by tokenizer", cap:"A token is one piece of the text"}),
  12: (s, tl) => X.a_tokenize(s, tl),
  13: (s, tl) => X.a_context(s, tl),
  14: (s, tl) => X.sliders(s, tl),
  15: P([{i:"image", l:"New photo"}, {i:"brain", l:"Trained model, not changed"}, {i:"tick", l:"Dog"}], [["light", 0], ["go", 1], ["go", 2, "green"]], {cap:"Inference uses what training already set"}),
  18: Sc("chat", {layer:{label:"System rule", lines:["Answer in 3 bullets"]}, user:"Plan a Saturday afternoon", reply:[{t:"• Museum", tone:"blue"}, {t:"• Lunch", tone:"blue"}, {t:"• Park", tone:"blue"}], cap:"A system rule sits above every user request"}),
  19: Sc("chat", {user:"Write a launch email", chips:["+ audience", "+ format", "+ limits"], reply:[{t:"Targeted 120-word draft", tone:"green"}], ok:true, rule:"audience + task + format + limits", cap:"A more specific prompt gets a more targeted reply"}),
  20: Sc("chat", {layer:{label:"Examples: 0", lines:["Instruction only"], tone:"amber"}, user:"Label: \"My parcel arrived broken.\"", reply:[{t:"Complaint", tone:"blue"}], ok:true, cap:"No examples, instruction only"}),
  21: Sc("chat", {layer:{label:"Examples shown first", lines:["Loved it → Positive", "Broken → Negative"], tone:"green"}, user:"\"Arrived early!\"", reply:[{t:"Positive", tone:"green"}], ok:true, cap:"Examples show the pattern to copy"}),
  22: Sc("chat", {user:"2 tickets at 25 plus a 4 fee?", tag:"Worked solution", reply:["2 × 25 = 50", "50 + 4 = 54", {t:"Total: 54", tone:"green"}], cap:"Written steps make the answer easy to check"}),
  23: (s, tl) => X.race(s, tl),
  24: (s, tl) => X.compute(s, tl),
  25: Sc("verify", {claim:"Adoption rose to", val:"87%", good:false, src:"report.pdf", cap:"Sounds certain, but no source supports it"}),
  26: Sc("verify", {claim:"You get", val:"24 leave days", good:true, src:"policy.pdf", line:"24 leave days a year", cap:"A citation counts when the source line says it"}),
  27: (s, tl) => X.a_ft(s, tl),
  28: (s, tl) => X.a_it(s, tl),
  29: (s, tl) => X.a_pref(s, tl, false),
  30: (s, tl) => X.a_pref(s, tl, true),
  31: (s, tl) => X.a_distill(s, tl),
  32: (s, tl) => S.quant(s, tl),
  33: (s, tl) => X.local(s, tl),
  34: (s, tl) => X.openweight(s, tl),
  36: Sc("scatter", {mode:"vec", word:"small puppy", nums:"[0.12, -0.38, 0.91, …]", cap:"Numbers locate one point in space"}),
  37: Sc("scatter", {mode:"nn", results:["Calming a dog", "Storm anxiety", "Safe pet spaces"], cap:"The nearest stored vectors come back as matches"}),
  38: Sc("reorder", {query:"car won't start", cards:["Car wash deals", "Car loans", "Fix ignition"], ans:2, rank:[2, 0, 1], was:"was #3", bars:[.12, .1, .9], badge:"Matches by meaning, no shared words", cap:"Matched by meaning, not by shared words"}),
  39: Sc("reorder", {query:"puppy vaccines", cards:["Puppy food", "Kitten shots", "Puppy vaccines"], hl:["puppy", "vaccines"], scores:["1.2", "0.4", "3.1"], ans:2, rank:[2, 0, 1], was:"was #3", badge:"Exact words win, sample scores", cap:"Exact word matches score highest"}),
  40: (s, tl) => X.a_hybrid(s, tl),
  41: (s, tl) => X.a_chunks(s, tl),
  43: P([{i:"search", l:"Question"}, {i:"db", l:"20 passages"}, {i:"list", l:"4 likely matches"}], [["light", 0], ["go", 1], ["split", 2, "blue", 1], ["badge", 2, "check", "green"]], {cap:"Retriever picks likely passages fast"}),
  44: Sc("reorder", {query:"Which document covers travel refunds?", cards:["Meeting notes", "Parking rules", "Travel calendar", "Refund policy"], ans:3, rank:[3, 0, 1, 2], was:"was #4", show:true, bars:[.15, .1, .4, .95], badge:"Best match moved up", cap:"Best match moved from #4 to #1"}),
  45: (s, tl) => X.a_rewrite(s, tl),
});
