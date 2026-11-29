/* The drill catalogue: what the admin's workout builder and the athlete page know about each drill.
   BPNY_DRILLS: one entry per drill (id = file name without .html; "retired": true hides it from the builder).
   BPNY_OPTS: the settings the builder offers for each drill, as [selectId, label, defaultValue, [[value, text], ...]].
   Each selectId and value must exist in that drill's own start screen (tests/unit/catalogue.test.js checks this). */
window.BPNY_DRILLS = [
  {"id":"saccade-trainer","code":"V1","file":"saccade-trainer.html","name":"Saccade Trainer","family":"Vision training","trains":"Fast eye jumps (saccades), plus an optional cognitive layer","blurb":"A ring jumps across the screen and flashes a tiny arrow, colour, number or letter (or a mix). Report it. Add working memory, response inhibition or selective attention on top.","mins":"about 6 min"},
  {"id":"peripheral-trainer","code":"V2","file":"peripheral-trainer.html","name":"Peripheral Trainer","family":"Vision training","trains":"Peripheral awareness with the eyes held in the middle, plus an optional cognitive layer","blurb":"Hold your eyes on the middle while 1 to 6 items (dots, colours, numbers or letters) flash to the side one after another, with a central arrow that can come early or late. Report the arrow, then every item in order. Add memory, inhibition or selective attention on top.","mins":"about 6 min"},
  {"id":"saccade-sequence-memory","code":"V3","file":"saccade-sequence-memory.html","name":"Saccade Sequence Memory","family":"Vision training","trains":"Fast eye jumps (saccades) with working memory: remember a series of 1 to 7 symbols, then report them","blurb":"A ring jumps 1 to 7 times in a row and flashes an arrow, colour, number or letter (or a mix) at every landing. Then the answer test: report every symbol in order, or in reverse. Add response inhibition (red ring = decoy) or selective attention (ignore grey rings) on top.","mins":"about 8 min"},
  {"id":"baseline-battery","code":"B1","file":"baseline-battery.html","name":"Baseline Battery","family":"Baseline","trains":"Saccades, peripheral vision, object tracking, working memory, response inhibition, rule switching, sustained attention","blurb":"Seven tests for a starting point. Saccades, peripheral vision and object tracking use a staircase to find a threshold; the rest have fixed difficulty. Run it again later with the same setup to see change. Can run a single test too.","mins":"about 15 to 20 min (full)"},
  {"id":"single-target-tracker","code":"D1","file":"single-target-tracker.html","name":"Single-Target Tracker","family":"Tracker","trains":"Sustained and selective attention, visual tracking","blurb":"Follow one highlighted ball among six identical moving balls, then pick it. Speed goes up as you succeed.","mins":"about 5 min"},
  {"id":"two-target-tracker","code":"D8","file":"two-target-tracker.html","name":"Two-Target Tracker","family":"Tracker","trains":"Divided attention, visual tracking","blurb":"Follow two highlighted balls at once. Both must be found for a round to pass.","mins":"about 5 min"},
  {"id":"three-target-tracker","code":"D18","file":"three-target-tracker.html","name":"Three-Target Tracker","family":"Tracker","trains":"Divided attention, visual tracking","blurb":"Follow three highlighted balls among eight at once. All three must be found for a round to pass.","mins":"about 5 min"},
  {"id":"four-target-tracker","code":"D19","file":"four-target-tracker.html","name":"Four-Target Tracker","family":"Tracker","trains":"Divided attention, visual tracking","blurb":"Follow four highlighted balls among ten at once. All four must be found for a round to pass.","mins":"about 5 min"},
  {"id":"tracker-plus-memory","code":"D2","file":"tracker-plus-memory.html","name":"Tracker + Spoken 2-Back","family":"Tracker + memory","trains":"Divided attention, working memory (listening)","blurb":"Track one ball while a voice reads letters. Press when a letter matches the one N back.","mins":"about 5 min"},
  {"id":"two-target-tracker-nback","code":"D9","file":"two-target-tracker-nback.html","name":"Two-Target Tracker + Spoken 2-Back","family":"Tracker + memory","trains":"Divided attention, working memory (listening)","blurb":"The same, tracking two balls.","mins":"about 5 min"},
  {"id":"tracker-colour-memory","code":"D7","file":"tracker-colour-memory.html","name":"Tracker + Colour Memory","family":"Tracker + memory","trains":"Divided attention, visual working memory","blurb":"Track one ball while the other balls flash colours. Recall the colours afterwards.","mins":"about 5 min"},
  {"id":"two-target-tracker-colour-memory","code":"D10","file":"two-target-tracker-colour-memory.html","name":"Two-Target Tracker + Colour Memory","family":"Tracker + memory","trains":"Divided attention, visual working memory","blurb":"The same, tracking two balls.","mins":"about 5 min"},
  {"id":"tracker-colour-code","code":"D11","file":"tracker-colour-code.html","name":"Tracker + Colour Code","family":"Tracker + code (flexibility)","trains":"Divided attention, working memory, switching between codes","blurb":"Flashes show as numbers, letters or colours that each stand for a colour. Report the colours. The answer can be set to colours, numbers, letters or a mix, and is never the same type as what flashed.","mins":"about 5 min"},
  {"id":"two-target-tracker-colour-code","code":"D12","file":"two-target-tracker-colour-code.html","name":"Two-Target Tracker + Colour Code","family":"Tracker + code (flexibility)","trains":"Divided attention, working memory, switching between codes","blurb":"The same, tracking two balls. The answer can be set to colours, numbers, letters or a mix, and is never the same type as what flashed.","mins":"about 5 min"},
  {"id":"tracker-nback-colour-code","code":"D13","file":"tracker-nback-colour-code.html","name":"Tracker + Colour Code N-Back","family":"Tracker + code (flexibility)","trains":"Divided attention, working memory (listening), switching between codes","blurb":"A voice reads numbers, letters and colour names. Press when the colour behind it matches the one N back.","mins":"about 5 min"},
  {"id":"two-target-tracker-nback-colour-code","code":"D14","file":"two-target-tracker-nback-colour-code.html","name":"Two-Target Tracker + Colour Code N-Back","family":"Tracker + code (flexibility)","trains":"Divided attention, working memory (listening), switching between codes","blurb":"The same, tracking two balls.","mins":"about 5 min"},
  {"id":"stop-and-go","code":"D4","file":"stop-and-go.html","name":"Stop and Go","family":"Response inhibition","trains":"Response inhibition, reaction speed, peripheral awareness","blurb":"Press for the green circle, hold still for the red square. Later levels change shape mid-flash.","mins":"about 6 min"},
  {"id":"hockey-pass-or-hold","code":"D5","file":"hockey-pass-or-hold.html","name":"Half-Ice (flat, retired): Pass or Hold","family":"Hockey (half-ice)","trains":"Response inhibition and decisions in a hockey picture","blurb":"Pass when the lane is clear, hold when it is covered or a defender jumps in.","mins":"about 6 min","retired":true},
  {"id":"hockey-whos-open","code":"D3","file":"hockey-whos-open.html","name":"Half-Ice (flat, retired): Who's Open?","family":"Hockey (half-ice)","trains":"Reading the play, selective attention","blurb":"Freeze-frame of a play. Pick the teammate who is open for a pass.","mins":"about 4 min","retired":true},
  {"id":"hockey-remember-the-play","code":"D6","file":"hockey-remember-the-play.html","name":"Half-Ice (flat, retired): Remember the Play","family":"Hockey (half-ice)","trains":"Spatial working memory","blurb":"Study where everyone stopped, then mark where players were or who was closest to the net.","mins":"about 6 min","retired":true},
  {"id":"hockey-read-the-lane","code":"D15","file":"hockey-read-the-lane.html","name":"Half-Ice (flat, retired): Read the Lane","family":"Hockey (half-ice)","trains":"Anticipation: predicting where defenders will be, selective attention, visual working memory","blurb":"Defenders keep skating. Remember their arrows, then pick the teammate who is still open when the pass arrives.","mins":"about 6 min","retired":true},
  {"id":"hockey-puck-chase","code":"D16","file":"hockey-puck-chase.html","name":"Half-Ice (flat, retired): Puck Chase","family":"Hockey (half-ice)","trains":"Tracking, working memory, sustained attention","blurb":"Follow the puck through a chain of passes while everyone moves. The puck hides at higher levels. Optional N-back (1 to 7) with numbers, letters, shapes, colours or a mix.","mins":"about 6 min","retired":true},
  {"id":"hockey-numbers-game","code":"D17","file":"hockey-numbers-game.html","name":"Half-Ice (overhead): Numbers Game","family":"Hockey (half-ice)","trains":"Rapid scene reading, numerosity, spatial judgement","blurb":"Overhead view. A play flashes up briefly. Say who has the advantage in the marked zone.","mins":"about 5 min"},
  {"id":"hockey-pass-or-hold-3d","code":"D20","file":"hockey-pass-or-hold-3d.html","name":"Half-Ice 3D: Pass or Hold","family":"Hockey (3D view)","trains":"Response inhibition and decisions in a first-person hockey picture with set plays","blurb":"First-person view. Attackers run set plays against a marking defence. Pass to the ringed teammate when the lane opens, ideally into the dangerous spot, or hold. Optional second pass by the receiver.","mins":"about 8 min"},
  {"id":"hockey-whos-open-3d","code":"D21","file":"hockey-whos-open-3d.html","name":"Half-Ice 3D: Who's Open?","family":"Hockey (3D view)","trains":"Reading the play, anticipation, selective attention in a first-person hockey picture","blurb":"First-person view. Attackers run set plays. Pass to the teammate who will be open when the puck arrives; the most dangerous open spot scores the most. Optional second pass by the receiver.","mins":"about 7 min"},
  {"id":"hockey-remember-the-play-3d","code":"D22","file":"hockey-remember-the-play-3d.html","name":"Half-Ice 3D: Remember the Play","family":"Hockey (3D view)","trains":"Spatial working memory in a first-person hockey picture","blurb":"First-person view. Study where everyone stopped, then click the spot on the ice where a player was, or say who was closest to the net.","mins":"about 6 min"},
  {"id":"hockey-read-the-lane-3d","code":"D23","file":"hockey-read-the-lane-3d.html","name":"Half-Ice 3D: Read the Lane","family":"Hockey (3D view)","trains":"Anticipation in a first-person view: predicting where defenders will be, selective attention, visual working memory","blurb":"First-person view. Defenders keep skating. Remember their arrows, then pick the teammate who is still open when the pass arrives.","mins":"about 6 min"},
  {"id":"hockey-puck-chase-3d","code":"D24","file":"hockey-puck-chase-3d.html","name":"Half-Ice 3D: Puck Chase","family":"Hockey (3D view)","trains":"Tracking, working memory, sustained attention in a first-person view","blurb":"First-person view. Follow the puck through a chain of passes while everyone moves. The puck hides at higher levels.","mins":"about 6 min"},
  {"id":"hockey-numbers-game-3d","code":"D25","file":"hockey-numbers-game-3d.html","name":"Half-Ice 3D: Numbers Game","family":"Hockey (3D view)","trains":"Rapid scene reading, numerosity, spatial judgement in a first-person view","blurb":"First-person view. A play flashes up briefly. Say who has the advantage in the marked zone.","mins":"about 5 min"},
  {"id":"hockey-lead-the-target","code":"D26","file":"hockey-lead-the-target.html","name":"Half-Ice 3D: Lead the Target","family":"Hockey (3D view)","trains":"Motion anticipation, timing, depth judgement in a first-person view; optional go/no-go and which-puck thinking layers","blurb":"First-person view. A puck travels to a gold ring. Press the instant the puck reaches the ring. Levels add curved paths, bounces and a moving ring. Optional settings hide the puck, change its speed, shorten the viewing time or add a go/no-go rule.","mins":"about 6 min"},
  {"id":"move-colour-spots","code":"M1","file":"move-colour-spots.html","name":"Movement: Colour Spots (camera, trial)","family":"Movement (camera)","trains":"Reaction and decision speed with whole-body movement, response inhibition","blurb":"Stand on the centre spot; when a cue appears on the wall, move to the matching coloured spot on the floor. A camera measures when the athlete starts moving, when they arrive and which spot they reached. Needs a camera, a marked floor square and coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 6 min"},
  {"id":"move-sequence-run","code":"M2","file":"move-sequence-run.html","name":"Movement: Sequence Run (camera, trial)","family":"Movement (camera)","trains":"Working memory and sequencing with whole-body movement","blurb":"A series of 2 to 6 colours (or their number, letter or shape code) plays one at a time; on GO the athlete runs to the spots in that order, or backwards when told. Moving before GO ends the trial; each correct move counts. Needs a camera and a marked floor square with 4 coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 8 min"},
  {"id":"move-memory-match","code":"M3","file":"move-memory-match.html","name":"Movement: Memory Match (camera, trial)","family":"Movement (camera)","trains":"Working memory (N-back) and response inhibition with whole-body movement","blurb":"One cue per trial: if it matches the cue 1, 2 or 3 trials back, move to that spot; if not, stay still. Colours, then the number, letter and shape code. Needs a camera and a marked floor square with coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 7 min"},
  {"id":"move-rule-switch","code":"M4","file":"move-rule-switch.html","name":"Movement: Rule Switch (camera, trial)","family":"Movement (camera)","trains":"Rule switching, decoding and response inhibition with whole-body movement","blurb":"A colour or its code appears in a frame: white frame = go to its own spot, orange dashed frame = go to the opposite spot; a cross means stay still. Records the time cost of switching rules. Needs a camera and a marked floor square with coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 6 min"},
  {"id":"move-saccade-spots","code":"M5","file":"move-saccade-spots.html","name":"Movement: Saccade Spots (camera, trial)","family":"Movement (camera)","trains":"Fast eye jumps (saccades) answered with whole-body movement","blurb":"The Saccade Trainer (V1) answered by moving: a ring jumps on the wall and a symbol flashes inside it for a split second (arrow, colour, number or letter); run to the spot it stands for. Arrows point diagonally at their spot. Delay and flash times follow V1. Needs a camera and a marked floor square with coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 7 min"},
  {"id":"move-stop-and-go","code":"M6","file":"move-stop-and-go.html","name":"Movement: Stop and Go (camera, trial)","family":"Movement (camera)","trains":"Response inhibition and reaction speed with whole-body movement","blurb":"Stop and Go (D4) answered by moving: a green circle on the left or right means run to the front spot on that side; a red square means stay still. From level 4 some green circles turn red a split second after appearing, and the athlete must stop. Levels follow D4. Uses the two front spots. Needs a camera and a marked floor square. Trial version: checked with a simulated athlete only.","mins":"about 6 min"},
  {"id":"move-numbers-game","code":"M7","file":"move-numbers-game.html","name":"Movement: Numbers Game (camera, trial)","family":"Movement (camera)","trains":"Rapid scene reading (counting players) answered with whole-body movement","blurb":"The Numbers Game (D17 / D25) answered by moving: an overhead play flashes up. Levels 1-5: in the slot, more attackers, even or more defenders? Move to the labelled spot. Levels 6-10: which zone, left or right, has the bigger advantage? Move to that side. Players, look times and answer times follow D17. Needs a camera and a marked floor square with coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 6 min"},
  {"id":"move-peripheral-spots","code":"M8","file":"move-peripheral-spots.html","name":"Movement: Peripheral Spots (camera, trial)","family":"Movement (camera)","trains":"Peripheral vision with the eyes held in the centre (central call-out task), answered with whole-body movement","blurb":"Eyes stay on the centre, where symbols (numbers, letters or colours) change about once a second and are called out loud. A dot flashes briefly in a corner of the screen (too briefly to look at): run to that corner's spot. About 1 trial in 3 the centre freezes instead: run to the spot of the last centre symbol, which shows whether the eyes stayed in the middle. Needs a camera and a marked floor square with 4 coloured spots. Trial version: checked with a simulated athlete only.","mins":"about 6 min"}
];

window.BPNY_OPTS = {
  "saccade-trainer": [
    ["optLevel","Starting level","2",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","6",[["4","4 rounds"],["6","6 rounds"],["8","8 rounds"]]],
    ["optLayer","Cognitive layer","none",[["none","None (vision only)"],["mem","Working memory"],["inh","Response inhibition"],["att","Selective attention"],["mem+inh","Memory + inhibition"],["mem+att","Memory + attention"],["inh+att","Inhibition + attention"],["all","All three"]]],
    ["optMemN","Memory depth","1",[["1","1 back"],["2","2 back"]]],
    ["optStim","What flashes","arrow",[["arrow","Arrows"],["colour","Colours (red, blue, green, yellow)"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["combo","Combination: colours, numbers, letters"],["all","Combination plus arrows"]]],
    ["optFlash","How long the symbol shows","short",[["short","Gets shorter with level (about 117 ms to 50 ms)"],["fixed","Fixed at 120 ms (as before)"],["33","Manual: 33 ms"],["50","Manual: 50 ms"],["67","Manual: 67 ms"],["83","Manual: 83 ms"],["100","Manual: 100 ms"],["150","Manual: 150 ms"],["200","Manual: 200 ms"],["300","Manual: 300 ms"],["500","Manual: 500 ms"]]]
  ],
  "peripheral-trainer": [
    ["optLevel","Starting level","2",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","6",[["4","4 rounds"],["6","6 rounds"],["8","8 rounds"]]],
    ["optLayer","Cognitive layer","none",[["none","None (vision only)"],["mem","Working memory"],["inh","Response inhibition"],["att","Selective attention"],["mem+inh","Memory + inhibition"],["mem+att","Memory + attention"],["inh+att","Inhibition + attention"],["all","All three"]]],
    ["optMemN","Memory depth","1",[["1","1 back"],["2","2 back"]]],
    ["optItems","Items per trial","1",[["1","1 item"],["2","2 in a row"],["3","3 in a row"],["4","4 in a row"],["5","5 in a row"],["6","6 in a row"]]],
    ["optItemType","What flashes at the side","dot",[["dot","Gold dot (report the spot)"],["colour","Colours (red, blue, green, yellow)"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["combo","Combination: colours, numbers, letters"]]],
    ["optArrow","Central arrow timing","with",[["with","With the first item"],["mid","With a random item in the sequence"],["after","Delayed: after the last item"]]],
    ["optSpread","How far out the items appear","wide",[["wide","Varied: near the middle out to the screen edge"],["classic","Classic: three fixed distances"]]]
  ],
  "baseline-battery": [
    ["optTests","Tests to run","all",[["all","All seven"],["saccade","Saccades only"],["periph","Peripheral vision only"],["mot","Object tracking only"],["corsi","Working memory only"],["gng","Response inhibition only"],["switch","Rule switching only"],["pvt","Sustained attention only"]]],
    ["optLength","Version","full",[["full","Full"],["short","Short (fewer trials, less reliable)"]]],
    ["optMethod","Difficulty method","stair",[["stair","Staircase (finds each athlete's threshold)"],["fixed","Fixed difficulty (old method)"]]]
  ],
  "single-target-tracker": [
    ["optLevel","Starting speed level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "two-target-tracker": [
    ["optLevel","Starting speed level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "tracker-plus-memory": [
    ["optTrackLevel","Tracking start level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Memory start level","2",[["1","Level 1: 1-back, 3.0 s"],["2","Level 2: 2-back, 3.0 s"],["3","Level 3: 2-back, 2.5 s"],["4","Level 4: 2-back, 2.0 s"],["5","Level 5: 3-back, 3.0 s"],["6","Level 6: 3-back, 2.5 s"],["7","Level 7: 3-back, 2.0 s"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optDelivery","Letter delivery","voice",[["voice","Spoken only"],["both","Spoken + on screen"],["screen","On screen only"]]]
  ],
  "two-target-tracker-nback": [
    ["optTrackLevel","Tracking start level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Memory start level","2",[["1","Level 1: 1-back, 3.0 s"],["2","Level 2: 2-back, 3.0 s"],["3","Level 3: 2-back, 2.5 s"],["4","Level 4: 2-back, 2.0 s"],["5","Level 5: 3-back, 3.0 s"],["6","Level 6: 3-back, 2.5 s"],["7","Level 7: 3-back, 2.0 s"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optDelivery","Letter delivery","voice",[["voice","Spoken only"],["both","Spoken + on screen"],["screen","On screen only"]]]
  ],
  "tracker-colour-memory": [
    ["optTrackLevel","Starting tracking level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Starting colour level","2",[["1","Level 1: 1 flash, 4 colours"],["2","Level 2: 2 flashes, any order, 4 colours"],["3","Level 3: 2 flashes, in order, 5 colours"],["4","Level 4: 3 flashes, in order, 5 colours"],["5","Level 5: 3 flashes, in order, 6 colours"],["6","Level 6: 4 flashes, in order, 6 colours"],["7","Level 7: 5 flashes, last 3, in order, 6 colours"],["8","Level 8: 6 flashes, last 4, in order, 6 colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "two-target-tracker-colour-memory": [
    ["optTrackLevel","Starting tracking level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Starting colour level","2",[["1","Level 1: 1 flash, 4 colours"],["2","Level 2: 2 flashes, any order, 4 colours"],["3","Level 3: 2 flashes, in order, 5 colours"],["4","Level 4: 3 flashes, in order, 5 colours"],["5","Level 5: 3 flashes, in order, 6 colours"],["6","Level 6: 4 flashes, in order, 6 colours"],["7","Level 7: 5 flashes, last 3, in order, 6 colours"],["8","Level 8: 6 flashes, last 4, in order, 6 colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "tracker-colour-code": [
    ["optTrackLevel","Starting tracking level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Starting colour level","1",[["1","Level 1: 1 flash, numbers"],["2","Level 2: 2 flashes, any order, numbers"],["3","Level 3: 2 flashes, in order, numbers + letters"],["4","Level 4: 3 flashes, in order, numbers + letters"],["5","Level 5: 3 flashes, in order, numbers + letters + colours"],["6","Level 6: 4 flashes, in order, numbers + letters + colours"],["7","Level 7: 5 flashes, last 3, in order, numbers + letters + colours"],["8","Level 8: 6 flashes, last 4, in order, numbers + letters + colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optCode","Code","fixed",[["fixed","Fixed (same every round)"],["session","New random code each session"],["round","New random code every round (rule change)"]]],
    ["optShow","Code strip during rounds","show",[["show","Show"],["hide","Hide (shown only while getting ready)"]]],
    ["optForms","Flash type","follow",[["follow","Follow the level"],["num","Numbers only"],["let","Letters only"],["col","Colours only"],["mix","Numbers + letters + colours mixed"]]],
    ["optAnswer","Answer in","colour",[["colour","Colours"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["mixed","Mixed: a different type for each answer"]]]
  ],
  "two-target-tracker-colour-code": [
    ["optTrackLevel","Starting tracking level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Starting colour level","1",[["1","Level 1: 1 flash, numbers"],["2","Level 2: 2 flashes, any order, numbers"],["3","Level 3: 2 flashes, in order, numbers + letters"],["4","Level 4: 3 flashes, in order, numbers + letters"],["5","Level 5: 3 flashes, in order, numbers + letters + colours"],["6","Level 6: 4 flashes, in order, numbers + letters + colours"],["7","Level 7: 5 flashes, last 3, in order, numbers + letters + colours"],["8","Level 8: 6 flashes, last 4, in order, numbers + letters + colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optCode","Code","fixed",[["fixed","Fixed (same every round)"],["session","New random code each session"],["round","New random code every round (rule change)"]]],
    ["optShow","Code strip during rounds","show",[["show","Show"],["hide","Hide (shown only while getting ready)"]]],
    ["optForms","Flash type","follow",[["follow","Follow the level"],["num","Numbers only"],["let","Letters only"],["col","Colours only"],["mix","Numbers + letters + colours mixed"]]],
    ["optAnswer","Answer in","colour",[["colour","Colours"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["mixed","Mixed: a different type for each answer"]]]
  ],
  "tracker-nback-colour-code": [
    ["optTrackLevel","Tracking start level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Memory start level","1",[["1","Level 1: 1-back, 3.0 s, numbers"],["2","Level 2: 2-back, 3.0 s, numbers"],["3","Level 3: 2-back, 3.0 s, numbers + letters"],["4","Level 4: 2-back, 2.5 s, numbers + letters"],["5","Level 5: 2-back, 2.5 s, numbers + letters + colours"],["6","Level 6: 3-back, 3.0 s, numbers + letters + colours"],["7","Level 7: 3-back, 2.5 s, numbers + letters + colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optDelivery","Delivery","voice",[["voice","Spoken only"],["both","Spoken + on screen"],["screen","On screen only"]]],
    ["optCode","Code","fixed",[["fixed","Fixed (same every round)"],["session","New random code each session"],["round","New random code every round (rule change)"]]],
    ["optShow","Code strip during rounds","show",[["show","Show"],["hide","Hide (shown only while getting ready)"]]],
    ["optForms","Item type","follow",[["follow","Follow the level"],["num","Numbers only"],["let","Letters only"],["col","Colour names only"],["mix","Numbers + letters + colours mixed"]]]
  ],
  "two-target-tracker-nback-colour-code": [
    ["optTrackLevel","Tracking start level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optMemLevel","Memory start level","1",[["1","Level 1: 1-back, 3.0 s, numbers"],["2","Level 2: 2-back, 3.0 s, numbers"],["3","Level 3: 2-back, 3.0 s, numbers + letters"],["4","Level 4: 2-back, 2.5 s, numbers + letters"],["5","Level 5: 2-back, 2.5 s, numbers + letters + colours"],["6","Level 6: 3-back, 3.0 s, numbers + letters + colours"],["7","Level 7: 3-back, 2.5 s, numbers + letters + colours"]]],
    ["optBase","Baseline rounds per skill","1",[["1","1 each"],["2","2 each (steadier comparison)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]],
    ["optDelivery","Delivery","voice",[["voice","Spoken only"],["both","Spoken + on screen"],["screen","On screen only"]]],
    ["optCode","Code","fixed",[["fixed","Fixed (same every round)"],["session","New random code each session"],["round","New random code every round (rule change)"]]],
    ["optShow","Code strip during rounds","show",[["show","Show"],["hide","Hide (shown only while getting ready)"]]],
    ["optForms","Item type","follow",[["follow","Follow the level"],["num","Numbers only"],["let","Letters only"],["col","Colour names only"],["mix","Numbers + letters + colours mixed"]]]
  ],
  "stop-and-go": [
    ["optLevel","Starting level","1",[["1","Level 1: 30% STOP, 1.5 s window"],["2","Level 2: 25% STOP, 1.2 s window"],["3","Level 3: 20% STOP, 1.0 s window"],["4","Level 4: 25% STOP, 1.0 s window, changing shapes"],["5","Level 5: 20% STOP, 0.9 s window, changing shapes"],["6","Level 6: 20% STOP, 0.8 s window, changing shapes"],["7","Level 7: 15% STOP, 0.8 s window, changing shapes"],["8","Level 8: 15% STOP, 0.7 s window, changing shapes"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optPos","Where shapes appear","wide",[["wide","Around the screen (side vision)"],["center","Center only"]]],
    ["optTrials","Trials per round","40",[["30","30 (shorter)"],["40","40"]]]
  ],
  "hockey-pass-or-hold": [
    ["optLevel","Starting level","1",[["1","Level 1: 2 teammates, 2 defenders, 1.6 s"],["2","Level 2: 2 teammates, 2 defenders, 1.3 s"],["3","Level 3: 3 teammates, 3 defenders, 1.1 s"],["4","Level 4: 3 teammates, 3 defenders, 1.1 s, defender jumps in"],["5","Level 5: 3 teammates, 3 defenders, 1.0 s, defender jumps in"],["6","Level 6: 3 teammates, 3 defenders, 1.0 s, defender jumps in, read the lane"],["7","Level 7: 4 teammates, 3 defenders, 0.9 s, defender jumps in, read the lane"],["8","Level 8: 4 teammates, 4 defenders, 0.8 s, defender jumps in, read the lane"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optTrials","Plays per round","24",[["16","16 (shorter)"],["24","24"]]]
  ],
  "hockey-whos-open": [
    ["optLevel","Starting level","1",[["1","Level 1: 2 teammates, 1 defenders"],["2","Level 2: 2 teammates, 2 defenders"],["3","Level 3: 3 teammates, 2 defenders"],["4","Level 4: 3 teammates, 3 defenders"],["5","Level 5: 3 teammates, 3 defenders"],["6","Level 6: 4 teammates, 3 defenders"],["7","Level 7: 4 teammates, 4 defenders"],["8","Level 8: 4 teammates, 4 defenders"]]],
    ["optRounds","Rounds","10",[["8","8"],["10","10"],["12","12"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]],
    ["optShow","After each round","lanes",[["lanes","Show passing lanes"],["none","Only say right or wrong"]]]
  ],
  "hockey-remember-the-play": [
    ["optLevel","Starting level","1",[["1","Level 1: 2 players, 4.0 s to look"],["2","Level 2: 3 players, 4.0 s to look, 1 s delay"],["3","Level 3: 4 players, 3.5 s to look, 2 s delay"],["4","Level 4: 5 players, 3.0 s to look, 2 s delay"],["5","Level 5: 6 players, 3.0 s to look, 3 s delay"],["6","Level 6: 7 players, 2.5 s to look, 3 s delay, net question"],["7","Level 7: 8 players, 2.5 s to look, 4 s delay, net question"],["8","Level 8: 9 players, 2.0 s to look, 4 s delay, net question"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optTrials","Plays per round","10",[["8","8 (shorter)"],["10","10"],["12","12"]]]
  ],
  "hockey-read-the-lane": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]]
  ],
  "hockey-puck-chase": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]],
    ["optNback","Working memory (N-back)","0",[["0","Off"],["1","1-back"],["2","2-back"],["3","3-back"],["4","4-back"],["5","5-back"],["6","6-back"],["7","7-back"]]],
    ["optNbType","N-back symbols","number",[["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["shape","Shapes (circle, square, triangle, diamond)"],["colour","Colours (red, blue, green, yellow)"],["combo","Combination of all four kinds"]]]
  ],
  "hockey-numbers-game": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]]
  ],
  "three-target-tracker": [
    ["optLevel","Starting speed level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "four-target-tracker": [
    ["optLevel","Starting speed level","1",[["1","Level 1 (×1.00)"],["2","Level 2 (×1.25)"],["3","Level 3 (×1.56)"],["4","Level 4 (×1.95)"],["5","Level 5 (×2.44)"],["6","Level 6 (×3.05)"],["7","Level 7 (×3.81)"],["8","Level 8 (×4.77)"],["9","Level 9 (×5.96)"],["10","Level 10 (×7.45)"]]],
    ["optSeconds","Round length (testing option)","30",[["10","10 seconds"],["20","20 seconds"],["30","30 seconds"]]]
  ],
  "saccade-sequence-memory": [
    ["optLevel","Starting level","2",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","4",[["4","4 rounds"],["6","6 rounds"],["8","8 rounds"]]],
    ["optLayer","Extra layer","none",[["none","None (jumps + memory only)"],["inh","Response inhibition (red ring = decoy)"],["att","Selective attention (ignore grey rings)"],["inh+att","Inhibition + attention"]]],
    ["optStim","What flashes","arrow",[["arrow","Arrows"],["colour","Colours (red, blue, green, yellow)"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["combo","Combination: colours, numbers, letters"],["all","Combination plus arrows"]]],
    ["optSeries","Jumps in a series","auto",[["auto","Ladder: level sets it (1 to 7)"],["1","1 jump"],["2","2 jumps"],["3","3 jumps"],["4","4 jumps"],["5","5 jumps"],["6","6 jumps"],["7","7 jumps"]]],
    ["optOrder","Answer order","fwd",[["fwd","Same order"],["rev","Reverse (last one first)"]]]
  ],
  "hockey-pass-or-hold-3d": [
    ["optLevel","Starting level","1",[["1","Level 1: 3 teammates, 3 defenders, lane open 1.40 s, lane line"],["2","Level 2: 3 teammates, 3 defenders, lane open 1.20 s, lane line"],["3","Level 3: 3 teammates, 4 defenders, lane open 1.00 s, lane line, traps"],["4","Level 4: 4 teammates, 4 defenders, lane open 0.90 s, traps"],["5","Level 5: 4 teammates, 4 defenders, lane open 0.80 s, traps"],["6","Level 6: 4 teammates, 5 defenders, lane open 0.70 s, traps"],["7","Level 7: 4 teammates, 5 defenders, lane open 0.60 s, traps"],["8","Level 8: 4 teammates, 5 defenders, lane open 0.50 s, traps"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optTrials","Plays per round","24",[["16","16 (shorter)"],["24","24"]]],
    ["optSecond","Second pass by the receiver","0",[["0","Off"],["1","On"]]],
    ["optShot","Third layer: shot at the goal","0",[["0","Off"],["1","On (turns the second pass on)"]]],
    ["optSeq","Symbols to remember","auto",[["auto","Rises with level (1, then 2, 3, 4)"],["1","1"],["2","2 (in order)"],["3","3 (in order)"],["4","4 (in order)"]]],
    ["optCode","Symbol type","mix",[["mix","Mix of all"],["colour","Colours"],["number","Numbers"],["letter","Letters"],["shape","Shapes"]]],
    ["optMap","Goal corners show","auto",[["auto","Rises with level (exact, then coded, then mixed)"],["exact","The same symbol (exact)"],["rep","One different kind of symbol, all corners (coded)"],["mixed","A different kind in every corner (mixed code)"]]],
    ["optShotSec","Time to take the shot","5",[["3","3 s"],["4","4 s"],["5","5 s"],["6","6 s"],["8","8 s"],["10","10 s"],["15","15 s"]]]
  ],
  "hockey-whos-open-3d": [
    ["optLevel","Starting level","1",[["1","Level 1: 3 teammates, 3 defenders, lane open 1.40 s, lane line"],["2","Level 2: 3 teammates, 3 defenders, lane open 1.20 s, lane line"],["3","Level 3: 3 teammates, 4 defenders, lane open 1.00 s, lane line"],["4","Level 4: 4 teammates, 4 defenders, lane open 0.90 s"],["5","Level 5: 4 teammates, 4 defenders, lane open 0.80 s"],["6","Level 6: 4 teammates, 5 defenders, lane open 0.70 s"],["7","Level 7: 4 teammates, 5 defenders, lane open 0.60 s"],["8","Level 8: 4 teammates, 5 defenders, lane open 0.50 s"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optTrials","Plays per round","16",[["12","12 (shorter)"],["16","16"],["24","24"]]],
    ["optSecond","Second pass by the receiver","0",[["0","Off"],["1","On"]]],
    ["optShot","Third layer: shot at the goal","0",[["0","Off"],["1","On (turns the second pass on)"]]],
    ["optSeq","Symbols to remember","auto",[["auto","Rises with level (1, then 2, 3, 4)"],["1","1"],["2","2 (in order)"],["3","3 (in order)"],["4","4 (in order)"]]],
    ["optCode","Symbol type","mix",[["mix","Mix of all"],["colour","Colours"],["number","Numbers"],["letter","Letters"],["shape","Shapes"]]],
    ["optMap","Goal corners show","auto",[["auto","Rises with level (exact, then coded, then mixed)"],["exact","The same symbol (exact)"],["rep","One different kind of symbol, all corners (coded)"],["mixed","A different kind in every corner (mixed code)"]]],
    ["optShotSec","Time to take the shot","5",[["3","3 s"],["4","4 s"],["5","5 s"],["6","6 s"],["8","8 s"],["10","10 s"],["15","15 s"]]]
  ],
  "hockey-remember-the-play-3d": [
    ["optLevel","Starting level","1",[["1","Level 1: 2 players, 4.0 s to look"],["2","Level 2: 3 players, 4.0 s to look, 1 s delay"],["3","Level 3: 4 players, 3.5 s to look, 2 s delay"],["4","Level 4: 5 players, 3.0 s to look, 2 s delay"],["5","Level 5: 6 players, 3.0 s to look, 3 s delay"],["6","Level 6: 7 players, 2.5 s to look, 3 s delay, net question"],["7","Level 7: 8 players, 2.5 s to look, 4 s delay, net question"],["8","Level 8: 9 players, 2.0 s to look, 4 s delay, net question"]]],
    ["optRounds","Rounds","6",[["4","4"],["6","6"],["8","8"]]],
    ["optTrials","Plays per round","10",[["8","8 (shorter)"],["10","10"],["12","12"]]]
  ],
  "hockey-read-the-lane-3d": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]]
  ],
  "hockey-puck-chase-3d": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]]
  ],
  "hockey-numbers-game-3d": [
    ["optLevel","Starting level","3",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"],["9","Level 9"],["10","Level 10"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optTimer","Decision timer","off",[["off","Off (no rush)"],["on","On (gets shorter with level)"]]]
  ],
  "hockey-lead-the-target": [
    ["optLevel","Starting level","1",[["1","Level 1"],["2","Level 2"],["3","Level 3"],["4","Level 4"],["5","Level 5"],["6","Level 6"],["7","Level 7"],["8","Level 8"]]],
    ["optMode","Target","puck",[["puck","Coming toward you"],["across","Across the zone (wide view)"]]],
    ["optRounds","Rounds","12",[["10","10"],["12","12"],["14","14"]]],
    ["optHide","Hide the puck","0",[["0","Puck stays visible"],["0.3","Hidden for its last 0.3 s"],["0.6","Hidden for its last 0.6 s"],["0.9","Hidden for its last 0.9 s"],["1.2","Hidden for its last 1.2 s"]]],
    ["optSpd","Speed change on the way","0",[["0","Steady speed"],["0.25","Small (about 25%)"],["0.45","Large (about 45%)"]]],
    ["optRing","Ring","vis",[["vis","Always visible"],["brief","Shown for 1 s, then hidden"]]],
    ["optTol","Timing window","auto",[["auto","Set by level"],["250","±250 ms"],["200","±200 ms"],["150","±150 ms"],["100","±100 ms"]]],
    ["optSee","Viewing time","0",[["0","See the whole path"],["1.5","Puck appears for its last 1.5 s only"],["1","Puck appears for its last 1.0 s only"]]],
    ["optFar","Distance and size","near",[["near","Normal"],["far","Further away and smaller"]]],
    ["optCam","Camera","0",[["0","Steady view"],["0.08","Slow scanning"],["0.14","Wider scanning"]]],
    ["optRingPath","Moving ring (levels 7 and 8)","straight",[["straight","Straight path"],["curved","Curved path"]]],
    ["optGo","Thinking layer","off",[["off","None"],["colour","Go / no-go by puck colour"],["count","Go / no-go by direction changes"],["which","Which puck"]]]
  ],
  "move-colour-spots": [
    ["optLevel","Starting level","1",[["1","1 · colour stays on"],["2","2 · colour flashes 1 s"],["3","3 · colour word"],["4","4 · number code"],["5","5 · word in a clashing ink: go to the ink"],["6","6 · flash + stay-still cues"],["7","7 · clashing ink + stay-still"],["8","8 · clashing ink + stay-still, 0.6 s"]]],
    ["optTrials","Trials","16",[["12","12"],["16","16"],["20","20"],["24","24"]]],
    ["optSpots","Spots","4",[["4","4 spots"],["2","2 spots (front left / front right)"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-sequence-run": [
    ["optLevel","Starting level","1",[["1","1 · 2 colours"],["2","2 · 3 colours"],["3","3 · 3 colours, faster"],["4","4 · 4 colours"],["5","5 · 4, sometimes backwards"],["6","6 · 5, sometimes backwards"],["7","7 · 5, code symbols"],["8","8 · 6, code symbols"]]],
    ["optTrials","Trials","10",[["8","8"],["10","10"],["12","12"],["16","16"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-memory-match": [
    ["optLevel","Starting level","1",[["1","1 · 1-back, colours"],["2","2 · 1-back, faster"],["3","3 · 2-back, colours"],["4","4 · 2-back, numbers"],["5","5 · 2-back, mixed code"],["6","6 · 3-back, colours"],["7","7 · 3-back, mixed code"],["8","8 · 3-back, mixed, fast"]]],
    ["optTrials","Trials","20",[["16","16"],["20","20"],["24","24"],["30","30"]]],
    ["optSpots","Spots","4",[["4","4 spots"],["2","2 spots (front left / front right)"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-rule-switch": [
    ["optLevel","Starting level","1",[["1","1 · colours, white frame only"],["2","2 · colours, both rules"],["3","3 · numbers, both rules"],["4","4 · letters, both rules"],["5","5 · shapes, both rules"],["6","6 · mixed code"],["7","7 · mixed + stay-still"],["8","8 · mixed + stay-still, 0.7 s"]]],
    ["optTrials","Trials","16",[["12","12"],["16","16"],["20","20"],["24","24"]]],
    ["optSpots","Spots","4",[["4","4 spots"],["2","2 spots (front left / front right)"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-saccade-spots": [
    ["optLevel","Starting level","2",[["1","1 · symbol 650 ms after landing, shows 117 ms"],["2","2 · symbol 600 ms after landing, shows 110 ms"],["3","3 · symbol 550 ms after landing, shows 102 ms"],["4","4 · symbol 500 ms after landing, shows 95 ms"],["5","5 · symbol 450 ms after landing, shows 87 ms"],["6","6 · symbol 400 ms after landing, shows 80 ms"],["7","7 · symbol 350 ms after landing, shows 72 ms"],["8","8 · symbol 300 ms after landing, shows 65 ms"],["9","9 · symbol 260 ms after landing, shows 57 ms"],["10","10 · symbol 225 ms after landing, shows 50 ms"]]],
    ["optTrials","Trials","24",[["16","16"],["20","20"],["24","24"],["30","30"]]],
    ["optSpots","Spots","4",[["4","4 spots"],["2","2 spots (front left / front right)"]]],
    ["optStim","What flashes","arrow",[["arrow","Arrows (diagonal, point at the spot)"],["colour","Colours"],["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["mix","Mix of all four"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-stop-and-go": [
    ["optLevel","Starting level","1",[["1","1 · 70% go, 1.5 s window"],["2","2 · 75% go, 1.2 s window"],["3","3 · 80% go, 1 s window"],["4","4 · 75% go, 1 s window, 50% of stops start green (100 ms)"],["5","5 · 80% go, 0.9 s window, 50% of stops start green (100 ms)"],["6","6 · 80% go, 0.8 s window, 100% of stops start green (120 ms)"],["7","7 · 85% go, 0.8 s window, 100% of stops start green (150 ms)"],["8","8 · 85% go, 0.7 s window, 100% of stops start green (150 ms)"]]],
    ["optTrials","Trials","30",[["20","20"],["30","30"],["40","40"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-numbers-game": [
    ["optLevel","Starting level","1",[["1","1 · 4 v 3, 2.2 s look, slot"],["2","2 · 4 v 4, 1.9 s look, slot"],["3","3 · 5 v 4, 1.6 s look, slot"],["4","4 · 5 v 5, 1.4 s look, slot"],["5","5 · 5 v 5, 1.2 s look, slot"],["6","6 · 5 v 5, 1.5 s look, two zones"],["7","7 · 5 v 5, 1.25 s look, two zones"],["8","8 · 5 v 5, 1 s look, two zones"],["9","9 · 5 v 5, 0.8 s look, two zones"],["10","10 · 5 v 5, 0.6 s look, two zones"]]],
    ["optTrials","Trials","12",[["10","10"],["12","12"],["14","14"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ],
  "move-peripheral-spots": [
    ["optLevel","Starting level","1",[["1","1 · flash 45% out, 200 ms, centre every 1.0 s"],["2","2 · flash 55% out, 180 ms, centre every 0.95 s"],["3","3 · flash 65% out, 160 ms, centre every 0.9 s"],["4","4 · flash 75% out, 140 ms, centre every 0.85 s"],["5","5 · flash 85% out, 120 ms, centre every 0.8 s"],["6","6 · flash 85% out, 110 ms, centre every 0.75 s, grey decoy"],["7","7 · flash 90% out, 100 ms, centre every 0.7 s, grey decoy"],["8","8 · flash 90% out, 80 ms, centre every 0.6 s, grey decoy"]]],
    ["optTrials","Trials","20",[["16","16"],["20","20"],["24","24"],["30","30"]]],
    ["optCentre","Centre symbols to call out","number",[["number","Numbers (1 to 4)"],["letter","Letters (A to D)"],["colour","Colours"],["mix","Mix of all three"]]],
    ["optRadius","Spot size (radius)","0.5",[["0.4","0.4 m"],["0.5","0.5 m"],["0.6","0.6 m"]]],
    ["optSens","Start sensitivity","6",[["4","4% (most sensitive)"],["6","6%"],["8","8%"],["10","10%"],["12","12% (least sensitive)"]]],
    ["optInput","Input","camera",[["camera","Camera"],["demo","Demo: simulated athlete (no camera)"]]]
  ]
};
