Please add these four new drills to the master drill sheet, and record one correction to an existing drill (at the end). They were built in the BPNY Online app (GitHub: morphfitness-dev/bpny-online, file names below are in site/drills/). All four are a new family, "Movement (camera)": the athlete answers by moving to coloured spots on the floor, and a laptop camera measures the movement. Status for all four: trial version, tested only with a simulated athlete, not yet with a real athlete.

Shared setup for all four: a 3 m square taped on the floor with five flat spots. Red is front left, blue front right, green back left, yellow back right (front = the side nearer the wall and camera; left/right are the athlete's), and a centre start spot. The coloured spots sit 55 cm in from both edges for the default 0.5 m spot size. The laptop sits on a table facing the square, and the drill is projected on the wall. The code is the same as the 3D hockey drills: red = 1 = A = circle, blue = 2 = B = square, green = 3 = C = triangle, yellow = 4 = D = diamond. The camera tracks the feet and hips (MediaPipe pose tracking on the laptop; no video is saved). Each trial records start time (when the hips first move), arrival time, which spot was reached, and distance from the spot centre. Every drill has 8 levels: up after 3 or 4 correct out of 4 trials, down after 0 or 1, continuing from the last level next session. Settings in the workout builder for all four: starting level, number of trials, spot size (0.4 / 0.5 / 0.6 m), start sensitivity (4–12% of body length), and input (camera, or demo with a simulated athlete). Colour Spots, Memory Match and Rule Switch also offer 2 spots (front left and front right only) or 4.

1) Code M1, "Movement: Colour Spots" (move-colour-spots.html), about 6 min
- Trains: reaction and decision speed with whole-body movement; response inhibition.
- Description: The athlete stands on the centre spot. A cue appears on the wall and they move to the matching coloured spot as fast as possible. A white X over the cue means stay still.
- Levels: 1 colour stays on; 2 colour flashes 1 s; 3 colour word; 4 number code; 5 colour word printed in a clashing ink (go to the ink); 6 flash + stay-still cues; 7 clashing ink + stay-still; 8 clashing ink + stay-still, cue shown 0.6 s.
- Default: 16 trials. Results: correct moves %, top level, median start and arrival times, distance from spot centre, false starts, stay-still errors.

2) Code M2, "Movement: Sequence Run" (move-sequence-run.html), about 8 min
- Trains: working memory and sequencing with whole-body movement.
- Description: A series of 2 to 6 colours (or their number, letter or shape code) plays one at a time while the athlete stands still. On GO they run to the spots in that order, or in reverse when the series starts with BACKWARDS. Moving before GO ends the trial. Each correct move counts, so partly right runs still score. Similar logic to Saccade Sequence Memory and Remember the Play.
- Levels: 1 two colours; 2 three; 3 three, faster; 4 four; 5 four, sometimes backwards; 6 five, sometimes backwards; 7 five, code symbols; 8 six, code symbols.
- Default: 10 trials, 4 spots only. Results: whole runs correct %, moves correct, longest series correct, backwards runs correct.

3) Code M3, "Movement: Memory Match" (move-memory-match.html), about 7 min
- Trains: working memory (N-back) and response inhibition with whole-body movement.
- Description: One cue per trial. If it matches the cue 1, 2 or 3 trials back (shown at the top), move to that spot; if not, stay still. A number, letter or shape counts as its colour. The first N cues of a session are unscored warm-ups. Similar logic to the N-back drills.
- Levels: 1 1-back, colours; 2 1-back, faster; 3 2-back, colours; 4 2-back, numbers; 5 2-back, mixed code; 6 3-back, colours; 7 3-back, mixed code; 8 3-back, mixed, fast.
- Default: 20 trials. Results: correct decisions %, hits on matches, wrong spot on matches, false moves on non-matches.

4) Code M4, "Movement: Rule Switch" (move-rule-switch.html), about 6 min
- Trains: rule switching, decoding the colour code, and response inhibition with whole-body movement.
- Description: A colour or its code appears in a frame. White frame = go to that colour's spot. Orange dashed frame = go to the opposite spot, diagonally across the square (in the 2-spot version, the other side). From level 7 a white X means stay still. The rule can change on any trial.
- Levels: 1 colours, white frame only; 2 colours, both rules; 3 numbers; 4 letters; 5 shapes; 6 mixed code; 7 mixed + stay-still; 8 mixed + stay-still, cue shown 0.7 s.
- Default: 16 trials. Results: correct moves %, opposite-rule accuracy, switch cost (start time on trials right after the rule changes, minus start time on trials where it stayed the same).

Correction to an existing drill: D24 "Half-Ice 3D: Puck Chase" no longer offers "Working memory (N-back)" or "N-back symbols". The 3D drill never had N-back (the setting was silently ignored), so those options and the "Optional N-back" line in its description were removed. The flat D16 Puck Chase still has N-back.
