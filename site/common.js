/* Shared code for the athlete page and the admin page: backend calls, small helpers. */
(function(){
  "use strict";
  var cfg = window.BPNY_CONFIG || {};
  function configured(){ return !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_URL.indexOf("YOUR-") < 0 && cfg.SUPABASE_ANON_KEY.indexOf("YOUR-") < 0); }
  function unwrap(r){ if(r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; }

  function makeApi(role){
    if(window.BPNY_MOCK) return window.BPNY_MOCK;                 // used only by automated tests
    if(!configured() || !window.supabase) return null;
    var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { storageKey: "bpny-" + (role || "athlete") + "-auth" } });   // separate login storage for the admin page and the athlete page
    var api = { client: sb };

    /* ---- athlete side ---- */
    api.hasSession = async function(){ var r = await sb.auth.getSession(); return !!(r.data && r.data.session); };
    api.signInAnon = async function(){ unwrap(await sb.auth.signInAnonymously()); };
    api.redeem = async function(code){ return unwrap(await sb.rpc("redeem_code", { p_code: code })); };
    api.profile = async function(){ return unwrap(await sb.rpc("my_profile")); };
    api.assignments = async function(){ return unwrap(await sb.rpc("my_assignments")) || []; };
    api.schedule = async function(from, to){ return unwrap(await sb.rpc("my_schedule", { p_from: from, p_to: to })) || []; };
    api.progress = async function(today){ return unwrap(await sb.rpc("my_progress", { p_today: today || null })); };
    api.results = async function(since, limit){ return unwrap(await sb.rpc("my_results", { p_since: since || null, p_limit: limit || 600 })) || []; };
    api.recent = async function(n){ return unwrap(await sb.rpc("my_recent_results", { p_limit: n || 15 })) || []; };
    api.submit = async function(o){
      return unwrap(await sb.rpc("submit_result", { p_assignment: o.assignment || null, p_step: (o.step === undefined ? null : o.step), p_drill: o.drill, p_payload: o.payload, p_meta: o.meta || null, p_client_ts: o.client_ts || null }));
    };
    api.signOut = async function(){ await sb.auth.signOut(); };

    /* ---- admin side ---- */
    api.adminLogin = async function(email, pw){ unwrap(await sb.auth.signInWithPassword({ email: email, password: pw })); };
    api.isAdmin = async function(){ return unwrap(await sb.rpc("is_admin")) === true; };
    api.listAthletes = async function(){ return unwrap(await sb.from("athletes").select("*").order("name", { ascending: true })) || []; };
    api.createAthlete = async function(a){
      return unwrap(await sb.rpc("admin_create_athlete", { p_name: a.name, p_group: a.group || null, p_parent: a.parent || null, p_consent: !!a.consent, p_consent_date: a.consent_date || null, p_consent_note: a.consent_note || null }));
    };
    api.updateAthlete = async function(id, f){ unwrap(await sb.from("athletes").update(f).eq("id", id)); };
    api.resetCode = async function(id){ return unwrap(await sb.rpc("admin_reset_code", { p_athlete: id })); };
    api.deleteAthlete = async function(id){ unwrap(await sb.from("athletes").delete().eq("id", id)); };
    async function pageAll(table, orderCol, asc, cols){      // read every row, 1000 at a time
      var all = [], from = 0, size = 1000;
      for(;;){
        var r = unwrap(await sb.from(table).select(cols || "*").order(orderCol, { ascending: !!asc }).range(from, from + size - 1)) || [];
        all = all.concat(r); if(r.length < size) break; from += size;
      }
      return all;
    }
    api.listAssignments = async function(){ return pageAll("assignments", "created_at", false); };
    api.deleteAssignments = async function(ids){ if(ids.length) unwrap(await sb.from("assignments").delete().in("id", ids)); };
    api.listWorkouts = async function(){ return unwrap(await sb.from("workouts").select("*").order("name", { ascending: true })) || []; };
    api.saveWorkout = async function(w){
      var row = { name: w.name, note: w.note || null, steps: w.steps };
      if(w.id) unwrap(await sb.from("workouts").update(row).eq("id", w.id)); else unwrap(await sb.from("workouts").insert(row));
    };
    api.deleteWorkout = async function(id){ unwrap(await sb.from("workouts").delete().eq("id", id)); };
    api.listRewards = async function(){ return unwrap(await sb.from("rewards").select("*")) || []; };
    api.setReward = async function(key, text){ unwrap(await sb.from("rewards").upsert({ badge_key: key, reward_text: text || null })); };
    api.listBadges = async function(){ return unwrap(await sb.from("badges_earned").select("*")) || []; };
    api.markReward = async function(athlete, key, given){ unwrap(await sb.from("badges_earned").update({ reward_given: !!given, reward_given_at: given ? new Date().toISOString() : null }).eq("athlete_id", athlete).eq("badge_key", key)); };
    api.streaks = async function(today){ return unwrap(await sb.rpc("admin_streaks", { p_today: today || null })) || []; };
    api.createAssignments = async function(rows){ return unwrap(await sb.from("assignments").insert(rows).select()) || []; };
    api.updateAssignment = async function(id, f){ unwrap(await sb.from("assignments").update(f).eq("id", id)); };
    api.deleteAssignment = async function(id){ unwrap(await sb.from("assignments").delete().eq("id", id)); };
    api.listResults = async function(){ return pageAll("results", "created_at", false, "id,athlete_id,assignment_id,step,drill,payload,meta,client_ts,created_at"); };   // trials are fetched separately (they are large)
    api.trialsInstalled = async function(){ var r = await sb.from("results").select("trials").limit(1); if(r.error) throw new Error(r.error.message || String(r.error)); return true; };
    api.resultTrials = async function(ids){      // {resultId: [trial rows]}; empty for results saved before round-by-round data existed
      var out = {};
      for(var i = 0; i < ids.length; i += 40){
        var r = await sb.from("results").select("id,trials").in("id", ids.slice(i, i + 40));
        if(r.error) throw new Error(r.error.message || String(r.error));
        (r.data || []).forEach(function(x){ if(Array.isArray(x.trials)) out[x.id] = x.trials; });
      }
      return out;
    };
    api.deleteResult = async function(id){ unwrap(await sb.from("results").delete().eq("id", id)); };
    api.adminSignOut = api.signOut;
    api.adminHasSession = api.hasSession;
    /* setup check: a second, throw-away client that behaves like an athlete's browser */
    api.athleteProbe = async function(){
      var c2 = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { storageKey: "bpny-probe", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
      var out = { anon: null, profile: null, readAthletes: null, readResults: null, progress: null, readWorkouts: null };
      var s = await c2.auth.signInAnonymously();
      if(s.error){ out.anon = "FAIL: " + s.error.message; return out; }
      out.anon = "ok";
      var p = await c2.rpc("my_profile"); out.profile = p.error ? "FAIL: " + p.error.message : (p.data === null ? "ok (not linked, as expected)" : "unexpected data");
      var a = await c2.from("athletes").select("id").limit(1); out.readAthletes = a.error ? "blocked (good)" : ((a.data || []).length === 0 ? "ok (sees 0 rows)" : "PROBLEM: athletes table readable");
      var r = await c2.from("results").select("id").limit(1); out.readResults = r.error ? "blocked (good)" : ((r.data || []).length === 0 ? "ok (sees 0 rows)" : "PROBLEM: results table readable");
      var pr = await c2.rpc("my_progress", { p_today: null }); out.progress = pr.error ? "FAIL: " + pr.error.message : (pr.data === null ? "ok (not linked, as expected)" : "unexpected data");
      var wk = await c2.from("workouts").select("id").limit(1); out.readWorkouts = wk.error ? ((/does not exist|schema cache|Could not find/i.test(wk.error.message)) ? "FAIL: " + wk.error.message : "blocked (good)") : ((wk.data || []).length === 0 ? "ok (sees 0 rows)" : "PROBLEM: workouts table readable");
      await c2.auth.signOut();
      return out;
    };
    return api;
  }

  /* ---- helpers ---- */
  function esc(s){ return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function drillById(id){ return (window.BPNY_DRILLS || []).filter(function(d){ return d.id === id; })[0] || null; }
  function dateStr(d){ d = d || new Date(); var z = function(n){ return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
  function estimateHz(){        // screen refresh rate, measured from animation frames (approximate)
    return new Promise(function(res){
      var t = [], n = 0;
      function f(ts){ t.push(ts); if(++n < 50) requestAnimationFrame(f); else {
        var d = []; for(var i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]);
        d.sort(function(a, b){ return a - b; }); var med = d[Math.floor(d.length / 2)] || 16.7;
        res(Math.round(1000 / med));
      } }
      requestAnimationFrame(f);
    });
  }
  function deviceMeta(hz){
    return { hz: hz || null, screen: screen.width + "x" + screen.height, win: window.innerWidth + "x" + window.innerHeight, dpr: window.devicePixelRatio || 1, ua: (navigator.userAgent || "").slice(0, 160), v: 1 };
  }

  /* ---------- carry the finished level into the next session ---------- */
  var LEVEL_IDS = ["optLevel", "optTrackLevel", "optMemLevel"];
  var IGNORE_IDS = LEVEL_IDS.concat(["optRounds", "optSeconds", "optTrials", "optBase"]);
  function optList(drillId){ return (window.BPNY_OPTS && window.BPNY_OPTS[drillId]) || []; }
  function effSettings(drillId, st){
    var out = {}; st = st || {};
    optList(drillId).forEach(function(o){ out[o[0]] = (st[o[0]] !== undefined && st[o[0]] !== null && st[o[0]] !== "") ? String(st[o[0]]) : String(o[2]); });
    return out;
  }
  function sameSetup(drillId, a, b){
    var ea = effSettings(drillId, a), eb = effSettings(drillId, b);
    return optList(drillId).every(function(o){ return IGNORE_IDS.indexOf(o[0]) >= 0 || ea[o[0]] === eb[o[0]]; });
  }
  function finishedLevel(optId, r){
    var p = r.payload || {}, x = p.extras || {}, v;
    if(optId === "optLevel") v = (x.endLevel !== undefined && x.endLevel !== null) ? x.endLevel : (x.finalLevel !== undefined && x.finalLevel !== null ? x.finalLevel : (p.level > 0 ? p.level : null));
    else if(optId === "optTrackLevel") v = (x.finalTrackLevel !== undefined && x.finalTrackLevel !== null) ? x.finalTrackLevel : null;
    else v = (x.finalMemoryLevel !== undefined && x.finalMemoryLevel !== null) ? x.finalMemoryLevel : null;
    v = Number(v); return isFinite(v) && v >= 1 ? Math.round(v) : null;
  }
  /* history = results oldest first. Returns { settings, carried: [{id, from, to, label}] } (settings unchanged when nothing applies). */
  function carry(drillId, stepSettings, history, step){
    var base = Object.assign({}, stepSettings || {}), none = { settings: base, carried: [] };
    if(drillId === "baseline-battery" || (step && step.carry === "pin")) return none;
    var ids = optList(drillId).filter(function(o){ return LEVEL_IDS.indexOf(o[0]) >= 0; });
    if(!ids.length) return none;
    var last = null;
    for(var i = (history || []).length - 1; i >= 0; i--){
      var r = history[i];
      if(r && r.drill === drillId && r.payload && sameSetup(drillId, (r.meta && r.meta.settings) || {}, base)){ last = r; break; }
    }
    if(!last) return none;
    var carried = [];
    ids.forEach(function(o){
      var lv = finishedLevel(o[0], last); if(lv === null) return;
      var vals = o[3].map(function(x){ return +x[0]; }), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
      lv = Math.max(mn, Math.min(mx, lv));
      var was = +effSettings(drillId, base)[o[0]];
      base[o[0]] = String(lv);
      carried.push({ id: o[0], from: was, to: lv, label: o[1] });
    });
    return { settings: base, carried: carried };
  }

  /* ---------- baseline retest comparison ---------- */
  function sameish(unit, a, b){
    var d = Math.abs(a - b);
    if(unit === "%") return d < 2;
    if(unit === "ms") return d <= 0.03 * Math.max(Math.abs(a), Math.abs(b));
    if(unit === "blocks" || unit === "") return d === 0;
    return d <= 0.03 * Math.max(Math.abs(a), Math.abs(b), 1e-9);
  }
  function judge(better, unit, now, then){
    if(sameish(unit, now, then)) return "same";
    return ((now > then) === (better === "higher")) ? "better" : "worse";
  }
  /* rows = baseline-battery results oldest first -> groups by mode + method */
  function baselineGroups(rows){
    var groups = {}, order = [];
    (rows || []).forEach(function(r){
      var p = r.payload || {}, x = p.extras || {}; if(!(p.metrics && p.metrics.length)) return;
      var method = x.method || "fixed", mode = x.mode || "full", k = mode + "|" + method;
      if(!groups[k]){ groups[k] = { key: k, mode: mode, method: method, runs: [] }; order.push(k); }
      groups[k].runs.push(r);
    });
    return order.map(function(k){
      var g = groups[k], keys = [], seen = {};
      g.runs.forEach(function(r){ r.payload.metrics.forEach(function(m){ if(!seen[m.key]){ seen[m.key] = 1; keys.push(m.key); } }); });
      g.metrics = [];
      keys.forEach(function(key){
        var series = [];
        g.runs.forEach(function(r){ var m = r.payload.metrics.filter(function(z){ return z.key === key; })[0]; if(m) series.push({ at: r.created_at, m: m }); });
        var L = series[series.length - 1], P = series.length > 1 ? series[series.length - 2] : null, F = series.length > 2 ? series[0] : null;
        g.metrics.push({ key: key, test: L.m.test, label: L.m.label, unit: L.m.unit || "", better: L.m.better, n: series.length, latest: L.m.value, latestAt: L.at,
          prev: P ? P.m.value : null, prevAt: P ? P.at : null, first: F ? F.m.value : null, firstAt: F ? F.at : null,
          vsPrev: P ? judge(L.m.better, L.m.unit, L.m.value, P.m.value) : null, vsFirst: F ? judge(L.m.better, L.m.unit, L.m.value, F.m.value) : (P ? judge(L.m.better, L.m.unit, L.m.value, P.m.value) : null),
          series: series.map(function(z){ return z.m.value; }) });
      });
      g.latestAt = g.runs[g.runs.length - 1].created_at; g.n = g.runs.length;
      return g;
    });
  }
  function baselineLine(rows){
    var gs = baselineGroups(rows); if(!gs.length) return "";
    var g = gs.filter(function(x){ return x.n > 1; }).sort(function(a, b){ return a.latestAt < b.latestAt ? 1 : -1; })[0]; if(!g) return "";
    var c = { better: 0, same: 0, worse: 0 }, t = 0;
    g.metrics.forEach(function(m){ if(m.vsPrev){ c[m.vsPrev]++; t++; } });
    if(!t) return "";
    return "Compared with your last baseline: " + c.better + " better, " + c.same + " about the same, " + c.worse + " worse (of " + t + " measures).";
  }

  window.BPNYC = { carry: carry, effSettings: effSettings, baselineGroups: baselineGroups, baselineLine: baselineLine, makeApi: makeApi, configured: configured, esc: esc, drillById: drillById, dateStr: dateStr, estimateHz: estimateHz, deviceMeta: deviceMeta };
})();
