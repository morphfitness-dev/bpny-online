/* Shared by the athlete page and the admin page: badges, graphs, calendar grid. Plain SVG/HTML, no libraries. */
(function(){
  "use strict";
  var C = window.BPNYC;
  var esc = C.esc;

  /* ---------- badges (the keys match the database) ---------- */
  var BADGES = [
    { key: "s5",   icon: "🥉", name: "5 sessions done",     how: "Finish 5 scheduled sessions." },
    { key: "s10",  icon: "🥈", name: "10 sessions done",    how: "Finish 10 scheduled sessions." },
    { key: "s20",  icon: "🥇", name: "20 sessions done",    how: "Finish 20 scheduled sessions." },
    { key: "w80",  icon: "💎", name: "4 weeks at 80%+",     how: "Streak of 80% or more over the last 4 weeks (needs at least 8 scheduled sessions in that time)." },
    { key: "w100", icon: "🏆", name: "4 weeks at 100%",     how: "Every scheduled session done over the last 4 weeks (needs at least 8 scheduled)." },
    { key: "lvl",  icon: "⭐",       name: "New top level",       how: "Reach a higher level in a drill than ever before (after at least 2 earlier runs of it)." }
  ];
  function badgeByKey(k){ return BADGES.filter(function(b){ return b.key === k; })[0] || null; }

  /* ---------- timing labels ---------- */
  var KIND = { reaction: "Reaction time", decision: "Decision time", answer: "Answer time", response: "Response time" };
  function kindLabel(k){ return KIND[k] || "Response time"; }
  function fmtMs(ms, asSec){ if(ms === null || ms === undefined || isNaN(ms)) return ""; return asSec ? (Math.round(ms / 100) / 10) + " s" : Math.round(ms) + " ms"; }

  /* ---------- small helpers ---------- */
  function num(v){ return (v === null || v === undefined || v === "" || isNaN(+v)) ? null : +v; }
  function dmy(s){ var d = new Date(s); return (d.getMonth() + 1) + "/" + d.getDate(); }
  function niceStep(max){ var steps = [50, 100, 200, 250, 500, 1000, 2000, 5000]; for(var i = 0; i < steps.length; i++){ if(max / steps[i] <= 4) return steps[i]; } return 5000; }

  /* Rows: results of ONE drill, oldest first. Each row: { created_at, payload, meta }. */
  function dualChart(rows, opts){
    opts = opts || {};
    var pts = rows.slice().sort(function(a, b){ return new Date(a.created_at) - new Date(b.created_at); }).map(function(r){
      var p = r.payload || {}, x = p.extras || {};
      return { t: r.created_at, acc: num(p.accuracy), level: p.level, rt: num(x.rtMeanMs), sd: num(x.rtSdMs), kind: x.rtKind, hz: r.meta && r.meta.hz };
    }).filter(function(p){ return p.acc !== null; });
    if(pts.length < 2) return "<p class='dim small'>Two or more finished runs of this drill are needed to draw a graph.</p>";
    var W = 760, H = 280, L = 44, R = 54, T = 14, B = 30, n = pts.length;
    var withT = pts.filter(function(p){ return p.rt !== null; }), withSd = pts.filter(function(p){ return p.sd !== null; });
    var kind = (withT[withT.length - 1] || {}).kind;
    var minAcc = Math.min.apply(null, pts.map(function(p){ return p.acc; })), lo = Math.max(0, Math.floor((minAcc - 5) / 10) * 10);
    var tmaxRaw = withT.length ? Math.max.apply(null, withT.map(function(p){ return Math.max(p.rt, p.sd || 0); })) : 0;
    var asSec = tmaxRaw >= 2000, step = niceStep(tmaxRaw * 1.05 || 1), tmax = Math.max(step, Math.ceil(tmaxRaw * 1.05 / step) * step);
    function X(i){ return L + (n === 1 ? 0 : i * (W - L - R) / (n - 1)); }
    function YA(v){ return T + (100 - v) / (100 - lo) * (H - T - B); }
    function YT(v){ return T + (1 - v / tmax) * (H - T - B); }
    var hzCount = {}; pts.forEach(function(p){ if(p.hz) hzCount[p.hz] = (hzCount[p.hz] || 0) + 1; });
    var mainHz = Object.keys(hzCount).sort(function(a, b){ return hzCount[b] - hzCount[a]; })[0];
    var s = "<svg viewBox='0 0 " + W + " " + H + "' width='100%' role='img' aria-label='Accuracy, " + esc(kindLabel(kind).toLowerCase()) + " and spread for each run'>";
    for(var g = lo; g <= 100; g += (100 - lo) > 60 ? 20 : 10){
      s += "<line x1='" + L + "' x2='" + (W - R) + "' y1='" + YA(g) + "' y2='" + YA(g) + "' stroke='#262c38'/><text x='" + (L - 6) + "' y='" + (YA(g) + 4) + "' text-anchor='end' style='fill:#4a90ff'>" + g + "%</text>";
    }
    if(withT.length){ for(var v = 0; v <= tmax + 1; v += step){ if(v > tmax) break; s += "<text x='" + (W - R + 6) + "' y='" + (YT(v) + 4) + "' style='fill:#f3b62d'>" + (asSec ? (v / 1000) + "s" : v) + "</text>"; } }
    function line(fn, col, dash, w, key){
      var d = "", started = false;
      pts.forEach(function(p, i){ var v = p[key]; if(v === null){ started = false; return; } d += (started ? "L" : "M") + X(i).toFixed(1) + "," + fn(v).toFixed(1); started = true; });
      return d ? "<path d='" + d + "' fill='none' stroke='" + col + "' stroke-width='" + w + "' stroke-linejoin='round'" + (dash ? " stroke-dasharray='" + dash + "'" : "") + "/>" : "";
    }
    if(withSd.length) s += line(YT, "#c792ea", "5 4", 2, "sd");
    if(withT.length) s += line(YT, "#f3b62d", "", 2.5, "rt");
    s += line(YA, "#4a90ff", "", 2.5, "acc");
    pts.forEach(function(p, i){
      var odd = mainHz && p.hz && String(p.hz) !== mainHz;
      s += "<circle cx='" + X(i) + "' cy='" + YA(p.acc) + "' r='4' fill='" + (odd ? "#0c0e13" : "#4a90ff") + "' stroke='#4a90ff' stroke-width='2'><title>" + esc(new Date(p.t).toLocaleDateString() + " · accuracy " + p.acc + "%" + (p.level !== undefined ? " · level " + p.level : "") + (p.rt !== null ? " · " + kindLabel(p.kind).toLowerCase() + " " + fmtMs(p.rt, false) : "") + (p.sd !== null ? " ± " + fmtMs(p.sd, false) : "") + (opts.showHz && p.hz ? " · " + p.hz + " Hz" : "")) + "</title></circle>";
    });
    [0, Math.floor((n - 1) / 2), n - 1].forEach(function(i, k){ s += "<text x='" + X(i) + "' y='" + (H - 8) + "' text-anchor='" + (k === 0 ? "start" : k === 2 ? "end" : "middle") + "'>" + dmy(pts[i].t) + "</text>"; });
    s += "</svg>";
    var legend = "<div class='row small' style='gap:16px;margin-top:6px'><span><b style='color:#4a90ff'>━</b> Accuracy % (left axis)</span>" +
      (withT.length ? "<span><b style='color:#f3b62d'>━</b> " + esc(kindLabel(kind)) + (asSec ? ", seconds" : ", ms") + " (right axis)</span>" : "") +
      (withSd.length ? "<span><b style='color:#c792ea'>╌╌</b> Spread of times (lower = steadier)</span>" : "") + "</div>";
    var note = "";
    if(!withT.length) note = "<p class='dim small' style='margin:6px 0 0'>This drill did not record timing for these runs (runs from before timing was added have none).</p>";
    else note = "<p class='dim small' style='margin:6px 0 0'>" + esc({ reaction: "Reaction time: how fast the press came after the cue.", decision: "Decision time: how long it took to choose after the play appeared.", answer: "Answer time: how long it took to answer once the question appeared. It is not a pure reaction time.", response: "Response time: how fast the response came after the target appeared." }[kind] || "") + " Times use correct answers where the drill separates them. Each dot is one run. Levels change between runs, so compare with care." + (mainHz && opts.showHz ? " Hollow dots were on a screen with a different refresh rate (usual: " + mainHz + " Hz)." : "") + "</p>";
    return s + legend + note;
  }

  /* All of the athlete's results (any drill) for one calendar month: accuracy per drill. */
  var PALETTE = ["#4a90ff", "#3ecf8e", "#f3b62d", "#c792ea", "#ff8a65", "#4dd0e1", "#f06292", "#aed581"];
  function monthRows(results, y, m){
    return results.filter(function(r){ var d = new Date(r.created_at); return d.getFullYear() === y && d.getMonth() === m && r.payload && num(r.payload.accuracy) !== null; });
  }
  function cycleData(results, y, m, nameOf){
    var rows = monthRows(results, y, m).slice().sort(function(a, b){ return a.created_at < b.created_at ? -1 : 1; }), by = {}, order = [];
    rows.forEach(function(r){ if(!by[r.drill]){ by[r.drill] = []; order.push(r.drill); } by[r.drill].push(r); });
    return order.map(function(id, i){ return { id: id, name: nameOf(id), color: PALETTE[i % PALETTE.length], rows: by[id] }; });
  }
  function cycleChart(results, y, m, nameOf){
    var series = cycleData(results, y, m, nameOf);
    if(!series.length) return "<p class='dim small'>No finished drills in this month yet.</p>";
    var days = new Date(y, m + 1, 0).getDate();
    var W = 760, H = 270, L = 44, R = 16, T = 14, B = 30;
    var all = []; series.forEach(function(s){ s.rows.forEach(function(r){ all.push(num(r.payload.accuracy)); }); });
    var lo = Math.max(0, Math.floor((Math.min.apply(null, all) - 5) / 10) * 10);
    function X(d){ return L + (d - 1) / Math.max(1, days - 1) * (W - L - R); }
    function Y(v){ return T + (100 - v) / (100 - lo) * (H - T - B); }
    var s = "<svg viewBox='0 0 " + W + " " + H + "' width='100%' role='img' aria-label='Accuracy by drill across the month'>";
    for(var g = lo; g <= 100; g += (100 - lo) > 60 ? 20 : 10) s += "<line x1='" + L + "' x2='" + (W - R) + "' y1='" + Y(g) + "' y2='" + Y(g) + "' stroke='#262c38'/><text x='" + (L - 6) + "' y='" + (Y(g) + 4) + "' text-anchor='end'>" + g + "%</text>";
    var lines = "", dots = "";
    series.forEach(function(se){
      var d = "";
      se.rows.forEach(function(r, i){ var day = new Date(r.created_at).getDate(), v = num(r.payload.accuracy); d += (i ? "L" : "M") + X(day).toFixed(1) + "," + Y(v).toFixed(1);
        dots += "<circle cx='" + X(day) + "' cy='" + Y(v) + "' r='3.5' fill='" + se.color + "'><title>" + esc(se.name + " · " + new Date(r.created_at).toLocaleDateString() + " · " + v + "%") + "</title></circle>"; });
      lines += "<path d='" + d + "' fill='none' stroke='" + se.color + "' stroke-width='2.2' stroke-linejoin='round'/>";
    });
    var ticks = [1, 8, 15, 22, days].filter(function(v, i, a){ return a.indexOf(v) === i; });
    ticks.forEach(function(dd){ s += "<text x='" + X(dd) + "' y='" + (H - 8) + "' text-anchor='middle'>" + (m + 1) + "/" + dd + "</text>"; });
    s += lines + dots + "</svg>";
    s += "<div class='row small' style='gap:14px;margin-top:6px'>" + series.map(function(se){ return "<span><b style='color:" + se.color + "'>━</b> " + esc(se.name) + "</span>"; }).join("") + "</div>";
    return s;
  }
  function cycleTable(results, y, m, nameOf){
    var series = cycleData(results, y, m, nameOf); if(!series.length) return "";
    var h = "<div class='scroll'><table><thead><tr><th>Drill</th><th>Runs</th><th>First run</th><th>Latest run</th><th>Change</th></tr></thead><tbody>";
    series.forEach(function(se){
      var a = num(se.rows[0].payload.accuracy), b = num(se.rows[se.rows.length - 1].payload.accuracy), d = b - a;
      h += "<tr><td>" + esc(se.name) + "</td><td>" + se.rows.length + "</td><td>" + a + "%</td><td>" + b + "%</td><td style='color:" + (se.rows.length < 2 ? "inherit" : d >= 0 ? "#3ecf8e" : "#e8604c") + "'>" + (se.rows.length < 2 ? "–" : (d >= 0 ? "+" : "−") + Math.abs(d) + " pts") + "</td></tr>";
    });
    return h + "</tbody></table></div><p class='dim small' style='margin:6px 0 0'>Accuracy depends on the level, and levels move up and down, so a lower number after a level-up is normal.</p>";
  }
  function monthName(y, m){ return new Date(y, m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" }); }

  /* Month grid (Sunday first). cellFn(dateStr, dateObj) returns { cls: "...", html: "..." }. */
  function monthGrid(y, m, cellFn){
    var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), h = "<div class='cal' role='grid'>";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function(n){ h += "<div class='ch'>" + n + "</div>"; });
    for(var i = 0; i < first.getDay(); i++) h += "<div class='day out'></div>";
    for(var d = 1; d <= days; d++){
      var dt = new Date(y, m, d), k = C.dateStr(dt), c = cellFn(k, dt) || {};
      h += "<div class='day " + (c.cls || "") + "' data-k='" + k + "'><span class='dn'>" + d + "</span>" + (c.html || "") + "</div>";
    }
    return h + "</div>";
  }
  function addDays(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }

  window.BPNYCH = { monthGrid: monthGrid, addDays: addDays, BADGES: BADGES, badgeByKey: badgeByKey, kindLabel: kindLabel, dualChart: dualChart, cycleChart: cycleChart, cycleTable: cycleTable, monthName: monthName, monthRows: monthRows, fmtMs: fmtMs };
})();
