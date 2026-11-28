/* Stand-in for the Supabase backend, used only by the browser tests (common.js uses window.BPNY_MOCK when it is set).
   One athlete (code ABCD-EFGH-JKMN) with one two-drill session today. Everything sent is kept in window.__mock. */
(function(){
  function day(d){ var z = function(n){ return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
  var today = day(new Date());
  var st = { signedIn: false, linked: false, submitted: [], redeemed: [] };
  var sess = { id: "sess-1", title: "Test session", note: null, session_date: today, done_steps: [], done: false,
    steps: [{ drill: "single-target-tracker", settings: { optLevel: "4" } }, { drill: "stop-and-go", settings: {} }] };
  window.__mock = st;
  window.BPNY_MOCK = {
    hasSession: async function(){ return st.signedIn; },
    signInAnon: async function(){ st.signedIn = true; },
    redeem: async function(code){
      st.redeemed.push(code);
      if(code.replace(/-/g, "") !== "ABCDEFGHJKMN") return { ok: false, reason: "invalid" };
      st.linked = true; return { ok: true, athlete_id: "ath-1", name: "Alex" };
    },
    profile: async function(){ return st.linked ? { athlete_id: "ath-1", name: "Alex" } : null; },
    assignments: async function(){ return []; },
    schedule: async function(){ return [JSON.parse(JSON.stringify(sess))]; },
    progress: async function(){ return { today: today, streak: { sched: 0, done: 0, pct: null }, total_done: 0, badges: [], rewards: {} }; },
    results: async function(){ return []; },
    recent: async function(){ return []; },
    submit: async function(o){
      st.submitted.push(JSON.parse(JSON.stringify(o)));
      if(sess.done_steps.indexOf(o.step) < 0) sess.done_steps.push(o.step);
      return { ok: true, id: "res-" + st.submitted.length, new_badges: [], streak: { sched: 1, done: 0, pct: 0 } };
    },
    signOut: async function(){ st.signedIn = false; st.linked = false; }
  };
  window.__BPNY_TICK = 20;      // shorten the countdown between drills
})();
