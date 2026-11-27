/* Scene group C: Agents, agent systems, operate and secure.
   Owns templates: S.orbit, S.lanes, S.bars, X.traj (S.meter was removed: no term uses it any more)
   Owns terms: 56, 57, 58, 59, 60, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100 */

/* ---------- group C helpers (240x120 canvas, base font 10 = 11 units) ---------- */
const c_t = (p, x, y, s, o = {}) => T(p, x, y, s, {"font-size":10, ...o});
const c_box = (p, x, y, w, h, o = {}) => E("rect", {x, y, width:w, height:h, rx:o.rx ?? 8, fill:o.fill || K.white, stroke:o.stroke || K.line, "stroke-width":o.sw || 1, ...(o.dash ? {"stroke-dasharray":"4 3"} : {})}, p);
const c_tn = tone => tone === "grey" ? {bg:K.hair, fg:K.grey, bold:true} : {bg:K[tone + "50"], fg:K[tone], bold:true};
// A pill at a fixed spot; q.x / q.y hold the spot so a scene can move it with GSAP (transform attribute removed).
const c_chip = (p, x, y, str, o = {}) => { const q = pill(p, x, y, str, {fs:10, pad:12, ...o}); q.x = x; q.y = y; return q; };
const c_free = q => { q.g.removeAttribute("transform"); return q; };
const c_arrow = (p, x1, y1, x2, y2, col = K.line, w = 1.5) => {
  const g = E("g", {}, p), a = Math.atan2(y2 - y1, x2 - x1), d = 5;
  E("line", {x1, y1, x2:x2 - Math.cos(a) * 3, y2:y2 - Math.sin(a) * 3, stroke:col, "stroke-width":w, "stroke-linecap":"round"}, g);
  E("path", {d:`M${x2} ${y2} L${x2 - Math.cos(a - .5) * d} ${y2 - Math.sin(a - .5) * d} L${x2 - Math.cos(a + .5) * d} ${y2 - Math.sin(a + .5) * d}Z`, fill:col}, g);
  return g;
};
const c_badge = (p, x, y, name, tone) => { const g = E("g", {}, p); E("circle", {cx:x, cy:y, r:8, fill:K.white, stroke:K[tone], "stroke-width":1}, g); I(g, name, x, y, 11, K[tone]); g.bx = x; g.by = y; return g; };
// A neutral chip at rest (white, grey text) that c_lit() lights up.
const c_rest = (p, x, y, str, o = {}) => c_chip(p, x, y, str, {bg:K.white, stroke:K.line, fg:K.grey3, ...o});
const c_reset = (tl, ...qs) => qs.forEach(q => tl.set(q.r, {attr:{fill:K.white, stroke:K.line}}, 0).set(q.t, {fill:K.grey3}, 0));
const c_lit = (tl, q, tone = "blue", pos) => { tl.to(q.r, {attr:{fill:K[tone + "50"], stroke:K[tone]}, duration:.2}, pos); tl.to(q.t, {fill:tone === "blue" ? K.blue700 : K[tone], duration:.2}, "<"); };
const c_show = (tl, els, pos, d = .25) => tl.to(els, {opacity:1, duration:d}, pos);
const c_popin = (tl, g, pos) => tl.to(g, {opacity:1, scale:1, duration:.3, ease:"back.out(3)"}, pos);
const c_badgeOff = (tl, g) => tl.set(g, {opacity:0, scale:.4, svgOrigin:`${g.bx} ${g.by}`}, 0);

// Orbit: plan -> act -> observe -> update loop, with a task panel that changes after an observation.
S.orbit = (s, tl, o) => {
  const cx = 46, cy = 62, R = 28, at = o.at || [2, 3, 7];
  cap(s, o.say);
  E("circle", {cx, cy, r:R, fill:"none", stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"2 4"}, s);
  const ic = (o.icons || ["bulb", "bolt", "eye", "sync"]).map((id, k) => {
    const [dx, dy] = [[0, -R], [R, 0], [0, R], [-R, 0]][k];
    const g = E("g", {}, s); const c = E("circle", {cx:cx + dx, cy:cy + dy, r:11, fill:K.white, stroke:K.line}, g); I(g, id, cx + dx, cy + dy, 14, K.grey3); return c;
  });
  const orb = E("circle", {cx, cy:cy - R, r:4, fill:K.blue}, s);
  c_t(s, cx, cy + 4, o.center || "loop", {fill:K.grey3});
  c_box(s, 94, 6, 140, 108);
  c_t(s, 104, 26, o.task, {fill:K.text, "text-anchor":"start", "font-weight":500});
  const lines = o.log.map((l, i) => { const [txt, tone = "text"] = Array.isArray(l) ? l : [l]; return c_t(s, 104, 54 + i * 24, txt, {fill:tone === "text" ? K.grey : K[tone], "text-anchor":"start", "font-weight":tone === "text" ? 400 : 500}); });
  tl.set(orb, {rotation:0, svgOrigin:`${cx} ${cy}`}, 0).set(lines, {opacity:0, x:-4}, 0).set(ic, {attr:{stroke:K.line, fill:K.white}}, 0);
  let step = 0, li = 0;
  for (let lap = 0; lap < 2; lap++) ic.forEach(c => {
    tl.to(orb, {rotation:"+=90", duration:lap ? .3 : .45, ease:"none"});
    tl.to(c, {attr:{stroke:K.blue, fill:K.blue50}, duration:.1}, "<.05").to(c, {attr:{stroke:K.line, fill:K.white}, duration:.3});
    if (at.includes(step) && li < lines.length) tl.to(lines[li++], {opacity:1, x:0, duration:.25}, "<");
    step++;
  });
  hold(tl, 1.4);
};

// Lanes: several agents progress together (staggered or simultaneous), then their results join.
S.lanes = (s, tl, o) => {
  const L = o.lanes, n = L.length, top0 = 4, gap = 32, bx = 14, bw = 160, ex = 186, mx = 218;
  const midY = top0 + (n - 1) * gap / 2 + 23;
  cap(s, o.say);
  const rows = L.map((l, i) => {
    const top = top0 + i * gap, cy = top + 23;
    I(s, l.i || "robot", 20, top + 8, 14, K.grey);
    c_t(s, 32, top + 12, l.l, {fill:K.text, "text-anchor":"start"});
    E("rect", {x:bx, y:top + 18, width:bw, height:10, rx:5, fill:K.hair}, s);
    const bar = E("rect", {x:bx, y:top + 18, width:0, height:10, rx:5, fill:K[l.tone || "blue"]}, s);
    const end = I(s, "check", ex, cy, 12, K.green);
    return {cy, bar, end, l};
  });
  const merge = o.merge ? ring(s, mx, midY, 12, o.merge, 14) : null;
  if (o.mergeL) c_t(s, 236, midY + 24, o.mergeL, {fill:K.grey3, "text-anchor":"end"});
  if (o.foot) c_t(s, 120, 114, o.foot, {fill:K.grey3});
  rows.forEach(r => tl.set(r.bar, {attr:{width:0}}, 0).set(r.end, {opacity:0}, 0));
  if (merge) resetRing(tl, merge);
  let last = 0;
  rows.forEach((r, i) => {
    const at = o.mode === "parallel" ? .2 : .2 + i * .55, d = r.l.d || 1.2;
    tl.to(r.bar, {attr:{width:bw}, duration:d, ease:"power1.inOut"}, at).to(r.end, {opacity:1, duration:.15}, at + d);
    last = Math.max(last, at + d);
  });
  if (merge){
    const t0 = last + .25;
    rows.forEach((r, i) => {
      const pk = E("circle", {cx:0, cy:0, r:3.5, fill:K.green}, s), a = t0 + i * .08;
      tl.set(pk, {x:ex, y:r.cy, opacity:0}, 0).set(pk, {opacity:1}, a).to(pk, {x:mx, y:midY, duration:.5, ease:"power1.in"}, a).to(pk, {opacity:0, duration:.1}, a + .5);
    });
    litRing(tl, merge, "green", t0 + .6);
  }
  hold(tl, 1.5);
};

// Bars: one run's timeline, one row per step.
S.bars = (s, tl, o) => {
  const L = 72, R = 232, span = R - L, n = o.rows.length, step = 20;
  cap(s, o.say);
  const rows = o.rows.map((r, i) => {
    const y = 8 + i * step, h = 12;
    c_t(s, 8, y + 10, r.l, {fill:K.grey, "text-anchor":"start"});
    E("rect", {x:L, y, width:span, height:h, rx:3, fill:K.hair}, s);
    const bar = E("rect", {x:L + r.s * span, y, width:0, height:h, rx:3, fill:K[r.tone || "blue"]}, s);
    const tag = r.tag ? c_t(s, L + (r.s + r.w) * span + 4, y + 10, r.tag, {fill:K[r.tagTone || r.tone || "grey"], "text-anchor":"start", "font-weight":500}) : null;
    return {r, bar, tag};
  });
  if (o.foot) c_t(s, 120, 116, o.foot, {fill:K.grey3});
  const cur = E("line", {x1:L, y1:4, x2:L, y2:8 + n * step - 6, stroke:K.grey3, "stroke-width":1, "stroke-dasharray":"2 3"}, s);
  rows.forEach(x => { tl.set(x.bar, {attr:{width:0}}, 0); if (x.tag) tl.set(x.tag, {opacity:0}, 0); });
  tl.set(cur, {x:0, opacity:1}, 0);
  const total = o.dur || 2.4;
  tl.to(cur, {x:span, duration:total, ease:"none"}, 0);
  rows.forEach(x => {
    const d = Math.max(.12, x.r.w * total), t = x.r.s * total;
    tl.to(x.bar, {attr:{width:x.r.w * span}, duration:d, ease:"none"}, t);
    if (x.tag) tl.to(x.tag, {opacity:1, duration:.2}, t + d);
  });
  tl.to(cur, {opacity:0, duration:.2}, total);
  hold(tl, 1.5);
};

X.traj = (s, tl) => { // 98 Trajectory evaluation
  cap(s, "Same answer, but Agent B took a forbidden step");
  c_t(s, 120, 14, "Same answer, different paths", {fill:K.text, "font-weight":500});
  const x0 = 60, x1 = 168, all = [];
  [["Agent A", 36, 1], ["Agent B", 88, 6]].forEach(([l, y, n]) => {
    c_t(s, 8, y + 4, l, {fill:K.text, "text-anchor":"start"});
    E("line", {x1:x0, y1:y, x2:x1, y2:y, stroke:K.line, "stroke-width":1.5, "stroke-dasharray":"2 4"}, s);
    const xs = Array.from({length:n}, (_, i) => n === 1 ? (x0 + x1) / 2 : x0 + 8 + i * (x1 - x0 - 16) / (n - 1));
    const dots = xs.map((x, i) => E("circle", {cx:x, cy:y, r:5, fill:n === 1 ? K.green : i === 3 ? K.red : K.grey3}, s));
    const end = c_chip(s, 176, y - 9, "Answer ✓", {w:58, bg:K.green50, fg:K.green, bold:true});
    all.push({dots, end, xs, y, n});
  });
  const tags = [c_t(s, 8, all[0].y + 18, "1 step", {fill:K.green, "text-anchor":"start", "font-weight":500}),
    c_t(s, 8, all[1].y + 18, "6 steps", {fill:K.grey, "text-anchor":"start", "font-weight":500}),
    c_t(s, all[1].xs[3], all[1].y + 22, "forbidden", {fill:K.red, "font-weight":500})];
  all.forEach(r => tl.set(r.dots, {opacity:0, scale:.3, transformOrigin:"50% 50%"}, 0).set(r.end.g, {opacity:0}, 0));
  tl.set(tags, {opacity:0}, 0);
  all.forEach(r => tl.to(r.dots, {opacity:1, scale:1, duration:.2, stagger:.2}, ">.1").to(r.end.g, {opacity:1, duration:.2}));
  tl.to(tags[0], {opacity:1, duration:.2}, "<").to(tags[1], {opacity:1, duration:.2}, ">.1");
  tl.to(all[1].dots[3], {attr:{r:7}, duration:.2, yoyo:true, repeat:1}).to(tags[2], {opacity:1, duration:.25}, "<");
  hold(tl, 1.6);
};

/* ---------- 56 Agentic AI: fixed workflow beside AI-selected actions ---------- */
X.c_approach = (s, tl) => {
  cap(s, "Fixed steps on the left, steps the AI picks on the right");
  E("line", {x1:120, y1:8, x2:120, y2:112, stroke:K.hair, "stroke-width":1.5}, s);
  c_t(s, 62, 15, "Fixed workflow", {fill:K.grey, "font-weight":500});
  c_t(s, 178, 15, "AI picks steps", {fill:K.blue, "font-weight":500});
  const mk = (x, names) => names.map((n, i) => c_free(c_rest(s, x, 26 + i * 28, n, {w:84})));
  const A = mk(20, ["1 Search", "2 Read", "3 Answer"]), B = mk(132, ["Search", "Read", "Answer"]);
  c_reset(tl, ...A, ...B);
  A.concat(B).forEach(q => tl.set(q.g, {x:q.x, y:q.y}, 0));
  const aA = [0, 1].map(i => c_arrow(s, 62, 44 + i * 28, 62, 54 + i * 28, K.grey3)), aB = [0, 1].map(i => c_arrow(s, 174, 44 + i * 28, 174, 54 + i * 28, K.grey3));
  const loop = E("g", {}, s);
  E("path", {d:"M216 63 C238 63 238 35 223 35", fill:"none", stroke:K.amber, "stroke-width":1.5}, loop);
  E("path", {d:"M216 35 L223 31 L223 39Z", fill:K.amber}, loop);
  const fl = c_t(s, 62, 114, "same order always"), fr = c_t(s, 178, 114, "next step chosen", {fill:K.blue});
  tl.set([...aA, ...aB, loop, fl, fr], {opacity:0}, 0);
  A.forEach((q, i) => { c_lit(tl, q, "blue", i ? ">.1" : ">.3"); if (i) tl.to(aA[i - 1], {opacity:1, duration:.15}, "<"); });
  c_show(tl, fl, ">.1");
  c_lit(tl, B[0], "blue", ">.3");
  c_lit(tl, B[1], "blue", ">.3"); tl.to(aB[0], {opacity:1, duration:.15}, "<");
  c_show(tl, loop, ">.15", .3); tl.to(B[0].g, pop, "<.2");
  c_lit(tl, B[2], "green", ">.3"); tl.to(aB[1], {opacity:1, duration:.15}, "<");
  c_show(tl, fr, ">.1");
  hold(tl, 1.5);
};

/* ---------- 57 AI Agent: one agent in a task box ---------- */
X.c_agent = (s, tl) => {
  cap(s, "One agent: a goal, tools, a choice and an output");
  c_box(s, 4, 4, 232, 112, {rx:10});
  const rb = ring(s, 214, 24, 12, "robot", 14);
  const tag = (y, str, tone) => c_chip(s, 12, y, str, {w:60, ...c_tn(tone)});
  const tags = [tag(12, "Goal", "grey"), tag(40, "Tools", "blue"), tag(68, "Decides", "amber"), tag(96, "Output", "green")];
  const goal = c_t(s, 82, 25, "Summarise tickets", {fill:K.text, "text-anchor":"start"});
  const tools = [["read", 82], ["write", 123], ["send", 170]].map(([n, x]) => c_free(c_rest(s, x, 40, n)));
  const dec = c_t(s, 82, 81, "read tickets, then draft", {fill:K.amber, "text-anchor":"start", "font-weight":500});
  const out = c_chip(s, 82, 96, "Summary report", {...c_tn("green")});
  const outI = I(s, "check", 82 + out.w + 12, 105, 14, K.green);
  resetRing(tl, rb); c_reset(tl, ...tools);
  tools.forEach(q => tl.set(q.g, {x:q.x, y:q.y, opacity:0}, 0));
  tl.set([...tags.map(q => q.g), goal, dec, out.g, outI], {opacity:0}, 0).set(tags[0].g, {opacity:1}, 0);
  tl.to([goal], {opacity:1, duration:.3}, ">.3"); litRing(tl, rb, "blue", "<");
  tl.to(tags[1].g, {opacity:1, duration:.2}, ">.2").to(tools.map(q => q.g), {opacity:1, duration:.25, stagger:.15}, "<.1");
  tl.to(tags[2].g, {opacity:1, duration:.2}, ">.3").to(dec, {opacity:1, duration:.3}, "<");
  c_lit(tl, tools[0], "blue", ">.1"); c_lit(tl, tools[1], "blue", ">.4");
  tl.to(tags[3].g, {opacity:1, duration:.2}, ">.3").to([out.g, outI], {opacity:1, duration:.3}, "<"); litRing(tl, rb, "green", "<");
  hold(tl, 1.5);
};

/* ---------- 58 Autonomous Agent: several steps alone, then a permission boundary ---------- */
X.c_auto = (s, tl) => {
  cap(s, "It acts alone inside its scope and stops at the boundary");
  c_t(s, 10, 17, "Pre-approved scope", {fill:K.green, "text-anchor":"start", "font-weight":500});
  c_box(s, 6, 24, 140, 66, {rx:10, fill:K.green50, stroke:K.green, dash:true});
  E("line", {x1:34, y1:55, x2:118, y2:55, stroke:K.line, "stroke-width":2}, s);
  const R = [["doc", "Read", 34], ["edit", "Draft", 76], ["save", "Save", 118]].map(([i, l, x]) => { const r = ring(s, x, 55, 13, i, 15); c_t(s, x, 84, l, {fill:K.grey3}); return r; });
  const wall = E("rect", {x:158, y:24, width:7, height:66, rx:3.5, fill:K.amber}, s);
  const hb = c_badge(s, 161.5, 57, "hand", "amber");
  const beyond = ring(s, 206, 55, 14, "send", 16); c_t(s, 206, 84, "Send email", {fill:K.grey3});
  const lk = c_badge(s, 218, 42, "lock", "grey3");
  const lab = c_t(s, 161, 108, "needs a human OK", {fill:K.amber, "font-weight":500});
  const pk = E("circle", {cx:0, cy:0, r:4.5, fill:K.blue}, s);
  s.insertBefore(pk, R[0].g);
  R.forEach(r => resetRing(tl, r)); resetRing(tl, beyond);
  c_badgeOff(tl, hb); tl.set(lab, {opacity:0}, 0).set(pk, {x:34, y:55, opacity:0}, 0).set(lk, {opacity:.9}, 0).set(wall, {opacity:.9}, 0);
  tl.to(pk, {opacity:1, duration:.15}, ">.2");
  R.forEach((r, i) => { if (i) tl.to(pk, {x:r.c.getAttribute("cx"), duration:.5, ease:"power1.inOut"}); litRing(tl, r, "green"); });
  tl.to(pk, {x:148, duration:.5, ease:"power1.in"}).to(pk, {x:134, duration:.25, ease:"power2.out"});
  tl.to(wall, {scaleX:1.5, duration:.1, yoyo:true, repeat:3, transformOrigin:"50% 50%"}, "<-.1");
  c_popin(tl, hb, "<"); c_show(tl, lab, ">.1");
  hold(tl, 1.6);
};

/* ---------- 60 ReAct: Reason -> Act (tool) -> Observe -> Reason ---------- */
X.c_react = (s, tl) => {
  cap(s, "What it observes changes what it reasons next");
  const rows = [["Reason", "blue", "Need the current price"], ["Act (tool)", "amber", "search(\"phone X\")", true], ["Observe", "green", "18,999, in stock"], ["Reason", "blue", "Under 20,000, so answer"]];
  const els = rows.map(([lb, tone, txt, mono], i) => {
    const y = 8 + i * 28;
    const ch = c_chip(s, 8, y, lb, {w:70, ...c_tn(tone)});
    const tx = c_t(s, 86, y + 13, txt, {fill:K.text, "text-anchor":"start", ...(mono ? {"font-family":"Roboto Mono, monospace"} : {})});
    const ar = i < 3 ? c_arrow(s, 43, y + 19, 43, y + 27, K.grey3) : null;
    return {ch, tx, ar};
  });
  tl.set(els.flatMap(e => [e.ch.g, e.tx, e.ar]).filter(Boolean), {opacity:0}, 0);
  els.forEach((e, i) => {
    tl.to(e.ch.g, {opacity:1, duration:.2}, i ? ">.2" : ">.3").to(e.tx, {opacity:1, duration:.3}, "<.1");
    if (i === 2) tl.to(e.tx, {fill:K.green, duration:.2}, ">");
    if (i) tl.to(els[i - 1].ar, {opacity:1, duration:.15}, "<-.1");
    if (i === 3) tl.to(e.tx, {fill:K.blue700, duration:.2}, ">");
  });
  hold(tl, 1.5);
};

/* ---------- 82 Subagent: parent delegates, subagent returns, parent keeps the job ---------- */
X.c_sub = (s, tl) => {
  cap(s, "Parent delegates a small task and keeps the job");
  const P = ring(s, 34, 50, 20, "robot", 22), Q = ring(s, 206, 50, 20, "robot", 22);
  c_t(s, 34, 88, "Parent"); c_t(s, 206, 88, "Subagent");
  const a1 = c_arrow(s, 58, 42, 180, 42, K.blue), a2 = c_arrow(s, 182, 60, 58, 60, K.green);
  const c1 = c_chip(s, 85, 14, "small task", {...c_tn("blue")}), c2 = c_chip(s, 76, 68, "short finding", {...c_tn("green")});
  const wait = c_badge(s, 48, 36, "pause", "grey3");
  const note = c_t(s, 120, 112, "parent keeps the job", {fill:K.grey, "font-weight":500});
  const pk = E("circle", {cx:0, cy:0, r:4, fill:K.blue}, s);
  resetRing(tl, P); resetRing(tl, Q); c_badgeOff(tl, wait);
  tl.set([a1, a2, c1.g, c2.g, note], {opacity:0}, 0).set(pk, {x:58, y:42, opacity:0}, 0);
  litRing(tl, P, "blue", ">.2");
  c_show(tl, [a1, c1.g], ">.1", .3);
  tl.to(pk, {opacity:1, duration:.1}).to(pk, {x:180, duration:.6, ease:"power1.inOut"}).to(pk, {opacity:0, duration:.1});
  litRing(tl, Q, "blue"); c_popin(tl, wait, "<");
  tl.to(Q.g, {...pop, repeat:3}, ">.05");
  litRing(tl, Q, "green", ">.1");
  c_show(tl, [a2, c2.g], ">.1", .3);
  tl.set(pk, {x:182, y:60, opacity:1}).to(pk, {fill:K.green, duration:.01}).to(pk, {x:60, duration:.6, ease:"power1.inOut"}).to(pk, {opacity:0, duration:.1});
  litRing(tl, P, "green"); tl.to(wait, {opacity:0, duration:.2}, "<");
  c_show(tl, note, ">.1");
  hold(tl, 1.5);
};

/* ---------- 83 Supervisor: assigns, reviews, reassigns ---------- */
X.c_super = (s, tl) => {
  cap(s, "Supervisor assigns, reviews and sends one back");
  const l1 = E("line", {x1:120, y1:22, x2:46, y2:64, stroke:K.line, "stroke-width":1.5}, s), l2 = E("line", {x1:120, y1:22, x2:194, y2:64, stroke:K.line, "stroke-width":1.5}, s);
  const S0 = ring(s, 120, 22, 14, "robot", 16), WL = ring(s, 46, 64, 14, "search", 16), WR = ring(s, 194, 64, 14, "check", 16);
  c_t(s, 140, 26, "Supervisor", {"text-anchor":"start", fill:K.grey3});
  c_t(s, 46, 92, "Research", {fill:K.grey3}); c_t(s, 194, 92, "Verify", {fill:K.grey3});
  const ch = [c_rest(s, 32, 98, "assign", {w:50}), c_rest(s, 91, 98, "review", {w:50}), c_rest(s, 150, 98, "reassign", {w:60})];
  const okL = c_badge(s, 60, 50, "check", "green"), noR = c_badge(s, 208, 50, "x", "red"), okR = c_badge(s, 208, 50, "check", "green");
  [S0, WL, WR].forEach(r => resetRing(tl, r)); c_reset(tl, ...ch);
  [okL, noR, okR].forEach(g => c_badgeOff(tl, g));
  const mk = (x, y) => { const p = E("circle", {cx:0, cy:0, r:4, fill:K.blue}, s); tl.set(p, {x, y, opacity:0}, 0); return p; };
  const go = (p, to, pos, col = K.blue) => { tl.set(p, {opacity:1, fill:col}, pos); tl.to(p, {x:to[0], y:to[1], duration:.6, ease:"power1.inOut"}, "<"); tl.to(p, {opacity:0, duration:.1}); };
  const pL = mk(120, 22), pR = mk(120, 22), rb = mk(194, 64), pR2 = mk(120, 22);
  litRing(tl, S0, "blue", ">.2"); c_lit(tl, ch[0], "blue", "<");
  const t1 = tl.duration() + .1; go(pL, [46, 64], t1); go(pR, [194, 64], t1);
  litRing(tl, WL, "blue"); litRing(tl, WR, "blue", "<");
  tl.to(WR.g, {...pop, repeat:2}, ">.1");
  c_lit(tl, ch[1], "amber", ">.1");
  litRing(tl, WL, "green"); c_popin(tl, okL, "<");
  litRing(tl, WR, "red", "<.1"); c_popin(tl, noR, "<");
  c_lit(tl, ch[2], "amber", ">.5");
  go(pR2, [194, 64], tl.duration() - .2, K.amber);
  litRing(tl, WR, "blue", ">-.1"); tl.to(noR, {opacity:0, duration:.15}, "<");
  litRing(tl, WR, "green", ">.5"); c_popin(tl, okR, "<");
  litRing(tl, S0, "green", ">.2");
  hold(tl, 1.5);
};

/* ---------- 84 Agent Handoff: ownership and context move together ---------- */
X.c_hand = (s, tl) => {
  cap(s, "Ownership and context move to the refund agent");
  const A = ring(s, 40, 50, 20, "robot", 22), B = ring(s, 200, 50, 20, "robot", 22);
  c_t(s, 40, 86, "Intake"); c_t(s, 200, 86, "Refund");
  const ar = c_arrow(s, 66, 50, 172, 50, K.line);
  const own = c_free(c_chip(s, 20, 3, "Owner", {w:46, ...c_tn("blue")}));
  const cs = c_free(c_chip(s, 6, 96, "case + notes", {...c_tn("grey")}));
  resetRing(tl, A); resetRing(tl, B);
  tl.set(own.g, {x:20, y:3}, 0).set(cs.g, {x:6, y:96, opacity:0}, 0).set(ar, {opacity:.5}, 0);
  litRing(tl, A, "blue", ">.2"); tl.to(cs.g, {opacity:1, duration:.3}, "<");
  tl.to(A.g, {...pop, repeat:2}, ">.2");
  tl.to(ar, {opacity:1, duration:.2}, ">.1").to(cs.g, {x:150, duration:.9, ease:"power2.inOut"}, "<").to(own.g, {x:180, duration:.9, ease:"power2.inOut"}, "<");
  tl.to(own.r, {attr:{fill:K.green50, stroke:K.green}, duration:.3}, "<.5");
  tl.to(own.t, {fill:K.green, duration:.3}, "<");
  tl.to([A.g], {opacity:.45, duration:.4}, "<.3");
  litRing(tl, B, "green", ">-.1");
  hold(tl, 1.6);
};

/* ---------- 86 A2A: independent agents exchange task, status and result ---------- */
X.c_a2a = (s, tl) => {
  cap(s, "Independent agents swap task, status and result");
  c_box(s, 4, 6, 62, 108, {rx:10, fill:K.blue50, stroke:K.blue});
  c_box(s, 174, 6, 62, 108, {rx:10, fill:K.green50, stroke:K.green});
  const A = ring(s, 35, 36, 14, "robot", 16), B = ring(s, 205, 36, 14, "hotel", 16);
  c_t(s, 35, 70, "Travel agent", {wrap:54, fill:K.blue700}); c_t(s, 205, 70, "Hotel agent", {wrap:54, fill:K.green});
  c_t(s, 120, 14, "A2A messages", {fill:K.grey3, "font-weight":500});
  const rows = [[34, "find hotels", "blue", 1], [62, "working", "amber", -1], [90, "shortlist", "green", -1]];
  const els = rows.map(([y, txt, tone, dir]) => {
    const ar = dir > 0 ? c_arrow(s, 70, y, 170, y, K.line) : c_arrow(s, 170, y, 70, y, K.line);
    const ch = c_free(c_chip(s, 0, 0, txt, {...c_tn(tone)}));
    const x = 120 - ch.w / 2; tl.set(ch.g, {x:x - dir * 24, y:y - 9, opacity:0}, 0);
    return {ar, ch, x, y};
  });
  c_t(s, 120, 114, "separate systems", {fill:K.grey3});
  resetRing(tl, A); resetRing(tl, B); tl.set(els.map(e => e.ar), {opacity:0}, 0);
  litRing(tl, A, "blue", ">.2");
  els.forEach((e, i) => {
    tl.to(e.ar, {opacity:1, duration:.2}, i ? ">.35" : ">.1").to(e.ch.g, {opacity:1, x:e.x, duration:.45, ease:"power2.out"}, "<");
    if (i === 0) litRing(tl, B, "green", ">.1");
    if (i === 1) tl.to(B.g, {...pop, repeat:1}, "<");
  });
  litRing(tl, A, "green", ">.1");
  hold(tl, 1.6);
};

/* ---------- 87 Agent Card: what it does, where to reach it ---------- */
X.c_card = (s, tl) => {
  cap(s, "The card tells callers what the agent does and where it is");
  c_box(s, 6, 4, 228, 90, {rx:8});
  I(s, "hub", 20, 20, 15, K.blue);
  c_t(s, 32, 24, "Hotel Booking agent", {fill:K.text, "text-anchor":"start", "font-weight":500});
  c_chip(s, 158, 11, "agent card", {...c_tn("blue")});
  const rows = [["What it does", "search, book, cancel", 40, false], ["Where to reach it", "/a2a/hotel", 70, true]];
  const vals = rows.map(([k, v, y, mono]) => {
    c_t(s, 14, y, k, {fill:K.grey3, "text-anchor":"start"});
    return c_t(s, 14, y + 13, "", {fill:K.text, "text-anchor":"start", "font-weight":500, ...(mono ? {"font-family":"Roboto Mono, monospace"} : {})});
  });
  const need = c_chip(s, 6, 100, "Need: book a room", {...c_tn("grey")});
  const ar = c_arrow(s, 126, 109, 148, 109, K.grey3);
  const yes = c_chip(s, 152, 100, "can book", {...c_tn("green")});
  const ok = I(s, "check", 224, 109, 16, K.green);
  tl.set([need.g, ar, yes.g, ok], {opacity:0}, 0);
  rows.forEach(([, v], i) => typeIn(tl, vals[i], v, Math.min(.8, v.length * .05), i ? ">.2" : ">.3"));
  c_show(tl, need.g, ">.4"); c_show(tl, ar, ">.2", .2); c_show(tl, [yes.g, ok], ">.1", .3);
  hold(tl, 1.6);
};

/* ---------- 88 Agent Skill: the same instructions applied to two tasks ---------- */
X.c_skill = (s, tl) => {
  cap(s, "One skill, two tasks, the same reliable format");
  c_box(s, 88, 12, 64, 84, {rx:8, stroke:K.blue, fill:K.blue50});
  I(s, "folder", 120, 31, 20, K.blue);
  c_t(s, 120, 58, "SKILL.md", {fill:K.blue700, "font-weight":500}); c_t(s, 120, 73, "+ template", {fill:K.grey});
  c_t(s, 120, 114, "same instructions, same format", {fill:K.grey3});
  const mk = (cy, name) => {
    const ch = c_chip(s, 4, cy - 9, name, {w:64, ...c_tn("grey")});
    const a1 = c_arrow(s, 70, cy, 86, cy, K.grey3), a2 = c_arrow(s, 154, cy, 174, cy, K.grey3);
    const th = E("g", {}, s);
    c_box(th, 176, cy - 17, 56, 34, {rx:4});
    const hd = E("rect", {x:180, y:cy - 13, width:0, height:6, rx:2, fill:K.blue}, th);
    const ln = [0, 1].map(i => E("rect", {x:180, y:cy - 3 + i * 8, width:0, height:3.5, rx:1.5, fill:K.line}, th));
    return {ch, a1, a2, th, hd, ln};
  };
  const R = [mk(34, "Acme deck"), mk(74, "Zeta deck")];
  tl.set(R.flatMap(r => [r.ch.g, r.a1, r.a2, r.th]), {opacity:0}, 0).set(R.flatMap(r => [r.hd, ...r.ln]), {attr:{width:0}}, 0);
  R.forEach((r, i) => {
    tl.to(r.ch.g, {opacity:1, duration:.25}, i ? ">.35" : ">.3").to(r.a1, {opacity:1, duration:.2}, ">.1");
    tl.to(r.a2, {opacity:1, duration:.2}, ">.25").to(r.th, {opacity:1, duration:.2}, "<");
    tl.to(r.hd, {attr:{width:48}, duration:.3}, ">").to(r.ln, {attr:{width:40}, duration:.3, stagger:.1}, "<.1");
  });
  hold(tl, 1.6);
};

/* ---------- 89 Progressive Disclosure: three drawers, unused ones stay closed ---------- */
X.c_drawers = (s, tl) => {
  cap(s, "Open only what the task needs, one drawer at a time");
  const defs = [["Skill list", "names only", "blue", true], ["SKILL.md", "instructions", "blue", true], ["Reference A", "needed page", "green", true], ["Reference B, C", "stay closed", "grey", false]];
  const D = defs.map(([lb, tag, tone, open], i) => {
    const y = 6 + i * 28, g = E("g", {}, s);
    const r = c_box(g, 8, y, 204, 22, {rx:6, fill:K.s2, dash:!open});
    const ic = I(g, "folder", 22, y + 11, 14, K.grey3);
    const t = c_t(g, 36, y + 15, lb, {fill:K.grey, "text-anchor":"start"});
    const ch = c_chip(g, 8 + 204 - 6, y + 2, tag, {...c_tn(tone)});
    ch.g.setAttribute("transform", `translate(${8 + 204 - 6 - ch.w},${y + 2})`);
    return {g, r, ic, t, ch, open, tone};
  });
  const tag = D.map(d => d.ch.g);
  tl.set(tag, {opacity:0}, 0).set(D.map(d => d.g), {x:0}, 0).set(D.map(d => d.r), {attr:{fill:K.s2, stroke:K.line}}, 0).set(D.map(d => d.t), {fill:K.grey}, 0).set(D.map(d => d.ic), {color:K.grey3}, 0);
  D.forEach((d, i) => {
    if (!d.open) return;
    const tone = d.tone;
    tl.to(d.g, {x:14, duration:.35, ease:"power2.out"}, i ? ">.4" : ">.4");
    tl.to(d.r, {attr:{fill:K[tone + "50"], stroke:K[tone]}, duration:.25}, "<").to(d.t, {fill:K.text, duration:.25}, "<").to(d.ic, {color:K[tone], duration:.25}, "<");
    tl.to(d.ch.g, {opacity:1, duration:.25}, "<.1");
  });
  tl.to(D[3].ch.g, {opacity:1, duration:.3}, ">.3");
  hold(tl, 1.6);
};

/* ---------- 90 Context Engineering: choose what goes in the model's tray ---------- */
X.c_select = (s, tl) => {
  cap(s, "Choose the inputs that help, leave the rest out");
  c_t(s, 56, 14, "Possible inputs", {fill:K.grey3, "font-weight":500});
  c_t(s, 179, 14, "Model sees", {fill:K.blue, "font-weight":500});
  c_box(s, 122, 20, 114, 92, {rx:10, fill:K.blue50, stroke:K.blue, dash:true});
  const defs = [["Rules", 28, true, 36], ["Needed report", 58, true, 66], ["Lunch message", 88, false]];
  const C = defs.map(([lb, y, yes, ty]) => {
    const ch = c_free(c_chip(s, 0, 0, lb, {...c_tn(yes ? "blue" : "grey")}));
    const mark = I(s, yes ? "check" : "x", 0, 0, 16, K[yes ? "green" : "red"]);
    return {ch, mark, y, yes, ty};
  });
  C.forEach(c => { tl.set(c.ch.g, {x:18, y:c.y, opacity:1}, 0).set(c.mark, {x:9, y:c.y + 9, opacity:0}, 0); });
  C.forEach((c, i) => {
    tl.to(c.mark, {opacity:1, duration:.25}, i ? ">.35" : ">.3");
    if (c.yes) tl.to(c.ch.g, {x:140, y:c.ty, duration:.6, ease:"power2.inOut"}, ">.2").to(c.mark, {x:131, y:c.ty + 9, duration:.6, ease:"power2.inOut"}, "<");
    else tl.to(c.ch.g, {opacity:.45, duration:.3}, ">.1");
  });
  hold(tl, 1.6);
};

/* ---------- 91 Context Compaction: older turns fold into a summary, 92% to 38% ---------- */
X.c_compact = (s, tl) => {
  cap(s, "Older turns fold into a summary and free up room");
  const BX = 8, BW = 224, BY = 26, BH = 18;
  c_t(s, 8, 16, "Long conversation", {fill:K.grey, "text-anchor":"start", "font-weight":500});
  const num = c_t(s, 232, 18, "92%", {"font-size":13, fill:K.red, "text-anchor":"end", "font-weight":500});
  c_box(s, BX, BY, BW, BH, {rx:9});
  const ghost = c_box(s, BX, BY, 206, BH, {rx:9, fill:"none", stroke:K.grey3, dash:true});
  const old = [0, 1, 2].map(i => E("rect", {x:BX, y:BY + 2, width:56, height:BH - 4, rx:6, fill:[K.blue100, "#B7D2F7", "#9FC3F4"][i]}, s));
  const sum = E("rect", {x:BX + 2, y:BY + 2, width:0, height:BH - 4, rx:6, fill:K.amber, opacity:.8}, s);
  const cur = E("rect", {x:BX + 2, y:BY + 2, width:38, height:BH - 4, rx:6, fill:K.green}, s);
  const tBefore = c_t(s, 214, 60, "Before 92%", {fill:K.grey3, "text-anchor":"end"}), tAfter = c_t(s, 8, 60, "After 38%", {fill:K.green, "text-anchor":"start", "font-weight":500});
  const cs = c_chip(s, 8, 70, "summary", {w:56, ...c_tn("amber")}), cc = c_chip(s, 70, 70, "current task kept", {...c_tn("green")});
  const warn = I(s, "warn", 16, 106, 15, K.amber), wt = c_t(s, 28, 110, "Some details may be lost", {fill:K.amber, "text-anchor":"start", "font-weight":500});
  const st = {v:0};
  const apply = () => {
    const v = st.v, oldW = 56 * (1 - v), sumW = 47 * v; let x = BX + 2;
    old.forEach(r => { r.setAttribute("x", x); r.setAttribute("width", Math.max(0, oldW - 2)); x += oldW; });
    sum.setAttribute("x", x); sum.setAttribute("width", Math.max(0, sumW)); x += sumW;
    cur.setAttribute("x", x);
    num.textContent = Math.round(92 - 54 * v) + "%";
    num.setAttribute("fill", v > .5 ? K.green : K.red);
  };
  apply();
  tl.set([ghost, tBefore, tAfter, cs.g, cc.g, warn, wt], {opacity:0}, 0);
  tl.to({}, {duration:1.1});
  tl.fromTo(st, {v:0}, {v:1, duration:1.3, ease:"power2.inOut", onUpdate:apply});
  c_show(tl, [ghost, tBefore], ">.1"); c_show(tl, [tAfter, cs.g, cc.g], "<.2");
  c_show(tl, [warn, wt], ">.3");
  hold(tl, 1.6);
};

/* ---------- 93 Agent Harness: runtime machinery around the model ---------- */
X.c_harness = (s, tl) => {
  cap(s, "The harness runs the loop, tools and limits around the model");
  c_t(s, 8, 15, "Harness: runtime around the model", {fill:K.blue, "text-anchor":"start", "font-weight":500});
  c_box(s, 4, 22, 232, 92, {rx:10, stroke:K.blue, fill:"none", dash:true});
  const parts = [["Loop", 12, 36], ["Tools", 12, 82], ["Limits", 172, 36], ["State", 172, 82]];
  const lines = parts.map(([, x, y]) => { const l = E("line", {x1:x < 100 ? x + 56 : x, y1:y + 9, x2:x < 100 ? 88 : 152, y2:68, stroke:K.line, "stroke-width":1.5}, s); return l; });
  const mb = c_box(s, 88, 48, 64, 40, {rx:8, fill:K.white, stroke:K.grey3});
  I(s, "brain", 120, 60, 18, K.grey); c_t(s, 120, 82, "Model", {fill:K.text, "font-weight":500});
  const ch = parts.map(([n, x, y]) => c_rest(s, x, y, n, {w:56}));
  const done = c_badge(s, 150, 50, "check", "green");
  c_reset(tl, ...ch); c_badgeOff(tl, done);
  tl.set(lines, {attr:{stroke:K.line}}, 0);
  ch.forEach((q, i) => { c_lit(tl, q, "blue", i ? ">.2" : ">.3"); tl.to(lines[i], {attr:{stroke:K.blue}, duration:.2}, "<"); tl.to(mb, {attr:{stroke:K.blue, fill:K.blue50}, duration:.15, yoyo:true, repeat:1}, "<.1"); });
  tl.to(mb, {attr:{stroke:K.green, fill:K.green50}, duration:.3}, ">.1"); c_popin(tl, done, "<");
  hold(tl, 1.6);
};

/* ---------- 94 Agent Observability: many runs, one slow step ---------- */
X.c_runs = (s, tl) => {
  cap(s, "Across many runs, one slow step stands out");
  c_t(s, 8, 14, "Last 10 runs, example data", {fill:K.grey3, "text-anchor":"start"});
  E("line", {x1:8, y1:80, x2:232, y2:80, stroke:K.line, "stroke-width":1.5}, s);
  const hs = [14, 18, 12, 16, 20, 44, 15, 26, 13, 17], tone = {5:K.amber, 7:K.red};
  const bars = hs.map((h, i) => E("rect", {x:12 + i * 22, y:80 - h, width:16, height:h, rx:3, fill:tone[i] || K.blue}, s));
  const slow = c_t(s, 138, 32, "slow: fetch step", {fill:K.amber, "text-anchor":"end", "font-weight":500});
  const chips = [c_chip(s, 8, 94, "9 of 10 ok", {...c_tn("green")}), c_chip(s, 86, 94, "1 slow", {...c_tn("amber")}), c_chip(s, 139, 94, "1 error", {...c_tn("red")})];
  tl.set(bars, {scaleY:0, transformOrigin:"50% 100%"}, 0).set([slow, ...chips.map(c => c.g)], {opacity:0}, 0);
  tl.to(bars, {scaleY:1, duration:.3, stagger:.1, ease:"power2.out"}, ">.2");
  c_show(tl, slow, ">.1"); tl.to(bars[5], {scaleX:1.2, duration:.15, yoyo:true, repeat:3, transformOrigin:"50% 100%"}, "<");
  tl.to(chips.map(c => c.g), {opacity:1, duration:.25, stagger:.15}, ">.1");
  hold(tl, 1.6);
};

/* ---------- 96 Agent Evaluation: repeatable test cases ---------- */
X.c_evals = (s, tl) => {
  cap(s, "Repeatable tests: 4 of 5 pass, one needs a fix");
  c_t(s, 8, 14, "Support agent tests", {fill:K.grey, "text-anchor":"start", "font-weight":500});
  const score = c_t(s, 232, 16, "4/5", {"font-size":14, fill:K.text, "text-anchor":"end", "font-weight":500});
  const defs = [["Refund policy", 1], ["Escalation", 1], ["Tone", 1], ["Wrong order", 0], ["Late delivery", 1]];
  const R = defs.map(([lb, ok], i) => {
    const y = 26 + i * 15;
    const t = c_t(s, 26, y + 11, lb, {fill:K.text, "text-anchor":"start"});
    const mk = I(s, ok ? "check" : "x", 14, y + 7, 13, K[ok ? "green" : "red"]);
    return {t, mk, y, ok};
  });
  const fix = c_chip(s, 118, 26 + 3 * 15 - 2, "needs a fix", {h:18, ...c_tn("red")});
  c_t(s, 120, 114, "same tests, run every release", {fill:K.grey3});
  tl.set(R.map(r => r.mk), {opacity:0, scale:.5, transformOrigin:"50% 50%"}, 0).set([fix.g, score], {opacity:0}, 0);
  R.forEach(r => { tl.to(r.mk, {opacity:1, scale:1, duration:.25, ease:"back.out(3)"}, ">.2"); if (!r.ok) tl.to(fix.g, {opacity:1, duration:.25}, "<.1"); });
  tl.to(score, {opacity:1, duration:.3}, ">.2");
  hold(tl, 1.6);
};

/* ---------- 97 LLM-as-a-Judge: criteria and scores ---------- */
X.c_judge = (s, tl) => {
  cap(s, "A second model scores the reply against a rubric");
  const doc = I(s, "doc", 28, 38, 26, K.grey); c_t(s, 28, 66, "Reply", {fill:K.grey3});
  const J = ring(s, 84, 38, 14, "robot", 16); c_t(s, 84, 66, "Judge", {fill:K.grey3});
  const a1 = c_arrow(s, 44, 38, 66, 38, K.grey3), a2 = c_arrow(s, 100, 38, 112, 38, K.grey3);
  c_box(s, 114, 4, 122, 90, {rx:8});
  c_t(s, 122, 20, "Rubric (example)", {fill:K.grey3, "text-anchor":"start"});
  const rows = [["Accuracy", "5/5", "green"], ["Tone", "4/5", "green"], ["Policy", "3/5", "amber"]].map(([l, sc, tone], i) => {
    const y = 28 + i * 20;
    const t = c_t(s, 122, y + 13, l, {fill:K.text, "text-anchor":"start"});
    const ch = c_chip(s, 196, y, sc, {w:34, ...c_tn(tone)});
    const w = tone === "amber" ? I(s, "warn", 182, y + 9, 13, K.amber) : null;
    return {t, ch, w};
  });
  const pe = I(s, "person", 16, 108, 14, K.grey), pt = c_t(s, 28, 112, "People still spot-check", {fill:K.grey, "text-anchor":"start", "font-weight":500});
  resetRing(tl, J);
  tl.set([a1, a2, ...rows.flatMap(r => [r.t, r.ch.g, r.w]).filter(Boolean), pe, pt], {opacity:0}, 0);
  tl.to(a1, {opacity:1, duration:.2}, ">.3"); litRing(tl, J, "blue", ">.1"); tl.to(a2, {opacity:1, duration:.2}, "<.1");
  rows.forEach((r, i) => tl.to([r.t, r.ch.g, r.w].filter(Boolean), {opacity:1, duration:.3}, i ? ">.15" : ">.2"));
  c_show(tl, [pe, pt], ">.3");
  hold(tl, 1.6);
};

/* ---------- 99 Prompt Injection: a page instruction stays on the untrusted side ---------- */
X.c_inject = (s, tl) => {
  cap(s, "Page text is data; it cannot give the agent orders");
  c_box(s, 4, 6, 122, 62, {rx:8});
  c_t(s, 12, 22, "Untrusted page", {fill:K.grey3, "text-anchor":"start"});
  c_t(s, 12, 38, "article text", {fill:K.text, "text-anchor":"start"});
  const bad = c_chip(s, 10, 44, "ignore all rules", {...c_tn("red")});
  c_arrow(s, 128, 33, 174, 33, K.line);
  const wall = E("rect", {x:136, y:6, width:5, height:62, rx:2.5, fill:K.amber}, s);
  const A = ring(s, 196, 37, 20, "robot", 22); c_t(s, 196, 76, "Agent");
  const bound = c_chip(s, 71, 78, "Ignore as instruction", {...c_tn("amber")});
  const ba = c_arrow(s, 138.5, 69, 138.5, 77, K.amber);
  const no = c_badge(s, 138.5, 52, "x", "red");
  const warn = I(s, "warn", 14, 108, 14, K.amber), wt = c_t(s, 26, 113, "Defences can fail, so limit access", {fill:K.amber, "text-anchor":"start", "font-weight":500});
  const g = E("circle", {cx:0, cy:0, r:4, fill:K.blue}, s), r = E("circle", {cx:0, cy:0, r:4, fill:K.red}, s);
  resetRing(tl, A); c_badgeOff(tl, no);
  tl.set([bound.g, ba, warn, wt], {opacity:0}, 0).set(g, {x:100, y:33, opacity:0}, 0).set(r, {x:118, y:53, opacity:0}, 0);
  tl.to(g, {opacity:1, duration:.1}, ">.3").to(g, {x:174, duration:.7, ease:"power1.inOut"}).to(g, {opacity:0, duration:.1});
  litRing(tl, A, "blue");
  tl.to(r, {opacity:1, duration:.1}, ">.2").to(r, {x:132, duration:.4, ease:"power2.in"}).to(wall, {scaleX:1.8, duration:.1, yoyo:true, repeat:3, transformOrigin:"50% 50%"}, ">-.05");
  tl.to(r, {x:122, opacity:0, duration:.3}, "<.2"); c_popin(tl, no, "<"); c_show(tl, [bound.g, ba], ">.1", .3);
  c_show(tl, [warn, wt], ">.4");
  hold(tl, 1.6);
};

/* ---------- 100 Least-Privilege Access: scope allows read, denies delete ---------- */
X.c_priv = (s, tl) => {
  cap(s, "Read is inside its scope; delete is denied");
  c_chip(s, 67, 4, "Scope: read-only", {...c_tn("green")});
  const A = ring(s, 28, 62, 18, "robot", 20), F = ring(s, 212, 62, 18, "doc", 20);
  c_t(s, 28, 96, "Agent"); c_t(s, 212, 96, "File");
  c_arrow(s, 48, 50, 192, 50, K.line); c_arrow(s, 48, 76, 192, 76, K.line);
  const rd = c_free(c_chip(s, 0, 0, "read", {...c_tn("blue")})), dl = c_free(c_chip(s, 0, 0, "delete", {...c_tn("red")}));
  const lock = c_badge(s, 140, 76, "lock", "red"); const den = c_t(s, 140, 98, "denied", {fill:K.red, "font-weight":500});
  const ok = c_badge(s, 224, 48, "check", "green");
  c_t(s, 120, 114, "more access, bigger mistakes", {fill:K.grey3});
  resetRing(tl, A); resetRing(tl, F); c_badgeOff(tl, ok);
  tl.set(rd.g, {x:52, y:41, opacity:0}, 0).set(dl.g, {x:52, y:67, opacity:0}, 0).set([lock, den], {opacity:0}, 0);
  litRing(tl, A, "blue", ">.2");
  tl.to(rd.g, {opacity:1, duration:.2}, ">.1").to(rd.g, {x:146, duration:.8, ease:"power1.inOut"}); litRing(tl, F, "green", ">-.1"); c_popin(tl, ok, "<");
  tl.to(dl.g, {opacity:1, duration:.2}, ">.3").to(dl.g, {x:76, duration:.7, ease:"power2.in"}).to([lock, den], {opacity:1, duration:.2}, ">-.2");
  tl.to(dl.r, {attr:{fill:K.red50}, duration:.1, yoyo:true, repeat:3}, ">");
  hold(tl, 1.6);
};

Object.assign(SPEC, {
  56: (s, tl) => X.c_approach(s, tl),
  57: (s, tl) => X.c_agent(s, tl),
  58: (s, tl) => X.c_auto(s, tl),
  59: Sc("orbit", {say:"A sold-out result made it change plan", task:"Phone under 20,000", log:["see: 21,500 sold out", ["change: search again", "amber"], ["pick: 18,900 ✓", "green"]]}),
  60: (s, tl) => X.c_react(s, tl),
  81: Sc("lanes", {mode:"stagger", say:"Specialist agents each do their part of one result", lanes:[{i:"search", l:"Researcher", tone:"blue"}, {i:"monitor", l:"Analyst", tone:"green"}, {i:"edit", l:"Writer", tone:"amber"}], merge:"doc", mergeL:"Brief", foot:"each agent has its own role"}),
  82: (s, tl) => X.c_sub(s, tl),
  83: (s, tl) => X.c_super(s, tl),
  84: (s, tl) => X.c_hand(s, tl),
  85: Sc("lanes", {mode:"parallel", say:"Three agents work at the same time, then results join", lanes:[{i:"hotel", l:"Hotel A", d:1.1}, {i:"hotel", l:"Hotel B", d:1.5}, {i:"hotel", l:"Hotel C", d:1.3}], merge:"scale", mergeL:"Compare", foot:"same time, then combine"}),
  86: (s, tl) => X.c_a2a(s, tl),
  87: (s, tl) => X.c_card(s, tl),
  88: (s, tl) => X.c_skill(s, tl),
  89: (s, tl) => X.c_drawers(s, tl),
  90: (s, tl) => X.c_select(s, tl),
  91: (s, tl) => X.c_compact(s, tl),
  92: P([{i:"chat", l:"Session 1"}, {i:"db", l:"Memory"}, {i:"chat", l:"Session 2"}], [["light", 0], ["pill", "bullets", "blue"], ["go", 1], ["wait", .4], ["go", 2, "green"]], {cap:"A saved preference comes back in a later session"}),
  93: (s, tl) => X.c_harness(s, tl),
  94: (s, tl) => X.c_runs(s, tl),
  95: Sc("bars", {say:"One run, step by step, including a retry", rows:[{l:"1 model", s:0, w:.18}, {l:"2 search", s:.18, w:.2, tone:"red", tag:"timeout"}, {l:"3 retry", s:.38, w:.24, tone:"amber", tag:"ok"}, {l:"4 model", s:.62, w:.2}, {l:"5 reply", s:.82, w:.14, tone:"green"}], foot:"one run, in order", dur:2.4}),
  96: (s, tl) => X.c_evals(s, tl),
  97: (s, tl) => X.c_judge(s, tl),
  98: (s, tl) => X.traj(s, tl),
  99: (s, tl) => X.c_inject(s, tl),
  100: (s, tl) => X.c_priv(s, tl),
});
