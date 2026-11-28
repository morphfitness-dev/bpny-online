/* The helpers exactly as they were copied into every drill in the delivered build (READY_11), kept as the
   reference that kit.js must match. Do not edit. G is the drill state the copies read (G.results). */
module.exports = function(G){
  function _bpMax(a){ return a.length ? Math.max.apply(null, a) : 0; }
  function _bpAvg(a){ return a.length ? a.reduce(function(x, y){ return x + y; }, 0) / a.length : null; }
  function _bpPct(x){ return x === null || x === undefined || isNaN(x) ? null : Math.round(x * 100); }
  function _bpSec(x){ return x === null || x === undefined || isNaN(x) ? null : Math.round(x * 10) / 10; }
  function _bpTime(a, kind, mult){ var v = []; (a || []).forEach(function(x){ if(typeof x === "number" && isFinite(x)) v.push(x * (mult || 1)); }); if(!v.length) return {};
    var m = v.reduce(function(s, x){ return s + x; }, 0) / v.length;
    var sd = v.length > 1 ? Math.sqrt(v.reduce(function(s, x){ return s + (x - m) * (x - m); }, 0) / (v.length - 1)) : null;
    return { rtMeanMs: Math.round(m), rtSdMs: sd === null ? null : Math.round(sd), rtN: v.length, rtKind: kind }; }
  function _bpAddTime(p, a, kind, mult){ try{ var t = _bpTime(a, kind, mult); p.extras = p.extras || {}; for(var k in t) p.extras[k] = t[k]; }catch(e){} return p; }
  function _bpRows(){
    var src = window.__bpTrials || (typeof G !== "undefined" && G && G.results) || [], out = [];
    function flat(x, pre, o, depth){ if(!x || typeof x !== "object" || depth > 2) return;
      Object.keys(x).forEach(function(k){ var v = x[k], key = pre + k;
        if(v === null || v === undefined) return;
        if(typeof v === "number"){ if(isFinite(v)) o[key] = Math.round(v * 1000) / 1000; }
        else if(typeof v === "boolean"){ o[key] = v; }
        else if(typeof v === "string"){ o[key] = v.slice(0, 60); }
        else if(Array.isArray(v)){ if(v.length <= 40 && v.every(function(e){ return typeof e === "number" || typeof e === "string"; })) o[key] = v.map(function(e){ return typeof e === "number" ? Math.round(e * 1000) / 1000 : String(e).slice(0, 20); }).join(";"); }
        else flat(v, key + "_", o, depth + 1); }); }
    for(var i = 0; i < src.length && out.length < 400; i++){ var o = { trial_no: i + 1 }; flat(src[i], "", o, 0); out.push(o); }
    while(out.length > 1 && JSON.stringify(out).length > 38000) out.pop();
    return { rows: out, total: src.length };
  }
  function _bpAttachTrials(p){ try{ var t = _bpRows(); if(t.rows.length){ p.trials = t.rows; if(t.rows.length < t.total){ p.extras = p.extras || {}; p.extras.trialsKept = t.rows.length; p.extras.trialsTotal = t.total; } } }catch(e){} return p; }
  return { _bpMax: _bpMax, _bpAvg: _bpAvg, _bpPct: _bpPct, _bpSec: _bpSec, _bpAddTime: _bpAddTime, _bpAttachTrials: _bpAttachTrials };
};
