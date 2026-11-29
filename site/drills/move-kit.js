/* BPNY movement engine: everything the camera (movement) drills share.
   A drill page loads kit.js, then this file, then calls BPNYMove.create(spec). The engine builds the page,
   runs the camera and floor setup (or the simulated athlete in Demo), detects starts and arrivals, runs the
   trials, adapts the level, shows feedback and reports the result through kit.js.

   A drill only describes its trials, in spec.makeTrial(level, api), which returns:
     steps     : what the athlete must do, in order: { type: "go", spot: "red" } or { type: "stay", ms: 1500 }
     presentMs : ms the cue plays before answers count (0 = answer at once). Moving earlier counts as an error.
     draw(ctx, rect, ms, T) : draws the cue; ms = time since the cue began (0 at the first frame)
     scored    : false for warm-up trials (recorded, not counted)
     info      : extra fields saved with the trial (cue type, symbols...)
   Floor coordinates are metres: x from the near-left marker (as the camera sees it) to the near-right one,
   y away from the camera. The athlete faces the camera, so their LEFT is the camera's right. */
(function(){
  "use strict";

  /* ---------- the colour code (the same as the 3D hockey drills: red = 1 = A = circle ...) ---------- */
  var COLOURS = [
    { key: "red",    name: "RED",    num: 1, letter: "A", shape: "circle",   css: "#e5484d" },
    { key: "blue",   name: "BLUE",   num: 2, letter: "B", shape: "square",   css: "#3b82f6" },
    { key: "green",  name: "GREEN",  num: 3, letter: "C", shape: "triangle", css: "#22c55e" },
    { key: "yellow", name: "YELLOW", num: 4, letter: "D", shape: "diamond",  css: "#facc15" }
  ];
  var BY_KEY = {}; COLOURS.forEach(function(c){ BY_KEY[c.key] = c; });
  var OPPOSITE4 = { red: "yellow", yellow: "red", blue: "green", green: "blue" };   // diagonally across the square

  var MP_VER = "1.1.0";
  var MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
  var FLOOR_KEY = "bpny-move-floor-v1";
  var SETTLE_MS = 400, FEEDBACK_MS = 1000, READY_MS = 600;

  var dist = function(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  var meanPt = function(a){ return [a.reduce(function(s, p){ return s + p[0]; }, 0) / a.length, a.reduce(function(s, p){ return s + p[1]; }, 0) / a.length]; };
  function median(a){ if(!a.length) return null; a = a.slice().sort(function(x, y){ return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
  function gauss(){ var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- floor geometry ---------- */
  function solve(A, b){ var n = b.length, M = A.map(function(r, i){ return r.concat([b[i]]); });
    for(var c = 0; c < n; c++){ var p = c; for(var r = c + 1; r < n; r++) if(Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if(Math.abs(M[p][c]) < 1e-12) return null; var t = M[c]; M[c] = M[p]; M[p] = t;
      for(r = 0; r < n; r++){ if(r === c) continue; var f = M[r][c] / M[c][c]; for(var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
    return M.map(function(r, i){ return r[n] / r[i]; }); }
  function homography(src, dst){ var A = [], b = [];
    for(var i = 0; i < 4; i++){ var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    var h = solve(A, b); return h ? h.concat([1]) : null; }
  function applyH(H, p){ var w = H[6] * p[0] + H[7] * p[1] + H[8]; return [(H[0] * p[0] + H[1] * p[1] + H[2]) / w, (H[3] * p[0] + H[4] * p[1] + H[5]) / w]; }
  function convex(p){ var s = 0; for(var i = 0; i < 4; i++){ var a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    var g = Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); if(!g) return false; if(!s) s = g; else if(g !== s) return false; } return true; }
  var centreRadius = function(radius){ return Math.max(0.35, radius * 0.8); };
  /* Spot centres sit `inset` from two edges of the square (as close to the corners as the spot fits, so they are
     as far as possible from the centre). The 2-spot version uses the two FRONT spots. `gap` is the smallest
     clear floor between any two zones (centre or spot): below 0 they overlap and the layout cannot be used. */
  function layout(side, spots, radius){
    var d = radius + 0.05, c = [side / 2, side / 2], all = [
      { c: COLOURS[0], p: [side - d, d] }, { c: COLOURS[1], p: [d, d] }, { c: COLOURS[2], p: [side - d, side - d] }, { c: COLOURS[3], p: [d, side - d] }];
    var out = spots === 2 ? all.slice(0, 2) : all, cr = centreRadius(radius), gap = Infinity;
    out.forEach(function(a, i){ gap = Math.min(gap, dist(a.p, c) - radius - cr);
      for(var j = i + 1; j < out.length; j++) gap = Math.min(gap, dist(a.p, out[j].p) - 2 * radius); });
    return { side: side, centre: c, spots: out, radius: radius, inset: d, centreRadius: cr, gap: gap };
  }

  /* ---------- drawing helpers (also used by the drills' cue drawings) ---------- */
  function rr(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function text(ctx, s, x, y, size, color, weight){ ctx.font = (weight || 700) + " " + Math.round(size) + "px system-ui,-apple-system,Segoe UI,sans-serif"; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
  function fitSize(ctx, s, maxWidth, maxSize, weight){ ctx.font = (weight || 700) + " 100px system-ui,-apple-system,Segoe UI,sans-serif"; var wd = ctx.measureText(s).width || 1; return Math.min(maxSize, 100 * maxWidth / wd); }
  /* one symbol of the code, centred at (cx, cy), about `size` px tall. kind: colour | number | letter | shape | word */
  function symbol(ctx, c, kind, cx, cy, size, ink){
    var col = ink || "#ffffff";
    if(kind === "colour"){ rr(ctx, cx - size * .6, cy - size * .5, size * 1.2, size, size * .12); ctx.fillStyle = c.css; ctx.fill(); return; }
    if(kind === "number"){ text(ctx, String(c.num), cx, cy, size, col, 800); return; }
    if(kind === "letter"){ text(ctx, c.letter, cx, cy, size, col, 800); return; }
    if(kind === "word"){ text(ctx, c.name, cx, cy, fitSize(ctx, c.name, size * 2.6, size * .6, 900), col, 900); return; }
    var r = size * .42; ctx.fillStyle = col; ctx.beginPath();
    if(c.shape === "circle") ctx.arc(cx, cy, r, 0, 7);
    else if(c.shape === "square") ctx.rect(cx - r * .9, cy - r * .9, r * 1.8, r * 1.8);
    else if(c.shape === "triangle"){ ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 1.05, cy + r * .8); ctx.lineTo(cx - r * 1.05, cy + r * .8); ctx.closePath(); }
    else { ctx.moveTo(cx, cy - r * 1.1); ctx.lineTo(cx + r * .9, cy); ctx.lineTo(cx, cy + r * 1.1); ctx.lineTo(cx - r * .9, cy); ctx.closePath(); }
    ctx.fill();
  }
  function cross(ctx, rect){ var m = Math.min(rect.w, rect.h) * .3, cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(10, rect.h * .04); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx - m, cy - m); ctx.lineTo(cx + m, cy + m); ctx.moveTo(cx + m, cy - m); ctx.lineTo(cx - m, cy + m); ctx.stroke(); }

  /* ---------- page ---------- */
  var CSS = ":root{--bg:#0f1218;--panel:#171c25;--line:#2a3240;--text:#e8ecf3;--muted:#9aa5b8;--accent:#2f86ff;--good:#46c37b;--bad:#e8604c;--warn:#f0b429}" +
    "*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}" +
    ".wrap{max-width:1280px;margin:0 auto;padding:12px 16px 20px}h1{font-size:18px;margin:6px 0 2px}.sub{color:var(--muted);font-size:13px;margin:0 0 10px}" +
    ".hud{display:flex;flex-wrap:wrap;gap:8px 18px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 14px;font-size:13.5px;margin-bottom:8px}.hud b{font-weight:600}" +
    ".stage{position:relative;background:#0b0e13;border:1px solid var(--line);border-radius:12px;overflow:hidden}#c{display:block;width:100%;aspect-ratio:16/9}" +
    ".overlay{position:absolute;inset:0;background:rgba(8,10,14,.96);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px}.overlay[hidden]{display:none}" +
    ".card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px 22px;max-width:780px;width:100%}.card.wide{max-width:1100px}" +
    ".card h2{margin:0 0 8px;font-size:20px}.card p,.card li{font-size:14px;line-height:1.5;color:#cfd7e6}" +
    ".grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px 16px;margin:10px 0 14px}label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:3px}" +
    "select{width:100%;background:#0f1218;color:var(--text);border:1px solid var(--line);border-radius:8px;padding:8px;font-size:14px}" +
    ".btn{background:var(--accent);color:#fff;border:0;border-radius:10px;padding:11px 20px;font-size:15px;font-weight:600;cursor:pointer}.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--text);font-weight:500}.btn:disabled{opacity:.45;cursor:not-allowed}" +
    ".row{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;align-items:center}.camgrid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(220px,1fr);gap:14px;align-items:start}" +
    "#cv{display:block;width:100%;height:auto;background:#000;border-radius:10px;cursor:crosshair}.kv{display:flex;justify-content:space-between;gap:12px;font-size:13.5px;padding:4px 0;border-bottom:1px dashed #232b38}.kv:last-child{border-bottom:0}" +
    ".ok{color:var(--good);font-weight:600}.no{color:var(--bad);font-weight:600}.wa{color:var(--warn);font-weight:600}.na{color:var(--muted)}.status{font-size:13.5px;margin-top:8px;line-height:1.45;color:#cfd7e6}" +
    "table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid #232b38}th{color:var(--muted);font-weight:600}" +
    ".chips{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.chip{display:inline-flex;align-items:center;gap:6px;background:#11151d;border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:13px}.chip i{width:14px;height:14px;border-radius:50%;display:inline-block}" +
    ".foot{color:var(--muted);font-size:12px;margin:8px 2px 0}@media (max-width:760px){.grid{grid-template-columns:1fr 1fr}.camgrid{grid-template-columns:1fr}}";

  function selectHtml(id, label, opts, def){
    return "<div><label for='" + id + "'>" + esc(label) + "</label><select id='" + id + "'>" + opts.map(function(o){
      return "<option value='" + esc(o[0]) + "'" + (String(o[0]) === String(def) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></div>";
  }
  function buildPage(spec){
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var levelOpts = spec.levelNames.map(function(n, i){ return [String(i + 1), (i + 1) + " · " + n]; });
    var sel = [
      selectHtml("optLevel", "Starting level", levelOpts, spec.defaultLevel || 1),
      selectHtml("optTrials", spec.trialsLabel || "Trials", (spec.trialChoices || [12, 16, 20, 24]).map(function(n){ return [String(n), String(n)]; }), spec.defaultTrials || 16)
    ];
    if((spec.spotChoices || [4, 2]).length > 1) sel.push(selectHtml("optSpots", "Spots", [["4", "4 spots"], ["2", "2 spots (front left / front right)"]], "4"));
    (spec.extraSettings || []).forEach(function(o){ sel.push(selectHtml(o[0], o[1], o[3], o[2])); });   // [id, label, default, [[value, text], ...]]
    sel.push(selectHtml("optRadius", "Spot size (radius)", [["0.4", "0.4 m"], ["0.5", "0.5 m"], ["0.6", "0.6 m"]], "0.5"));
    sel.push(selectHtml("optSens", "Start sensitivity (% of body length)", [["4", "4% (most sensitive)"], ["6", "6%"], ["8", "8%"], ["10", "10%"], ["12", "12% (least sensitive)"]], "6"));
    sel.push(selectHtml("optInput", "Input", [["camera", "Camera"], ["demo", "Demo: simulated athlete (no camera)"]], spec.defaultInput || "camera"));
    var chips = COLOURS.map(function(c, i){ var where = ["front left", "front right", "back left", "back right"][i];
      return "<span class='chip'><i style='background:" + c.css + "'></i>" + c.num + " · " + c.letter + " · " + c.shape + " · " + c.name.charAt(0) + c.name.slice(1).toLowerCase() + " · " + where + "</span>"; }).join("");
    document.body.innerHTML =
      "<div class='wrap'><h1>" + esc(spec.title) + " <small style='color:var(--muted);font-weight:400'>camera drill, trial version</small></h1><p class='sub'>" + spec.subtitle + "</p>" +
      "<div class='hud'><span>Trial <b id='hTrial'>–</b></span><span>Level <b id='hLevel'>–</b></span><span>Last start <b id='hStart'>–</b></span><span>Last arrival <b id='hArrive'>–</b></span><span>Tracking <b id='hTrack'>–</b></span></div>" +
      "<div class='stage' id='stage'><canvas id='c' width='1280' height='720'></canvas>" +
      "<div class='overlay' id='startOverlay'><div class='card'><h2>" + esc(spec.title) + "</h2>" + spec.intro +
        "<div class='chips'>" + chips + "</div><p class='foot' style='margin-top:0'>The code is the same as the 3D hockey drills. \"Front\" is the side nearer the wall and camera; left and right are the athlete's, facing the wall. In the 2-spot version only the two front spots are used (red front left, blue front right).</p>" +
        "<div class='grid'>" + sel.join("") + "</div><p class='foot'>" + (spec.levelNote || "Level goes up after 3 or 4 correct out of 4 trials, down after 0 or 1.") + " Raise the start sensitivity if the camera reports starts while the athlete is standing still.</p>" +
        "<div class='row'><button class='btn' id='startBtn'>Start</button></div></div></div>" +
      "<div class='overlay' id='camOverlay' hidden><div class='card wide'><h2>Camera and floor</h2><div class='camgrid'><div><canvas id='cv' width='1280' height='720'></canvas></div><div>" +
        "<div class='kv'><span>Camera</span><b id='lCam'>–</b></div><div class='kv'><span>Frame rate</span><b id='lFps'>–</b></div><div class='kv'><span>Athlete found (3 s)</span><b id='lDet'>–</b></div>" +
        "<div class='kv'><span>Feet visible (3 s)</span><b id='lFeet'>–</b></div><div class='kv'><span>Floor position</span><b id='lPos'>–</b></div>" +
        "<div style='margin-top:12px'>" + selectHtml("calSide", "Floor square side", [["2", "2 m"], ["2.5", "2.5 m"], ["3", "3 m"], ["3.5", "3.5 m"], ["4", "4 m"]], "3") + "</div>" +
        "<div class='status' id='camStatus'>Starting the camera…</div><div class='row'><button class='btn ghost' id='redoBtn'>Redo floor clicks</button><button class='btn' id='goBtn' disabled>Continue</button></div></div></div>" +
        "<p class='foot'>Click the square's four corner markers <b>at their base</b>, in this order as you see them on the camera image: <b>1</b> near left, <b>2</b> near right, <b>3</b> far right, <b>4</b> far left (\"near\" = closest to the camera). The floor is remembered on this device and shared by all movement drills; redo it if the camera or markers move.</p></div></div>" +
      "<div class='overlay' id='endOverlay' hidden><div class='card'><h2>Done</h2><div id='endBody'></div><div class='row'><button class='btn' id='againBtn'>Back to start</button></div></div></div>" +
      "</div><p class='foot'>Trial version: checked with a simulated athlete only. Times are measured from when the cue is drawn; a projector or TV shows it a little later, so compare an athlete only with themselves on the same setup.</p></div>";
  }

  /* ================================================================================================ */
  function create(spec){
    buildPage(spec);
    var $ = function(id){ return document.getElementById(id); };
    var G = null, sim = null;
    var cam = { stream: null, video: null, landmarker: null, H: null, Hinv: null, clicks: [], hist: [], frameT: [], last: null, looping: false, lastTs: 0, w: 0, h: 0 };
    var api = { COLOURS: COLOURS, byKey: function(k){ return BY_KEY[k]; }, opposite: function(k){ return G.spots === 2 ? (k === "red" ? "blue" : "red") : OPPOSITE4[k]; },
      pool: function(){ return COLOURS.slice(0, G.spots); }, pick: pick, symbol: symbol, text: text, fitSize: fitSize, rr: rr, cross: cross, state: {} };

    function report(p){ BPNYKit.report(spec.id, p, function(){ return G ? G.results : null; }); }

    function newGame(){
      var level = +$("optLevel").value;
      api.state = {};                                         // per-session memory for the drill (e.g. N-back history)
      G = { level: level, maxLevel: spec.levelNames.length, trials: +$("optTrials").value, spots: $("optSpots") ? +$("optSpots").value : (spec.spotChoices || [4])[0],
        radius: +$("optRadius").value, sens: +$("optSens").value, input: $("optInput").value, results: [], i: 0, block: [], falseStarts: 0,
        endLevel: level, phase: "wait", phaseT: 0, trial: null, hips: [], lastSample: null, trail: [], msg: "", done: false, fps: null };
    }
    function setPhase(p, now){ G.phase = p; G.phaseT = now; }

    /* ---------- trials ---------- */
    function startTrial(now){
      var T = spec.makeTrial(G.level, api);
      T.n = G.i + 1; T.level = G.level; T.presentMs = T.presentMs || 0; T.scored = T.scored !== false; T.info = T.info || {};
      T.cueT = null; T.respondT = null; T.onset = null; T.k = 0; T.stepT = null; T.lastSpot = null; T.res = [];
      T.base = baseline(now);
      G.trial = T; setPhase("cue", now);
    }
    function stepDone(T, ok, now, how, extra){
      T.res.push(Object.assign({ ok: ok, how: how }, extra || {}));
      if(!ok && spec.stopOnError !== false) return finishTrial(now, how);
      T.k++; T.stepT = now;
      if(T.k >= T.steps.length) finishTrial(now, how);
    }
    function finishTrial(now, how){
      var T = G.trial, okSteps = 0;
      for(var i = 0; i < T.res.length && T.res[i].ok; i++) okSteps++;
      var correct = okSteps === T.steps.length && T.res.length === T.steps.length;
      var arr = T.res.filter(function(r){ return r.arriveMs !== undefined; });
      var errs = T.res.filter(function(r){ return r.errCm !== undefined && r.errCm !== null; }).map(function(r){ return r.errCm; });
      var r = Object.assign({ trial: T.n, level: T.level, scored: T.scored,
        expected: T.steps.map(function(s){ return s.type === "go" ? s.spot : "stay"; }).join(";"),
        chosen: T.res.map(function(x){ return x.spot || (x.how === "stayed" ? "stay" : x.how); }).join(";"),
        correct: correct, stepsCorrect: okSteps, steps: T.steps.length, outcome: correct ? "right" : how,
        startMs: T.onset !== null && T.respondT !== null ? Math.round(T.onset - T.respondT) : null,
        arriveMs: arr.length ? arr[0].arriveMs : null, lastArriveMs: arr.length ? arr[arr.length - 1].arriveMs : null,
        spotErrCm: errs.length ? Math.round(errs.reduce(function(s, x){ return s + x; }, 0) / errs.length) : null,
        falseStartsBefore: G.falseStarts }, T.info);
      G.results.push(r); G.falseStarts = 0;
      G.fb = { ok: correct, r: r, T: T }; setPhase("feedback", now);
      $("hStart").textContent = r.startMs !== null ? r.startMs + " ms" : "–";
      $("hArrive").textContent = r.arriveMs !== null ? (r.arriveMs / 1000).toFixed(2) + " s" : "–";
      if(T.scored){
        G.block.push(correct);
        if(G.block.length >= (spec.blockSize || 4)){
          var ok = G.block.filter(Boolean).length, n = G.block.length;
          if(ok >= Math.ceil(n * .75)) G.level = Math.min(G.maxLevel, G.level + 1); else if(ok <= Math.floor(n * .25)) G.level = Math.max(1, G.level - 1);
          G.block = [];
        }
      }
      G.endLevel = G.level; G.i++;
      setTimeout(function(){
        if(!G || G.done) return;
        G.trial = null;
        if(G.i >= G.trials) endGame(); else { setPhase("wait", performance.now()); hud(); }
      }, FEEDBACK_MS);
    }

    /* ---------- every tracking sample (camera frame or simulated) ----------
       s = { t: capture time (ms, performance.now clock), floor: [x,y] metres or null, hip: [px,py] or null, scale: body length px } */
    function onSample(s){
      if(!G || G.done) return;
      G.lastSample = s;
      if(s.hip){ G.hips.push({ t: s.t, p: s.hip, sc: s.scale }); while(G.hips.length && s.t - G.hips[0].t > 1500) G.hips.shift(); }
      if(s.floor){ G.trail.push(s.floor); if(G.trail.length > 40) G.trail.shift(); }
      var lay = G.lay, now = s.t, T = G.trial;

      if(G.phase === "wait"){
        var inCentre = s.floor && dist(s.floor, lay.centre) <= lay.centreRadius;
        if(!inCentre || !stillFor(READY_MS, now)){ G.msg = s.floor ? "Stand still on the centre spot" : "Step into view: the camera can't see your feet"; return; }
        G.msg = "Get ready…"; setPhase("fore", now); G.foreUntil = now + 700 + Math.random() * 1100; G.foreBase = baseline(now);
        return;
      }
      if(G.phase === "fore"){
        if(moved(now, G.foreBase)){ G.falseStarts++; G.msg = "Too early: wait for the cue"; setPhase("wait", now); return; }
        if(now >= G.foreUntil) startTrial(now);
        return;
      }
      if(G.phase !== "cue" || !T || T.cueT === null || now < T.cueT) return;   // ignore samples captured before the cue reached the screen

      if(T.respondT === null && T.presentMs === 0){ T.respondT = T.cueT; T.stepT = T.cueT; }
      if(T.respondT === null){                                // the cue is still playing: the athlete must wait
        if(moved(now, T.base)){ T.respondT = T.cueT; T.onset = now; T.res.push({ ok: false, how: "early" }); return finishTrial(now, "early"); }
        if(now - T.cueT >= T.presentMs){ T.respondT = T.cueT + T.presentMs; T.stepT = T.respondT; T.base = T.presentMs ? baseline(now) : T.base; }
        else return;
      }
      if(T.onset === null && moved(now, T.base)) T.onset = now;
      var step = T.steps[T.k]; if(!step) return;
      if(T.inSpot){                                           // collecting the settled position on a spot
        if(s.floor && dist(s.floor, T.inSpot.p) <= lay.radius * 1.2) T.inSpot.pts.push(s.floor);
        if(now - T.inSpot.t0 >= SETTLE_MS || (s.floor && dist(s.floor, T.inSpot.p) > lay.radius * 1.2)){
          var sp = T.inSpot; T.inSpot = null;
          var err = sp.pts.length ? Math.round(dist(meanPt(sp.pts), sp.p) * 100) : null;
          return stepDone(T, sp.key === step.spot, now, sp.key === step.spot ? "right" : "wrong", { spot: sp.key, arriveMs: Math.round(sp.t0 - T.respondT), errCm: err });
        }
        return;
      }
      if(step.type === "stay"){
        if(T.onset !== null) return stepDone(T, false, now, "moved");
        if(now - T.stepT >= step.ms) return stepDone(T, true, now, "stayed");
        return;
      }
      if(s.floor){
        for(var k = 0; k < lay.spots.length; k++){
          var spt = lay.spots[k];
          if(spt.c.key !== T.lastSpot && dist(s.floor, spt.p) <= lay.radius){ T.lastSpot = spt.c.key; T.inSpot = { key: spt.c.key, p: spt.p, t0: now, pts: [s.floor] }; return; }
        }
        // leaving a spot frees it to be entered again (for sequences that revisit a colour later)
        if(T.lastSpot && dist(s.floor, lay.spots.filter(function(x){ return x.c.key === T.lastSpot; })[0].p) > lay.radius * 1.3) T.lastSpot = null;
      }
      if(now - T.stepT >= (step.limit || spec.stepLimitMs || 3500)) return stepDone(T, false, now, "timeout");
    }
    function baseline(now){ var a = G.hips.filter(function(h){ return now - h.t <= 400; }); if(!a.length) return null;
      return { p: meanPt(a.map(function(h){ return h.p; })), sc: a.reduce(function(s, h){ return s + h.sc; }, 0) / a.length }; }
    function moved(now, base){ if(!base) return false; var h = G.hips[G.hips.length - 1]; if(!h || now - h.t > 200) return false; return dist(h.p, base.p) / base.sc * 100 > G.sens; }
    function stillFor(ms, now){ var a = G.hips.filter(function(h){ return now - h.t <= ms; }); if(a.length < 4 || now - a[0].t < ms * 0.8) return false;
      var m = meanPt(a.map(function(h){ return h.p; })), sc = a[0].sc; return a.every(function(h){ return dist(h.p, m) / sc * 100 < G.sens * 0.6; }); }

    /* ---------- drawing (what the athlete sees on the wall) ---------- */
    var cv = $("c"), ctx = cv.getContext("2d"), W = 1280, H = 720;
    function resize(){ var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); if(!r.width) return;
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    window.addEventListener("resize", resize); if(window.ResizeObserver) new ResizeObserver(resize).observe(cv);
    function drawMap(x, y, size){
      var lay = G.lay, S = lay.side, k = size / S, T = G.trial;
      var P = function(p){ return [x + (S - p[0]) * k, y + p[1] * k]; };
      text(ctx, "WALL / CAMERA", x + size / 2, y - 14, 12, "#7c8799", 600);
      ctx.strokeStyle = "#3a4456"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(x, y, size, size); ctx.setLineDash([]);
      var c = P(lay.centre); ctx.beginPath(); ctx.arc(c[0], c[1], lay.centreRadius * k, 0, 7); ctx.strokeStyle = "#8f98a8"; ctx.lineWidth = 2; ctx.stroke();
      var visited = T && T.res ? T.res.map(function(r){ return r.spot; }) : [];
      lay.spots.forEach(function(sp){ var q = P(sp.p), n = visited.indexOf(sp.c.key);
        ctx.beginPath(); ctx.arc(q[0], q[1], lay.radius * k, 0, 7); ctx.fillStyle = sp.c.css + (n >= 0 ? "aa" : "55"); ctx.fill(); ctx.strokeStyle = sp.c.css; ctx.lineWidth = 3; ctx.stroke();  var lb = spec.spotLabel ? spec.spotLabel(sp.c.key, G, T) : null; if(lb){ String(lb).split("\n").forEach(function(line, li, arr){ text(ctx, line, q[0], q[1] + (li - (arr.length - 1) / 2) * 15, fitSize(ctx, line, lay.radius * k * 1.7, 13, 700), "#ffffff", 700); }); } });
      if(G.trail.length > 1){ ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.beginPath(); G.trail.forEach(function(p, i){ var q = P(p); if(i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); }
      var s = G.lastSample;
      if(s && s.floor){ var a = P(s.floor); ctx.beginPath(); ctx.arc(a[0], a[1], 9, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.stroke(); }
      text(ctx, "BACK", x + size / 2, y + size + 16, 12, "#7c8799", 600);
      ctx.beginPath(); ctx.arc(x + 8, y + size + 40, 7, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.textAlign = "left"; ctx.font = "600 13px system-ui,sans-serif"; ctx.fillStyle = "#9aa5b8"; ctx.fillText("= athlete (feet), as the camera sees them", x + 22, y + size + 41);
    }
    var WHY = { right: "Right", wrong: "Wrong spot", timeout: "Too slow", moved: "Moved on a stay cue", stayed: "Stayed still", early: "Moved before the cue finished" };
    function draw(now){
      requestAnimationFrame(draw);
      if(G && G.input === "demo" && !G.done) simTick(now);
      ctx.fillStyle = "#0b0e13"; ctx.fillRect(0, 0, W, H);
      if(!G || !G.lay) return;
      // spec.fullWallCue: while a cue is on, it uses the whole wall and the floor map is hidden (peripheral drills: no
      // bright map in side vision, and the centre of the cue is the centre of the wall). The map returns between trials.
      var full = spec.fullWallCue && G.phase === "cue";
      var T = G.trial, cueW = full ? W : W * 0.64, pad = 18, rect = { x: pad, y: pad, w: cueW - pad * 2, h: H - pad * 2 };
      if(G.phase === "cue" && T){
        if(T.cueT === null) T.cueT = now;                       // the frame the cue is first drawn
        T.draw(ctx, rect, now - T.cueT, T);
      } else if(G.phase === "feedback" && G.fb){
        var r = G.fb.r, good = G.fb.ok;
        text(ctx, good ? "✓" : "✗", cueW / 2, H * .34, H * .28, good ? "#46c37b" : "#e8604c", 800);
        var line = good ? (r.expected === "stay" ? "Stayed still" : "Right") : (WHY[r.outcome] || "Wrong");
        if(!good && r.steps > 1) line += " · " + r.stepsCorrect + " of " + r.steps + " in order";
        if(!r.scored) line = "Warm-up: " + line.toLowerCase();
        text(ctx, line, cueW / 2, H * .58, fitSize(ctx, line, cueW * .9, H * .055, 700), "#e8ecf3", 700);
        var bits = []; if(r.startMs !== null) bits.push("start " + r.startMs + " ms"); if(r.arriveMs !== null) bits.push("arrive " + (r.arriveMs / 1000).toFixed(2) + " s");
        if(r.steps > 1 && r.lastArriveMs !== null) bits.push("last spot " + (r.lastArriveMs / 1000).toFixed(2) + " s"); if(r.spotErrCm !== null) bits.push(r.spotErrCm + (r.steps > 1 ? " cm from spot centres (average)" : " cm from the spot centre"));
        if(spec.feedbackNote){ var fn = spec.feedbackNote(G.fb.T); if(fn) text(ctx, fn, cueW / 2, H * .79, fitSize(ctx, fn, cueW * .9, H * .034, 600), "#9aa5b8", 600); }
        text(ctx, bits.join("   ·   "), cueW / 2, H * .69, fitSize(ctx, bits.join("   ·   "), cueW * .92, H * .034, 600), "#9aa5b8", 600);
      } else {
        text(ctx, G.msg || "Stand on the centre spot", cueW / 2, H * .45, H * .055, "#e8ecf3", 700);
        text(ctx, G.phase === "fore" ? "watch the wall" : "back to the middle", cueW / 2, H * .56, H * .032, "#9aa5b8", 600);
      }
      if(full) return;
      ctx.fillStyle = "#11151d"; ctx.fillRect(cueW, 0, W - cueW, H);
      var size = Math.min(W - cueW - 60, H - 120); drawMap(cueW + (W - cueW - size) / 2, 50, size);
    }

    /* ---------- Demo: a simulated athlete (no camera) ---------- */
    function simInit(){ sim = { pos: G.lay.centre.slice(), vel: 0, plan: null, lastT: null }; }
    function simPlan(T){
      var lay = G.lay, skill = Math.max(.55, .95 - .05 * T.level), path = [];
      T.steps.forEach(function(st){
        if(st.type === "stay"){ if(Math.random() < .18) path.push(pick(lay.spots).c.key); return; }
        path.push(Math.random() < skill ? st.spot : pick(lay.spots.filter(function(x){ return x.c.key !== st.spot; })).c.key);
      });
      return { trial: T, at: null, rt: Math.max(180, 340 + 70 * gauss() + 25 * T.level), path: path, i: 0, dwellUntil: null };
    }
    function simTick(now){
      if(!sim) return;
      if(sim.lastT === null) sim.lastT = now;
      if(now - sim.lastT < 33) return;                       // about 30 samples per second, like a webcam
      var dt = (now - sim.lastT) / 1000; sim.lastT = now;
      var lay = G.lay, T = G.trial, target = lay.centre;
      if(G.phase === "cue" && T && T.cueT !== null){
        if(!sim.plan || sim.plan.trial !== T) sim.plan = simPlan(T);
        var pl = sim.plan;
        if(pl.at === null && now >= T.cueT + T.presentMs) pl.at = now + pl.rt;
        if(pl.at !== null && now >= pl.at && pl.i < pl.path.length){
          var sp = lay.spots.filter(function(x){ return x.c.key === pl.path[pl.i]; })[0].p; target = sp;
          if(dist(sim.pos, sp) < 0.05){ if(pl.dwellUntil === null) pl.dwellUntil = now + 500; if(now >= pl.dwellUntil){ pl.i++; pl.dwellUntil = null; } }
        } else if(pl.i >= pl.path.length && pl.path.length){ target = lay.spots.filter(function(x){ return x.c.key === pl.path[pl.path.length - 1]; })[0].p; }
      } else if(G.phase === "feedback" && sim.plan && sim.plan.path.length){ target = sim.pos; }
      if(G.phase === "wait" || G.phase === "fore") sim.plan = null;
      var d = dist(sim.pos, target);
      if(d > 0.02){ sim.vel = Math.min(3.2, sim.vel + 9 * dt); var stepLen = Math.min(d, sim.vel * dt);
        sim.pos = [sim.pos[0] + (target[0] - sim.pos[0]) / d * stepLen, sim.pos[1] + (target[1] - sim.pos[1]) / d * stepLen]; } else sim.vel = 0;
      var floor = [sim.pos[0] + gauss() * 0.012, sim.pos[1] + gauss() * 0.012];
      // hip sway about 0.5% of body length, roughly a steady athlete; feet jitter about 1 cm
      onSample({ t: now, floor: floor, hip: [sim.pos[0] * 170 + gauss() * .8, sim.pos[1] * 170 + gauss() * .8], scale: 170 });
    }

    /* ---------- camera ---------- */
    function loadFloor(){ try{ return JSON.parse(localStorage.getItem(FLOOR_KEY) || "null"); }catch(e){ return null; } }
    function saveFloor(o){ try{ localStorage.setItem(FLOOR_KEY, JSON.stringify(o)); }catch(e){} }
    async function loadModel(){
      // the copy shipped with the site; a single-file copy opened from disk has none, so it falls back to the public CDN
      var base = null, v = null, cdn = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VER;
      if(/^https?:$/.test(location.protocol)){ try{ base = new URL("../vendor/mediapipe/tasks-vision-" + MP_VER, location.href).href; v = await import(base + "/vision_bundle.mjs"); }catch(e){ v = null; } }
      if(!v){ base = cdn; v = await import(base + "/vision_bundle.mjs"); }
      var files = await v.FilesetResolver.forVisionTasks(base + "/wasm");
      var o = function(d){ return { baseOptions: { modelAssetPath: MODEL_URL, delegate: d }, runningMode: "VIDEO", numPoses: 1 }; };
      try{ return await v.PoseLandmarker.createFromOptions(files, o("GPU")); }catch(e){ return await v.PoseLandmarker.createFromOptions(files, o("CPU")); }
    }
    async function startCamera(){
      var st = $("camStatus");
      try{
        if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("This browser does not allow the camera on this page.");
        st.textContent = "Asking for camera permission…";
        cam.stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }, audio: false });
        cam.video = document.createElement("video"); cam.video.playsInline = true; cam.video.muted = true; cam.video.srcObject = cam.stream; await cam.video.play();
        cam.w = cam.video.videoWidth; cam.h = cam.video.videoHeight; $("cv").width = cam.w; $("cv").height = cam.h;
        st.textContent = "Loading the tracking model (the first time can take 10–30 s)…";
        if(!cam.landmarker) cam.landmarker = await loadModel();
        camLoop(); requestAnimationFrame(drawCam);
        var saved = loadFloor();
        if(saved && saved.clicks && saved.clicks.length === 4){ cam.clicks = saved.clicks.map(function(p){ return [p[0] * cam.w, p[1] * cam.h]; }); $("calSide").value = String(saved.side); }
        updateFloor();
      }catch(e){ st.innerHTML = "<span class='no'>" + esc(e && e.name === "NotAllowedError" ? "Camera permission was refused. Allow the camera in the address bar and try again." : "The camera or tracking could not start: " + ((e && e.message) || e)) + "</span> You can still try the drill with Input = Demo."; }
    }
    function stopCamera(){ if(cam.stream) cam.stream.getTracks().forEach(function(t){ t.stop(); }); cam.stream = null; cam.looping = false; }
    function camLoop(){
      if(cam.looping) return; cam.looping = true;
      var v = cam.video;
      var step = function(now, meta){ if(!cam.looping) return; camFrame(now, meta); next(); };
      var next = function(){ if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(step); else setTimeout(function(){ step(performance.now(), null); }, 16); };
      next();
    }
    function camFrame(now, meta){
      if(!cam.landmarker || cam.video.readyState < 2) return;
      var t = (meta && typeof meta.captureTime === "number" && now - meta.captureTime >= 0 && now - meta.captureTime < 500) ? meta.captureTime : now;
      cam.frameT.push(t); if(cam.frameT.length > 40) cam.frameT.shift();
      var ts = Math.max(Math.round(now), cam.lastTs + 1); cam.lastTs = ts;
      var res; try{ res = cam.landmarker.detectForVideo(cam.video, ts); }catch(e){ return; }
      var lm = res && res.landmarks && res.landmarks[0], s = { t: t, floor: null, hip: null, scale: 1, feet: null };
      if(lm){
        var P = function(i){ return [lm[i].x * cam.w, lm[i].y * cam.h]; }, vis = function(i){ return lm[i].visibility === undefined ? 1 : lm[i].visibility; };
        var f = [29, 30, 31, 32].filter(function(i){ return vis(i) > .5; }); if(f.length < 2) f = [27, 28].filter(function(i){ return vis(i) > .5; });
        if(f.length){ s.feet = meanPt(f.map(P)); if(cam.H) s.floor = applyH(cam.H, s.feet); }
        var mid = function(a, b){ return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
        s.hip = mid(P(23), P(24)); s.scale = Math.max(1, dist(mid(P(11), P(12)), mid(P(27), P(28))));
      }
      cam.last = s; cam.hist.push({ t: performance.now(), det: !!lm, feet: !!s.feet }); while(cam.hist.length && performance.now() - cam.hist[0].t > 3000) cam.hist.shift();
      if(G && G.lay && !G.done && $("camOverlay").hidden) onSample(s);
    }
    function updateFloor(){
      var st = $("camStatus"); cam.H = cam.Hinv = null; $("goBtn").disabled = true;
      if(!cam.landmarker) return;                            // no tracking: never offer Continue (the error message stays)
      if(cam.clicks.length < 4){ st.innerHTML = "<span class='wa'>Click marker " + (cam.clicks.length + 1) + " of 4</span> on the camera image (1 near left, 2 near right, 3 far right, 4 far left)."; return; }
      if(!convex(cam.clicks)){ st.innerHTML = "<span class='no'>Those clicks cross over each other.</span> Press Redo and go around the square."; return; }
      var S = +$("calSide").value, corners = [[0, 0], [S, 0], [S, S], [0, S]];
      cam.H = homography(cam.clicks, corners); cam.Hinv = homography(corners, cam.clicks);
      saveFloor({ clicks: cam.clicks.map(function(p){ return [p[0] / cam.w, p[1] / cam.h]; }), side: S, at: new Date().toISOString() });
      var lay = layout(S, G.spots, G.radius), cm = function(m){ return Math.round(m * 100) + " cm"; };
      if(lay.gap < 0){ st.innerHTML = "<span class='no'>The spots overlap the centre (or each other) with a " + S + " m square and " + cm(G.radius) + " spots.</span> Use a bigger square or smaller spots (Spot size on the start screen)."; return; }
      st.innerHTML = "<span class='ok'>Floor mapped.</span> Put each cone so its circle on the image sits on it: spot centres are " + cm(lay.inset) + " in from both edges at each corner. Then press Continue." +
        (lay.gap < 0.2 ? " <span class='wa'>Only " + cm(lay.gap) + " of clear floor between zones: a lean can reach a spot. A bigger square is better.</span>" : "");
      $("goBtn").disabled = false;
    }
    $("cv").addEventListener("click", function(e){ if(cam.clicks.length >= 4 || !cam.landmarker) return; var r = $("cv").getBoundingClientRect();
      cam.clicks.push([(e.clientX - r.left) / r.width * cam.w, (e.clientY - r.top) / r.height * cam.h]); updateFloor(); });
    $("redoBtn").addEventListener("click", function(){ cam.clicks = []; updateFloor(); });
    $("calSide").addEventListener("change", function(){ if(cam.clicks.length === 4) updateFloor(); });
    function drawCam(){
      if($("camOverlay").hidden || !cam.video) return;
      requestAnimationFrame(drawCam);
      var c2 = $("cv").getContext("2d"), w = $("cv").width, h = $("cv").height;
      c2.drawImage(cam.video, 0, 0, w, h); c2.lineWidth = Math.max(2, w / 450);
      cam.clicks.forEach(function(p, i){ c2.fillStyle = "#38bdf8"; c2.beginPath(); c2.arc(p[0], p[1], Math.max(6, w / 120), 0, 7); c2.fill(); c2.fillStyle = "#fff"; c2.font = "bold " + Math.max(14, w / 55) + "px system-ui"; c2.fillText(String(i + 1), p[0] + 12, p[1] - 10); });
      if(cam.Hinv && G){
        var lay = layout(+$("calSide").value, G.spots, G.radius), toI = function(p){ return applyH(cam.Hinv, p); };
        var circ = function(cpt, r, col){ c2.strokeStyle = col; c2.beginPath(); for(var k = 0; k <= 36; k++){ var a = k / 36 * Math.PI * 2, q = toI([cpt[0] + r * Math.cos(a), cpt[1] + r * Math.sin(a)]); if(k) c2.lineTo(q[0], q[1]); else c2.moveTo(q[0], q[1]); } c2.stroke(); };
        circ(lay.centre, lay.centreRadius, "#ffffff"); lay.spots.forEach(function(sp){ circ(sp.p, lay.radius, sp.c.css); });
      }
      if(cam.last && cam.last.feet){ c2.fillStyle = "#fff"; c2.beginPath(); c2.arc(cam.last.feet[0], cam.last.feet[1], Math.max(7, w / 100), 0, 7); c2.fill(); }
      var n = cam.hist.length, det = n ? cam.hist.filter(function(x){ return x.det; }).length / n : 0, ft = n ? cam.hist.filter(function(x){ return x.feet; }).length / n : 0;
      var fps = cam.frameT.length > 5 ? (cam.frameT.length - 1) * 1000 / (cam.frameT[cam.frameT.length - 1] - cam.frameT[0]) : 0;
      var set = function(id, txt, cls){ $(id).textContent = txt; $(id).className = cls || ""; };
      set("lCam", cam.w + "×" + cam.h); set("lFps", fps ? fps.toFixed(0) + " fps" : "–", fps >= 25 ? "ok" : fps >= 15 ? "wa" : "no");
      set("lDet", n ? Math.round(det * 100) + "%" : "–", det >= .95 ? "ok" : det >= .8 ? "wa" : "no");
      set("lFeet", n ? Math.round(ft * 100) + "%" : "–", ft >= .95 ? "ok" : ft >= .8 ? "wa" : "no");
      set("lPos", cam.last && cam.last.floor ? cam.last.floor[0].toFixed(2) + ", " + cam.last.floor[1].toFixed(2) + " m" : "–", "na");
      if(G) G.fps = fps ? Math.round(fps) : null;
    }

    /* ---------- flow ---------- */
    function hud(){
      $("hTrial").textContent = G ? Math.min(G.i + 1, G.trials) + " / " + G.trials : "–";
      $("hLevel").textContent = G ? String(G.level) : "–";
      $("hTrack").textContent = !G ? "–" : G.input === "demo" ? "simulated" : (G.lastSample && G.lastSample.floor ? "feet found" : "looking…");
    }
    function startGame(){
      newGame(); $("startOverlay").hidden = true; $("endOverlay").hidden = true;
      if(G.input === "demo"){ G.lay = layout(3, G.spots, G.radius); simInit(); setPhase("wait", performance.now()); hud(); return; }
      $("camOverlay").hidden = false; startCamera();
    }
    $("goBtn").addEventListener("click", function(){ G.lay = layout(+$("calSide").value, G.spots, G.radius); $("camOverlay").hidden = true; setPhase("wait", performance.now()); hud(); });
    setInterval(function(){ if(G && !G.done) hud(); }, 500);

    function endGame(){
      G.done = true; stopCamera();
      var all = G.results, r = all.filter(function(x){ return x.scored; }), ok = r.filter(function(x){ return x.correct; });
      var goes = r.filter(function(x){ return x.expected !== "stay"; }), stays = r.filter(function(x){ return x.expected === "stay"; });
      var st = goes.filter(function(x){ return x.correct && x.startMs !== null; }).map(function(x){ return x.startMs; });
      var ar = goes.filter(function(x){ return x.correct && x.arriveMs !== null; }).map(function(x){ return x.arriveMs; });
      var er = r.filter(function(x){ return x.spotErrCm !== null; }).map(function(x){ return x.spotErrCm; });
      var lv = ok.map(function(x){ return x.level; }), pct = r.length ? Math.round(ok.length / r.length * 100) : null;
      var stepsOk = r.reduce(function(s, x){ return s + x.stepsCorrect; }, 0), stepsAll = r.reduce(function(s, x){ return s + x.steps; }, 0);
      var extras = { endLevel: G.endLevel, trials: r.length, warmups: all.length - r.length, correct: ok.length,
        stepsCorrect: stepsOk, stepsTotal: stepsAll,
        wrongSpot: r.filter(function(x){ return x.outcome === "wrong"; }).length, timeouts: r.filter(function(x){ return x.outcome === "timeout"; }).length,
        early: r.filter(function(x){ return x.outcome === "early"; }).length,
        stayTrials: stays.length, stayErrors: stays.filter(function(x){ return !x.correct; }).length,
        falseStarts: all.reduce(function(s, x){ return s + x.falseStartsBefore; }, 0),
        medianStartMs: median(st), medianArriveMs: median(ar), medianSpotErrCm: median(er),
        input: G.input, spots: G.spots, radiusM: G.radius, sensPct: G.sens, squareM: G.lay.side,
        camera: G.input === "camera" ? cam.w + "x" + cam.h : null, cameraFps: G.input === "camera" ? G.fps : null };
      if(spec.extras) Object.assign(extras, spec.extras(all, api));
      var payload = BPNYKit.addTime({ level: lv.length ? Math.max.apply(null, lv) : 0, levelLabel: "Top level correct", accuracy: pct, accuracyLabel: spec.accuracyLabel || "Correct trials %", extras: extras }, st, "move start", 1);
      report(payload);
      var md = function(v, f){ return v === null ? "–" : f(v); };
      $("endBody").innerHTML = "<p><b>" + ok.length + " of " + r.length + "</b> correct (" + pct + "%)" + (stepsAll > r.length ? " · " + stepsOk + " of " + stepsAll + " moves in order" : "") +
        " · finished at level <b>" + G.endLevel + "</b>" + (G.input === "demo" ? " · <span class='wa'>demo (simulated athlete)</span>" : "") + "</p>" +
        "<table><tr><th>Median start</th><th>Median first arrival</th><th>Median distance from spot centre</th><th>False starts</th></tr><tr><td>" +
        md(median(st), function(v){ return Math.round(v) + " ms"; }) + "</td><td>" + md(median(ar), function(v){ return (v / 1000).toFixed(2) + " s"; }) + "</td><td>" +
        md(median(er), function(v){ return Math.round(v) + " cm"; }) + "</td><td>" + extras.falseStarts + "</td></tr></table>";
      $("endOverlay").hidden = false;
    }
    $("againBtn").addEventListener("click", function(){ $("endOverlay").hidden = true; $("startOverlay").hidden = false; G = null; sim = null; hud(); });
    $("startBtn").addEventListener("click", startGame);
    window.addEventListener("pagehide", stopCamera);
    window.__mv = { get G(){ return G; }, layout: layout, onSample: onSample, api: api };   // test hook
    resize(); requestAnimationFrame(draw);
  }

  window.BPNYMove = { create: create, COLOURS: COLOURS, layout: layout, symbol: symbol, text: text, fitSize: fitSize, rr: rr, cross: cross };
})();
