/* Card animations for the AI Field Guide.
   Two visual grammars, chosen per term by what explains it best:
   - flow(): a signal path. Icon stations on a line; a packet travels and changes at each stop.
   - scenes: small literal scenes (chat, cut, verify, reorder, gate, meter, orbit, lanes, ...).
   Every animation is a GSAP timeline on a 240x120 SVG. It plays once and holds a key frame that teaches on its own;
   the card and the term page show the same scene. cap(s, text) sets the takeaway shown under the scene when it ends. */
const VIZ = (() => {
"use strict";
const NS = "http://www.w3.org/2000/svg";
const K = {blue:"#1A73E8", blue50:"#E8F0FE", blue100:"#D2E3FC", green:"#188038", green50:"#E6F4EA", green100:"#CEEAD6",
  red:"#D93025", red50:"#FCE8E6", amber:"#B06000", amber50:"#FEF7E0", grey:"#5F6368", grey3:"#70757A", blue700:"#1967D2", line:"#DADCE0",
  hair:"#E8EAED", text:"#202124", white:"#FFFFFF", s2:"#F8F9FA"};
const W = 240, H = 120;
const ALIAS = {article:"article-outline-rounded", cut:"content-cut-rounded", chat:"chat-bubble-outline-rounded", search:"search-rounded",
  doc:"description-outline-rounded", x:"cancel-rounded", check:"check-circle-rounded", tick:"check-rounded", bulb:"lightbulb-outline-rounded", bolt:"bolt-rounded",
  eye:"visibility-outline-rounded", sync:"sync-rounded", globe:"language", shield:"shield-outline-rounded", robot:"smart-toy-outline-rounded",
  warn:"warning-rounded", chip:"memory-outline-rounded", compress:"compress-rounded", sort:"sort-rounded", flag:"flag-rounded",
  person:"person-rounded", pets:"pets", image:"image-outline-rounded", mic:"mic-rounded", code:"code-rounded", calc:"calculate-outline-rounded",
  cloud:"cloud-outline", phone:"smartphone-outline", lock:"lock-outline", download:"download-rounded", db:"database-outline",
  table:"table-outline", mail:"mail-outline-rounded", folder:"folder-outline-rounded", school:"school-outline-rounded", scale:"balance-rounded",
  thumb:"thumb-up-outline-rounded", flight:"flight-rounded", filter:"filter-alt-outline", server:"dns-outline-rounded", hub:"hub-outline",
  terminal:"terminal-rounded", puzzle:"extension-outline", list:"list-alt-outline-rounded", clock:"schedule-outline-rounded",
  pause:"pause-circle-outline-rounded", edit:"edit-note-rounded", star:"star-outline-rounded", hotel:"hotel-outline-rounded",
  hand:"front-hand-outline-rounded", brain:"neurology-outline", monitor:"monitoring-rounded", save:"save-outline-rounded",
  mouse:"mouse-outline", link:"link-rounded", send:"send-rounded", layers:"layers-outline-rounded", audio:"graphic-eq-rounded",
  translate:"translate-rounded", summarize:"summarize-outline-rounded", forum:"forum-outline-rounded", tree:"account-tree-outline-rounded",
  quiz:"quiz-outline-rounded", tune:"tune-rounded", play:"play-arrow-rounded", box:"inventory-2-outline-rounded", key:"key-outline-rounded",
  group:"group-outline-rounded"};

/* ---------- primitives ---------- */
function E(tag, a = {}, p){ const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; }
// Text never renders below ~11px on a phone: every size passes through FS().
const FS = f => Math.max(11, +f * 1.1);
// a.wrap = max width in units: words wrap onto extra lines (line height 1.2em), anchored at y for the first line.
function T(p, x, y, s, a = {}){
  const {wrap, ...rest} = a;
  const o = {x, y, "font-size":10, fill:K.grey, "text-anchor":"middle", ...rest};
  o["font-size"] = FS(o["font-size"]); if (o.fill === K.blue) o.fill = K.blue700;
  const t = E("text", o, p);
  if (!wrap || tw(s, rest["font-size"] ?? 10, /Mono/.test(rest["font-family"] || "")) <= wrap){ t.textContent = s; return t; }
  const lines = [""];
  for (const w of String(s).split(" ")){
    const cand = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w;
    if (lines[lines.length - 1] && tw(cand, rest["font-size"] ?? 10) > wrap) lines.push(w); else lines[lines.length - 1] = cand;
  }
  lines.forEach((l, i) => { const ts = E("tspan", {x, dy:i ? "1.2em" : 0}, t); ts.textContent = l; });
  return t;
}
// The takeaway sentence shown (as page text, not SVG) under the scene once it reaches its held frame.
const cap = (s, text) => { s.dataset.cap = text; };
function I(p, name, x, y, s = 20, color = K.grey){ const g = E("g", {}, p); E("use", {href:"#i-" + (ALIAS[name] || name), x:x - s/2, y:y - s/2, width:s, height:s}, g); g.style.color = color; return g; }
const tw = (s, fs, mono) => s.length * FS(fs) * (mono ? 0.61 : 0.53);
function pill(p, x, y, s, o = {}){
  const fs = o.fs || 10, w = o.w || tw(s, fs, o.mono) + (o.pad ?? 14), h = Math.max(o.h || 0, FS(fs) + 7);
  const g = E("g", {}, p);
  const r = E("rect", {x:0, y:0, width:w, height:h, rx:o.rx ?? h / 2, fill:o.bg || K.white, stroke:o.stroke || "none", "stroke-width":1}, g);
  const t = T(g, w / 2, h / 2 + FS(fs) * 0.36, s, {"font-size":fs, fill:o.fg || K.text, "font-weight":o.bold ? 500 : 400, ...(o.mono ? {"font-family":"Roboto Mono, monospace"} : {})});
  g.setAttribute("transform", `translate(${x},${y})`);
  return {g, r, t, w, h};
}
function typeIn(tl, el, str, dur, pos){ const o = {n:0}; tl.fromTo(o, {n:0}, {n:str.length, duration:dur, ease:"none", onUpdate:() => { el.textContent = str.slice(0, Math.round(o.n)); }}, pos); }
const pop = {scale:1.15, duration:.14, yoyo:true, repeat:1, ease:"power1.out", transformOrigin:"50% 50%"};
function ring(p, x, y, r = 15, name, ic = 18){ const g = E("g", {}, p); const c = E("circle", {cx:x, cy:y, r, fill:K.white, stroke:K.line, "stroke-width":1.5}, g); const i = name ? I(g, name, x, y, ic, K.grey3) : null; return {g, c, i}; }
function litRing(tl, n, tone = "blue", pos){ tl.to(n.c, {attr:{fill:K[tone + "50"], stroke:K[tone]}, duration:.22}, pos); if (n.i) tl.to(n.i, {color:K[tone], duration:.22}, "<"); tl.to(n.g, pop, "<"); }
function resetRing(tl, n){ tl.set(n.c, {attr:{fill:K.white, stroke:K.line}}); if (n.i) tl.set(n.i, {color:K.grey3}); }
function hold(tl, d = 1.5){ tl.addLabel("hold"); tl.to({}, {duration:d}); }

/* ---------- signal path ---------- */
// nodes: [{i, l}] ; ops: list of steps the packet performs.
function flow(s, tl, nodes, ops, opt = {}){
  const n = nodes.length, y = 46, x0 = 30, x1 = 210, gap = (x1 - x0) / (n - 1), xs = nodes.map((_, k) => x0 + k * gap);
  if (opt.cap) cap(s, opt.cap);
  E("line", {x1:xs[0], y1:y, x2:xs[n - 1], y2:y, stroke:K.line, "stroke-width":2, "stroke-dasharray":"2 5", "stroke-linecap":"round"}, s);
  const trail = E("line", {x1:xs[0], y1:y, x2:xs[0], y2:y, stroke:K.blue100, "stroke-width":3, "stroke-linecap":"round"}, s);
  const N = nodes.map((nd, k) => {
    const r = ring(s, xs[k], y, 17, nd.i, nd.s || 20);
    r.lb = T(s, xs[k], 80, nd.l, {"font-size":10, fill:K.grey3, wrap:Math.min(gap - 4, 84)});
    return r;
  });
  const pk = E("g", {}, s);
  let body = E("circle", {cx:0, cy:0, r:5, fill:K.blue}, pk);
  const extras = [];
  tl.set(trail, {attr:{x2:xs[0]}}).set(pk, {x:xs[0], y, opacity:1, scale:1, rotation:0});
  N.forEach(r => { resetRing(tl, r); tl.set(r.lb, {fill:K.grey3}); tl.set(r.g, {opacity:1, x:0}); });
  const lit = (k, tone) => { litRing(tl, N[k], tone); tl.to(N[k].lb, {fill:tone === "blue" ? K.blue700 : K[tone], duration:.2}, "<"); };
  let at = 0;
  for (const op of ops){
    const [kind, a, b] = op;
    if (kind === "light") lit(a, b || "blue");
    else if (kind === "go"){
      const d = op[3] || .6;
      tl.to(pk, {x:xs[a], duration:d, ease:"power1.inOut"}).to(trail, {attr:{x2:Math.max(xs[a], at)}, duration:d, ease:"power1.inOut"}, "<");
      at = Math.max(at, xs[a]); lit(a, b || "blue");
    }
    else if (kind === "pill"){ // packet becomes a labelled pill
      const p = pill(pk, 0, 0, a, {fs:8, pad:12, bg:K[(b || "blue")], fg:K.white, bold:true});
      p.g.setAttribute("transform", `translate(${-p.w / 2},${-p.h / 2 - 26})`);
      tl.set(p.g, {opacity:0}, 0).to(body, {opacity:0, duration:.15}).to(p.g, {opacity:1, duration:.2}, "<");
      extras.push(p.g);
    }
    else if (kind === "unpill"){ tl.to(extras, {opacity:0, duration:.15}).to(body, {opacity:1, duration:.15}, "<"); }
    else if (kind === "color") tl.to(body, {attr:{fill:K[a]}, duration:.2});
    else if (kind === "shrink") tl.to(body, {attr:{r:a}, duration:.4, ease:"back.in(2)"});
    else if (kind === "grow") tl.to(body, {attr:{r:a}, duration:.4, ease:"back.out(2)"});
    else if (kind === "shake") tl.to(N[a].g, {x:"+=2", duration:.05, repeat:5, yoyo:true, ease:"none"});
    else if (kind === "bounce"){ // blocked at node a
      tl.to(pk, {x:xs[a] - 22, duration:.45, ease:"power2.in"});
      lit(a, b || "green");
      tl.to(pk, {x:xs[a] - 40, y:y + 12, opacity:0, rotation:14, duration:.45, ease:"power2.out"}, "<");
      if (extras.length) tl.set(extras, {opacity:0});
      tl.set(pk, {x:xs[a - 1] ?? xs[0], y, opacity:1, rotation:0});
    }
    else if (kind === "back"){ // arc back to node a (loop / revisit)
      const from = op[2];
      tl.to(pk, {keyframes:[{x:(xs[a] + xs[from]) / 2, y:y - 26, duration:.35, ease:"sine.out"}, {x:xs[a], y, duration:.35, ease:"sine.in"}]});
      lit(a, op[3] || "blue");
    }
    else if (kind === "hop"){ // jump over node b (skipped) to node a
      tl.to(pk, {keyframes:[{x:xs[op[2]], y:y - 24, duration:.4, ease:"sine.out"}, {x:xs[a], y, duration:.4, ease:"sine.in"}]})
        .to(trail, {attr:{x2:xs[a]}, duration:.8}, "<"); at = xs[a]; lit(a, op[3] || "blue");
    }
    else if (kind === "dim"){ // node a is not used: grey it out with a strike
      const st = E("line", {x1:xs[a] - 10, y1:y + 10, x2:xs[a] - 10, y2:y + 10, stroke:K.grey3, "stroke-width":2}, s);
      tl.set(st, {attr:{x2:xs[a] - 10, y2:y + 10}}, 0).set(N[a].g, {opacity:1}, 0);
      tl.to(N[a].g, {opacity:.45, duration:.2}).to(st, {attr:{x2:xs[a] + 10, y2:y - 10}, duration:.25}, "<");
    }
    else if (kind === "return"){ // packet goes back to node a along the line (response)
      tl.to(pk, {x:xs[a], duration:op[3] || .6, ease:"power1.inOut"}); lit(a, b || "green");
    }
    else if (kind === "badge"){ // small icon badge pops on node a
      const bx = xs[a] + 14, by = y - 14;
      const g = E("g", {}, s); E("circle", {cx:bx, cy:by, r:7, fill:K.white}, g); I(g, b, bx, by, 12, K[op[3] || "green"]);
      tl.set(g, {opacity:0, scale:.4, svgOrigin:`${bx} ${by}`}, 0).to(g, {opacity:1, scale:1, duration:.3, ease:"back.out(3)"});
    }
    else if (kind === "split"){ // packet becomes a small stack of items that travel staggered to node a
      const bits = [0, 1, 2].map(i => E("rect", {x:-3.5, y:-3.5, width:7, height:7, rx:2, fill:K[b || "blue"]}, s));
      bits.forEach((bt, i) => tl.set(bt, {x:xs[op[3] ?? 0], y:y + (i - 1) * 7, opacity:0}, 0));
      tl.to(body, {opacity:0, duration:.12});
      bits.forEach((bt, i) => tl.set(bt, {x:() => gsap.getProperty(pk, "x"), opacity:1}, "<"));
      tl.to(bits, {x:xs[a] - 10, y, duration:.7, stagger:.12}).to(trail, {attr:{x2:xs[a]}, duration:.9}, "<");
      tl.to(bits, {opacity:0, duration:.1}).set(pk, {x:xs[a]}).set(body, {opacity:1});
      at = xs[a]; lit(a, op[4] || "blue");
    }
    else if (kind === "wait") tl.to({}, {duration:a});
    else if (kind === "hide") tl.to(pk, {opacity:0, duration:.2});
  }
  if (extras.length) tl.set(extras, {opacity:0}, 0);
  tl.set(body, {opacity:1, attr:{r:5, fill:K.blue}}, 0);
  tl.to(body, {opacity:0, duration:.2});   // packet arrives and dissolves, so the last icon reads clearly
  hold(tl, opt.hold ?? 1.3);
  tl.to(pk, {opacity:0, duration:.2});
}

/* ---------- scene templates ---------- */
const S = {};

/* ---------- one-off scenes ---------- */
const X = {};
/* ---------- which term gets what ---------- */
const P = (nodes, ops, opt) => Object.assign((s, tl) => flow(s, tl, nodes, ops, opt), {isFlow:true});
const Sc = (k, o) => (s, tl) => S[k](s, tl, o);
const SPEC = {};
/*__SCENES__*/
/*__TEXT__*/

gsap.config({nullTargetWarn:false});
let mounted = false;
function mountIcons(){
  if (mounted) return; mounted = true;
  const s = E("svg", {width:0, height:0, "aria-hidden":"true", style:"position:absolute;width:0;height:0;overflow:hidden"});
  const d = E("defs", {}, s);
  for (const [k, body] of Object.entries(ICONS)){ const sym = E("symbol", {id:"i-" + k, viewBox:"0 0 24 24"}, d); sym.innerHTML = body; }
  document.body.prepend(s);
}
function make(id, f = SPEC[id]){
  if (!f || !window.gsap) return null;
  mountIcons();
  const s = E("svg", {viewBox:`0 0 ${W} ${H}`, class:"vz-svg", role:"img"});
  // Plays once and rests on its key frame (no endless loop); restart() replays it.
  const tl = gsap.timeline({paused:true, defaults:{ease:"power2.inOut"}});
  f(s, tl);
  if (tl.labels.hold != null) tl.addPause(tl.labels.hold + .05, () => { s._done = true; s._onDone && s._onDone(); });
  s._tl = tl;
  return s;
}
// The term page replays the card's own scene, so card and page always teach the same picture.
return {make, has:id => !!SPEC[id], explain:id => EXPLAIN[id] || "", ids:() => Object.keys(SPEC).map(Number)};
})();
