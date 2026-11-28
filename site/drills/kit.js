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

  /* ---------- 2. report the finished drill ---------- */
  function report(drillId, payload, getTrials){
    try{
      var msg = { bpny: true, drill: drillId, payload: getTrials === false ? payload : attachTrials(payload, getTrials) };
      if(window.parent && window.parent !== window && window.location.origin !== "null") window.parent.postMessage(msg, window.location.origin);
      window.dispatchEvent(new CustomEvent("bpny-result", { detail: msg }));
    }catch(e){}
  }

  window.BPNYKit = { report: report, max: max, avg: avg, pct: pct, sec: sec, addTime: addTime, timeStats: timeStats, trialRows: trialRows };
})();
