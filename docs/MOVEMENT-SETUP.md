# Movement (camera) drills: setup

For **Colour Spots**, **Sequence Run**, **Memory Match** and **Rule Switch**. All four use the same floor and the same setup, saved on the laptop, so you set up once per room.

> Trial drills: so far checked only with a simulated athlete and a test-pattern camera, not with a person in a real room. Treat every number below as a starting point to adjust.

## How answers are recorded

- The camera does **not** look at the cones or their colours. It finds the athlete's body (feet, ankles and hips) in each video frame using a pose-tracking model that runs on the laptop.
- The 4 corner clicks tell the app where the floor square is in the camera image, so it can turn "feet at this point in the picture" into "feet at this spot on the floor, in metres".
- The **app decides where each coloured spot is** (see the table below), and you put the cones there. The cone colours are only for the athlete.
- An answer is the spot the athlete's feet enter. For each trial the app saves when they started moving (hips leave their standing position by more than the start sensitivity), when they arrived, which spot, how far from its centre they stopped, and whether that was right. A "stay" trial is right if they don't move for the whole window.
- Video is never stored or uploaded. Only these numbers are saved, like every other drill's results.

## Equipment

- Laptop on a table facing the square, its camera seeing the whole square **and the athlete's feet** everywhere on it. Raising the laptop (a box or shelf) usually helps.
- Projector on the wall behind or above the laptop, so the athlete faces both. Mirror the laptop's screen to the projector.
- Tape for the 4 corners of a square (3 m recommended) and 5 flat disc cones or floor spots: red, blue, green, yellow, and one for the centre. Flat is better than tall: the camera works from the base.
- Light on the floor area. The tracking struggles in a dark room.

## Where the cones go

Facing the wall, the **front** is the edge nearer the wall and camera; left and right are the athlete's.

| Spot | Where | Code |
|---|---|---|
| Red | front left corner | 1 · A · circle |
| Blue | front right corner | 2 · B · square |
| Green | back left corner | 3 · C · triangle |
| Yellow | back right corner | 4 · D · diamond |
| Centre | middle of the square | where the athlete starts |

Each coloured cone goes **diagonally in from its corner**, at this distance from **both** edges:

| Spot size (radius) | Distance in from each edge |
|---|---|
| 0.4 m | 45 cm |
| 0.5 m (default) | 55 cm |
| 0.6 m | 65 cm |

The 2-spot version uses only red (front left) and blue (front right).

**Which sizes fit:** with a 3 m square every spot size works; 0.6 m spots leave only 12 cm between zones, so a lean can reach a spot. A 2.5 m square works with 0.4 m spots (38 cm clear) and only just with 0.5 m (9 cm). A 2 m square is too small for 0.5 m spots: the setup screen will refuse it.

## Setting up in the app (once per room)

1. Open a movement drill, choose **Input: Camera**, press **Start** and allow the camera.
2. Wait for "Click marker 1 of 4" (the first time, loading the tracking model can take 10–30 seconds).
3. Click the 4 corner tapes **at their base**, in this order as they appear on the camera image: **1** near left, **2** near right, **3** far right, **4** far left ("near" = closest to the camera).
4. Choose the square's side (3 m). The app draws the centre and the 4 spot circles on the camera image: check each circle sits on its cone, and move the cone if not.
5. Stand on each spot in turn and check the readings: **Athlete found** and **Feet visible** should be close to 100%, and **Floor position** should change as you move. If feet are lost, raise or move the laptop, or add light.
6. Press **Continue**. The floor is saved on this laptop for all four drills. Redo the clicks if the laptop, camera or tape moves.

Your separate Camera Setup Test page (its accuracy walk) is still the best way to measure how accurate the floor positions are in a room.

## During a session

The athlete stands still on the centre spot; the next cue starts by itself, so nobody needs the keyboard. Moving before a cue counts as a false start. Results save to the athlete's record at the end, like any other drill.

## Settings worth knowing

- **Start sensitivity** (default 6% of body length): how far the hips must move to count as a start. If starts are reported while the athlete stands still, raise it. A good value is about twice the stand-still wobble from the camera test (your first test measured 5.4%, which suggests about 11%).
- **Spot size**: bigger spots are easier to reach and more forgiving of tracking error.
- **Input: Demo** runs a simulated athlete, for trying a drill without a camera.

## Timing caution

Times are measured from when the cue is drawn. A projector shows it slightly later, by an amount that depends on the projector, so compare an athlete only with themselves on the same setup.
