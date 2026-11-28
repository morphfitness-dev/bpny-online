/* Stand-in backend for the admin page (browser tests only). One coach login, two athletes, a workout,
   a scheduled session and a few results, so every tab has something to draw. */
(function(){
  function day(off){ var d = new Date(); d.setDate(d.getDate() + (off || 0)); var z = function(n){ return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
  var st = { signedIn: false, calls: [] };
  var athletes = [
    { id: "ath-1", name: "Alex", group_label: "U12", parent_name: "Pat", consent_given: true, consent_date: day(-30), consent_note: null, active: true, code_made_at: new Date().toISOString(), created_at: new Date().toISOString() },
    { id: "ath-2", name: "Blake", group_label: "U12", parent_name: null, consent_given: false, consent_date: null, consent_note: null, active: true, code_made_at: null, created_at: new Date().toISOString() }
  ];
  var workouts = [{ id: "w-1", name: "Vision day", note: null, steps: [{ drill: "saccade-trainer", settings: { optLevel: "3" } }, { drill: "stop-and-go", settings: {} }], created_at: new Date().toISOString() }];
  var assignments = [{ id: "sess-1", athlete_id: "ath-1", title: "Vision day", steps: workouts[0].steps, note: null, start_date: null, due_date: null, active: true, session_date: day(0), created_at: new Date().toISOString() }];
  var results = [
    { id: "r-1", athlete_id: "ath-1", assignment_id: "sess-1", step: 0, drill: "saccade-trainer", payload: { level: 4, levelLabel: "Top level passed", accuracy: 78, accuracyLabel: "Correct %", extras: { endLevel: 5, rtMeanMs: 420, rtSdMs: 60, rtN: 30, rtKind: "answer" } }, meta: { hz: 60, screen: "1920x1080", win: "1280x720", sec: 300, settings: { optLevel: "3" } }, client_ts: new Date().toISOString(), created_at: new Date(Date.now() - 86400000).toISOString() },
    { id: "r-2", athlete_id: "ath-1", assignment_id: null, step: null, drill: "baseline-battery", payload: { level: 0, accuracy: null, metrics: [{ key: "sacc", test: "Saccades", label: "Threshold", unit: "ms", better: "lower", value: 120 }], extras: { method: "staircase", mode: "full" } }, meta: { hz: 60 }, client_ts: null, created_at: new Date().toISOString() }
  ];
  async function ok(name, v){ st.calls.push(name); return v; }
  window.__mock = st;
  window.BPNY_MOCK = {
    adminHasSession: async function(){ return st.signedIn; },
    hasSession: async function(){ return st.signedIn; },
    adminLogin: async function(email, pw){ if(pw !== "right-password") throw new Error("Invalid login credentials"); st.signedIn = true; },
    isAdmin: async function(){ return st.signedIn; },
    adminSignOut: async function(){ st.signedIn = false; },
    signOut: async function(){ st.signedIn = false; },
    listAthletes: function(){ return ok("listAthletes", athletes.slice()); },
    createAthlete: function(a){ var id = "ath-" + (athletes.length + 1); athletes.push({ id: id, name: a.name, group_label: a.group || null, consent_given: !!a.consent, active: true, created_at: new Date().toISOString() }); return ok("createAthlete", { id: id, code: "ABCD-EFGH-JKMN" }); },
    updateAthlete: function(){ return ok("updateAthlete"); },
    resetCode: function(id){ return ok("resetCode", { id: id, code: "MNPQ-RSTU-VWXY" }); },
    deleteAthlete: function(){ return ok("deleteAthlete"); },
    listAssignments: function(){ return ok("listAssignments", assignments.slice()); },
    deleteAssignments: function(){ return ok("deleteAssignments"); },
    listWorkouts: function(){ return ok("listWorkouts", workouts.slice()); },
    saveWorkout: function(){ return ok("saveWorkout"); },
    deleteWorkout: function(){ return ok("deleteWorkout"); },
    listRewards: function(){ return ok("listRewards", [{ badge_key: "s5", reward_text: "Sticker" }]); },
    setReward: function(){ return ok("setReward"); },
    listBadges: function(){ return ok("listBadges", [{ athlete_id: "ath-1", badge_key: "s5", earned_at: new Date().toISOString(), reward_given: false }]); },
    markReward: function(){ return ok("markReward"); },
    streaks: function(){ return ok("streaks", [{ athlete_id: "ath-1", streak: { sched: 4, done: 3, pct: 75 }, total_done: 6 }, { athlete_id: "ath-2", streak: { sched: 0, done: 0, pct: null }, total_done: 0 }]); },
    createAssignments: function(rows){ return ok("createAssignments", rows.map(function(r, i){ return Object.assign({ id: "new-" + i }, r); })); },
    updateAssignment: function(){ return ok("updateAssignment"); },
    deleteAssignment: function(){ return ok("deleteAssignment"); },
    listResults: function(){ return ok("listResults", results.slice()); },
    trialsInstalled: function(){ return ok("trialsInstalled", true); },
    resultTrials: function(){ return ok("resultTrials", {}); },
    deleteResult: function(){ return ok("deleteResult"); }
  };
})();
