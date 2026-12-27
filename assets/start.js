(function () {
  "use strict";
  var c = document.getElementById("pole"), calm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  var T = 16, B = 5, D = Math.pow(B + 1, 4), GAMMA = .99, LAMBDA = .9, FALL = .35, LOW = [-2.4, -2.5, -FALL, -2.5], GOAL = 500;
  var w, z, s, f, a, n, runs, past, more, done, rate, speed, run = false, tm = 0, acc = 0, hold = 0;
  function tiles(s) { var r = [], t, d, i; for (t = 0; t < T; t++) { for (i = 0, d = 0; d < 4; d++) i = i * (B + 1) + Math.max(0, Math.min(B, Math.floor((s[d] - LOW[d]) / (-2 * LOW[d]) * B + t * (2 * d + 1) % T / T))); r.push(t * D + i); } return r; }
  function value(f, a) { return f.reduce(function (v, i) { return v + w[a][i]; }, 0); }
  function pick(f) { var l = value(f, 0), r = value(f, 1); return l === r ? (Math.random() < .5 ? 0 : 1) : r > l ? 1 : 0; }
  function learn(target) { var e = (target - value(f, a)) * rate / T; f.forEach(function (i) { z[a].set(i, 1); z[1 - a].delete(i); }); z.forEach(function (m, b) { m.forEach(function (v, i) { w[b][i] += e * v; v *= GAMMA * LAMBDA; if (v < .01) m.delete(i); else m.set(i, v); }); }); }
  function move(s, a) { var C = Math.cos(s[2]), S = Math.sin(s[2]), t = ((a ? 10 : -10) + .05 * s[3] * s[3] * S) / 1.1, h = (9.8 * S - C * t) / (.5 * (4 / 3 - .1 * C * C / 1.1)); return [s[0] + .02 * s[1], s[1] + .02 * (t - .05 * h * C / 1.1), s[2] + .02 * s[3], s[3] + .02 * h]; }
  function begin() { s = [0, 0, (Math.random() - .5) * .1, 0]; f = tiles(s); a = pick(f); n = 0; z = [new Map(), new Map()]; }
  function reset() { w = [new Float64Array(T * D), new Float64Array(T * D)]; runs = 0; past = []; more = null; done = false; rate = .5; speed = 1.2; hold = 0; begin(); }
  function out() { return Math.abs(s[2]) > FALL || Math.abs(s[0]) > 2.4; }
  function go() { var g = tiles(s), b = pick(g); learn(GAMMA * value(g, b)); f = g; a = b; }
  function safe(k) { var S = s, A = a, i; for (i = 0; i < k && !out(); i++) { s = move(s, a); a = pick(tiles(s)); } i = !out(); s = S; a = A; return i; }
  function copy() { return { left: 10, test: 0, no: 0, me: [w.map(function (l) { return l.slice(); }), [new Map(), new Map()], s.slice(), tiles(s), a, 0] }; }
  function step() {
    s = move(s, a); n++;
    if (out()) { if (!done) { learn(-1); runs++; past.push(n); } else if (!more) more = copy(); hold = .25; return true; }
    if (done) { past[past.length - 1] = Math.max(past[past.length - 1], n); a = pick(tiles(s)); return false; }
    if (n >= GOAL && safe(200)) { past.push(n); done = true; run = !calm; more = copy(); return false; }
    go(); return false;
  }
  function practise() {
    var i, o, me = [w, z, s, f, a, n], m = more, here = function () { if (hold > 0) return; s = me[2].slice(); f = tiles(s); a = pick(f); }; [w, z, s, f, a, n] = m.me;
    for (i = 0; i < 2000 && m.test < 3; i++) {
      s = move(s, a); n++; o = out();
      if (m.test) { if (o) { m.test = 0; m.left = 10; begin(); } else if (n >= 9000) { m.test++; begin(); } else a = pick(tiles(s)); }
      else { if (o) learn(-1); else go(); if (o || n >= 1500) { begin(); if (m.left % 2) here(); if (!--m.left) { m.test = 1; rate = rate < .05 ? .5 : rate * .9; } } }
    }
    m.me = [w, z, s, f, a, n]; [w, z, s, f, a, n] = me;
    if (m.test > 2) { var old = w; w = m.me[0]; if (hold > 0 || safe(1000) || m.no++ > 20) more = null; else { w = old; m.test = 0; m.left = 10; } }
  }
  function plot(x, L, W, H) {
    var R = W - 46, U = 22, V = H - 26, best = 0, m = Math.max(20, past.length), p = [[L, V]], i, q;
    past.forEach(function (n, k) { best = Math.max(best, n); p.push([L + (R - L) * (k + 1) / m, V - (V - U) * Math.min(best, GOAL) / GOAL]); });
    x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#D5DAE3"; x.lineWidth = 1; x.beginPath(); x.moveTo(L, V + .5); x.lineTo(R, V + .5); x.stroke();
    x.strokeStyle = "#0F766E"; x.lineWidth = 2; x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (i = 1; i < p.length; i++) { q = (p[i - 1][0] + p[i][0]) / 2; x.bezierCurveTo(q, p[i - 1][1], q, p[i][1], p[i][0], p[i][1]); } x.stroke();
    q = p[p.length - 1]; x.font = "13px Calibri, Carlito, Arial, sans-serif"; x.textAlign = "left"; if (past.length) { x.fillStyle = "#0F766E"; x.beginPath(); x.arc(q[0], q[1], 3.5, 0, 7); x.fill();
    x.fillText(best >= 6000 ? Math.floor(best / 3000) + " min" : done ? Math.floor(best / 50) + " s" : (best / 50).toFixed(1) + " s", q[0] + 8, Math.min(q[1] + 4, V - 4)); } x.fillStyle = "#56627A"; x.fillText("Best time in balance", L, V + 18);
  }
  function draw() {
    var p = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight, x = c.getContext("2d"), G = Math.round(W * .57), X = G / 2 + s[0] * (G - 60) / 4.8, Y = H - 26;
    if (c.width !== Math.round(W * p) || c.height !== Math.round(H * p)) { c.width = Math.round(W * p); c.height = Math.round(H * p); } x.setTransform(p, 0, 0, p, 0, 0); x.clearRect(0, 0, W, H); plot(x, G + 4, W, H);
    var dot = function (X, Y, r, col) { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
    x.strokeStyle = hold > 0 ? "#DC2626" : "#0F766E"; x.lineWidth = 8; x.lineCap = "round"; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.sin(s[2]) * 88, Y - Math.cos(s[2]) * 88); x.stroke();
    x.fillStyle = "#14213D"; x.fillRect(X - 25, Y - 2, 50, 17); dot(X - 14, H - 6, 6, "#14213D"); dot(X + 14, H - 6, 6, "#14213D"); dot(X, Y, 3, "#fff");
  }
  function loop(t) {
    if (!run) return; var dt = Math.min(t - tm, 60) / 1000; tm = t; if (more) practise();
    if (hold > 0) { hold -= dt; if (hold <= 0) begin(); } else { speed = done ? Math.max(1, speed - 10 * dt) : Math.min(6, 1.2 + runs * .25); acc += dt * 50 * speed; while (acc >= 1 && run) { acc--; if (step()) { acc = 0; break; } } }
    draw(); if (run) requestAnimationFrame(loop);
  }
  function start() { var on = run; reset(); run = true; tm = performance.now(); acc = 0; draw(); if (!on) requestAnimationFrame(loop); }
  c.onclick = start; c.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); } };
  window.addEventListener("resize", draw); reset(); draw(); if (!calm) start();
})();
