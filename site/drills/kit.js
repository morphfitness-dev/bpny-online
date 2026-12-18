/* BPNY drill kit: the code every drill shares with the athlete page.
   Loaded by each drill with <script src="kit.js"></script> before the drill's own script.

   1. Settings: the athlete page (index.html) sends { bpnyConfig: true, settings, autostart } after the drill loads.
      Each setting id is the id of a <select> on the drill's start screen; unknown ids and values are ignored.
   2. Reporting: when a drill ends it calls BPNYKit.report(drillId, payload, getTrials). The result goes to the
      athlete page (only when the drill runs inside it) and is also fired as a "bpny-result" event for tests.
   Nothing here runs a drill; opening a drill on its own still works and simply reports to nobody. */
(function(){
  "use strict";
  var MAX_TRIAL_ROWS = 400, MAX_TRIAL_CHARS = 38000;

  function sameOriginParent(ev){
    return window.parent && window.parent !== window && ev.source === window.parent && ev.origin === window.location.origin;
  }

  /* ---------- 1. settings from the athlete page ---------- */
  window.addEventListener("message", function(ev){
    var m = ev.data;
    if(!m || m.bpnyConfig !== true || !sameOriginParent(ev)) return;
    try{
      var s = m.settings || {};
      Object.keys(s).forEach(function(id){
        var el = document.getElementById(id);
        if(!el || el.tagName !== "SELECT") return;
        var ok = false; for(var i = 0; i < el.options.length; i++){ if(el.options[i].value === String(s[id])) ok = true; }
        if(ok){ el.value = String(s[id]); el.dispatchEvent(new Event("change")); }
      });
      if(m.autostart){ var b = document.getElementById("startBtn"); if(b) setTimeout(function(){ b.click(); }, 300); }
    }catch(e){}
  });

  /* ---------- small number helpers used by the drills' result summaries ---------- */
  function max(a){ return a.length ? Math.max.apply(null, a) : 0; }
  function avg(a){ return a.length ? a.reduce(function(x, y){ return x + y; }, 0) / a.length : null; }
  function pct(x){ return x === null || x === undefined || isNaN(x) ? null : Math.round(x * 100); }
  function sec(x){ return x === null || x === undefined || isNaN(x) ? null : Math.round(x * 10) / 10; }
  /* response-time summary: a = times, kind = what was timed, mult = factor to milliseconds (1000 for seconds) */
  function timeStats(a, kind, mult){
    var v = []; (a || []).forEach(function(x){ if(typeof x === "number" && isFinite(x)) v.push(x * (mult || 1)); }); if(!v.length) return {};
    var m = v.reduce(function(s, x){ return s + x; }, 0) / v.length;
    var sd = v.length > 1 ? Math.sqrt(v.reduce(function(s, x){ return s + (x - m) * (x - m); }, 0) / (v.length - 1)) : null;
    return { rtMeanMs: Math.round(m), rtSdMs: sd === null ? null : Math.round(sd), rtN: v.length, rtKind: kind };
  }
  function addTime(p, a, kind, mult){ try{ var t = timeStats(a, kind, mult); p.extras = p.extras || {}; for(var k in t) p.extras[k] = t[k]; }catch(e){} return p; }

  /* ---------- round-by-round rows: flatten each trial object to simple columns, capped in count and size ---------- */
  function trialRows(src){
    var out = [];
    function flat(x, pre, o, depth){ if(!x || typeof x !== "object" || depth > 2) return;
      Object.keys(x).forEach(function(k){ var v = x[k], key = pre + k;
        if(v === null || v === undefined) return;
        if(typeof v === "number"){ if(isFinite(v)) o[key] = Math.round(v * 1000) / 1000; }
        else if(typeof v === "boolean"){ o[key] = v; }
        else if(typeof v === "string"){ o[key] = v.slice(0, 60); }
        else if(Array.isArray(v)){ if(v.length <= 40 && v.every(function(e){ return typeof e === "number" || typeof e === "string"; })) o[key] = v.map(function(e){ return typeof e === "number" ? Math.round(e * 1000) / 1000 : String(e).slice(0, 20); }).join(";"); }
        else flat(v, key + "_", o, depth + 1); }); }
    src = src || [];
    for(var i = 0; i < src.length && out.length < MAX_TRIAL_ROWS; i++){ var o = { trial_no: i + 1 }; flat(src[i], "", o, 0); out.push(o); }
    while(out.length > 1 && JSON.stringify(out).length > MAX_TRIAL_CHARS) out.pop();
    return { rows: out, total: src.length };
  }
  function attachTrials(p, getTrials){
    try{
      var src = window.__bpTrials || (getTrials ? getTrials() : null) || [];
      var t = trialRows(src);
      if(t.rows.length){ p.trials = t.rows; if(t.rows.length < t.total){ p.extras = p.extras || {}; p.extras.trialsKept = t.rows.length; p.extras.trialsTotal = t.total; } }
    }catch(e){}
    return p;
  }


  /* ---------- 3. game controller (Gamepad API) ----------
     Turns a controller into the inputs the drills already accept, so no drill needs its own controller code.
       A / B / X / Y / left bumper / right bumper  ->  keys 1 / 2 / 3 / 4 / 5 / 6   (answers, colours, ball numbers)
       Right trigger                               ->  Space   (the "press now" button of the reaction drills)
       D-pad                                       ->  arrow keys
       Start                                       ->  clicks the Start button if one is showing, otherwise Enter
       Back / Select                               ->  Backspace
       Left stick                                  ->  moves a small on-screen pointer; left trigger clicks where it points
     Chrome only shows a controller to a page after a button is pressed on it. Controllers with the "standard" layout
     are expected; others may map differently. Whenever the controller is used in a drill, the saved result carries
     extras.input = "gamepad" so controller runs are not mixed up with keyboard or mouse runs. */
  var PAD = { used: false, was: {}, cur: null, raf: 0, px: 0.5, py: 0.5, dot: null, hideAt: 0, badge: null };
  var KEYMAP = { 0: ["1", "Digit1"], 1: ["2", "Digit2"], 2: ["3", "Digit3"], 3: ["4", "Digit4"], 4: ["5", "Digit5"], 5: ["6", "Digit6"],
                 7: [" ", "Space"], 9: ["Enter", "Enter"], 8: ["Backspace", "Backspace"], 12: ["ArrowUp", "ArrowUp"], 13: ["ArrowDown", "ArrowDown"], 14: ["ArrowLeft", "ArrowLeft"], 15: ["ArrowRight", "ArrowRight"] };
  function padKey(type, i){
    var k = KEYMAP[i]; if(!k) return;
    var ev = new KeyboardEvent(type, { key: k[0], code: k[1], bubbles: true, cancelable: true });
    (document.activeElement || document.body).dispatchEvent(ev);
  }
  function padShow(){
    if(!PAD.dot){
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;z-index:2147483647;width:22px;height:22px;margin:-11px 0 0 -11px;border:3px solid #f47230;border-radius:50%;background:rgba(244,114,48,.25);pointer-events:none;display:none";
      document.body.appendChild(d); PAD.dot = d;
    }
    PAD.dot.style.left = (PAD.px * 100) + "vw"; PAD.dot.style.top = (PAD.py * 100) + "vh"; PAD.dot.style.display = "block"; PAD.hideAt = performance.now() + 2500;
  }
  function padClickAt(){
    var x = PAD.px * window.innerWidth, y = PAD.py * window.innerHeight, el = document.elementFromPoint(x, y); if(!el) return;
    var o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true, view: window };
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(function(t){
      var C = t.indexOf("pointer") === 0 && window.PointerEvent ? PointerEvent : MouseEvent; el.dispatchEvent(new C(t, o));
    });
  }
  function padBadge(msg){
    if(!PAD.badge){
      var b = document.createElement("div");
      b.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;background:#1f3a5f;color:#fff;font:12px Arial,sans-serif;padding:6px 10px;border-radius:6px;pointer-events:none;opacity:0;transition:opacity .3s";
      document.body.appendChild(b); PAD.badge = b;
    }
    PAD.badge.textContent = msg; PAD.badge.style.opacity = "1"; setTimeout(function(){ PAD.badge.style.opacity = "0"; }, 3000);
  }
  function padPoll(){
    PAD.raf = requestAnimationFrame(padPoll);
    var list = navigator.getGamepads ? navigator.getGamepads() : [], gp = null;
    for(var i = 0; i < list.length; i++){ if(list[i] && list[i].connected){ gp = list[i]; break; } }
    if(!gp) return;
    var pressed = {}; gp.buttons.forEach(function(b, i){ pressed[i] = !!(b && b.pressed); });
    Object.keys(pressed).forEach(function(k){
      var i = +k, now = pressed[i], was = !!PAD.was[i]; if(now === was) return;
      PAD.used = true;
      if(i === 9){ if(now){ var sb = document.getElementById("startBtn"); if(sb && sb.offsetParent !== null) sb.click(); else { padKey("keydown", 9); } } }
      else if(i === 6){ if(now){ padShow(); padClickAt(); } }
      else if(KEYMAP[i]){ padKey(now ? "keydown" : "keyup", i); }
    });
    PAD.was = pressed;
    var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, DZ = 0.2;
    if(Math.abs(ax) > DZ || Math.abs(ay) > DZ){
      PAD.used = true; var sp = 0.012;
      PAD.px = Math.min(1, Math.max(0, PAD.px + (Math.abs(ax) > DZ ? ax : 0) * sp)); PAD.py = Math.min(1, Math.max(0, PAD.py + (Math.abs(ay) > DZ ? ay : 0) * sp)); padShow();
    }else if(PAD.dot && PAD.hideAt && performance.now() > PAD.hideAt){ PAD.dot.style.display = "none"; PAD.hideAt = 0; }
  }
  if(!/\/move-/.test(window.location.pathname) && navigator.getGamepads){
    window.addEventListener("gamepadconnected", function(){
      try{ window.focus(); }catch(e){}
      if(!PAD.raf) PAD.raf = requestAnimationFrame(padPoll);
      var go = function(){ if(document.body) padBadge("Controller connected"); else setTimeout(go, 200); }; go();
    });
    window.addEventListener("gamepaddisconnected", function(){ if(PAD.raf){ cancelAnimationFrame(PAD.raf); PAD.raf = 0; } PAD.was = {}; });
  }

  /* ---------- 2. report the finished drill ---------- */
  function report(drillId, payload, getTrials){
    try{
      if(PAD.used){ payload.extras = payload.extras || {}; payload.extras.input = "gamepad"; }
      var msg = { bpny: true, drill: drillId, payload: getTrials === false ? payload : attachTrials(payload, getTrials) };
      if(window.parent && window.parent !== window && window.location.origin !== "null") window.parent.postMessage(msg, window.location.origin);
      window.dispatchEvent(new CustomEvent("bpny-result", { detail: msg }));
    }catch(e){}
  }

  window.BPNYKit = { report: report, max: max, avg: avg, pct: pct, sec: sec, addTime: addTime, timeStats: timeStats, trialRows: trialRows };
})();
