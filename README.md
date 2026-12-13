# Midtown Dispatch

Play: https://hellomarcog.github.io/midtown-dispatch/

A self-contained fixed-gear bike messenger game. **Living Streets / 14** opens directly in the city, with the rider standing beside the bike. Hold W to walk forward, mount, and pedal.

## Build 14

The playable neighborhood contains two city blocks and six intersections, with 40 motor vehicles, 80 pedestrians, and eight NPC cyclists. The courier can still ride the avenue or cut through the service lane on the way to The Meridian.

- Vehicles enter from perimeter roads when the lane has room. Vehicle type and driver temperament affect acceleration, braking, and following distance.
- Taxis pull into marked pickup bays. A delivery truck double-parks beside a curb car and resumes driving after unloading. Drivers can yield to let another car merge, and NPC cyclists can filter past a stopped queue.
- Pedestrians use marked crossings, vary their pace, pause on sidewalks, and wait for a traffic gap before selected midblock crossings.

## Build 13

- Vehicles queue at the stop line, yield to crossings, and clear the junction before the opposing approach enters.
- Sidewalk walkers use separate directions of travel and wait for WALK before entering cross streets.
- Cars pull in and out of two curbside bays when space allows. Rear lamps brighten under braking and while stopped, then dim as the car pulls away.
- Hold S or ↓ to brake, then walk the bike backward at a stop. The bike rises and pitches at curbs, and the rider recoils on pedestrian contact.
- The build evaluation reports stopped vehicles inside junctions, directional flow, and pedestrian stalls around the map.

## Build 12

Build 12 prioritizes sustained traffic and pedestrian activity on the existing street network. The automated simulation verifies both axes at W 41st through four complete signal cycles. Browser route playtesting is tracked in [PLAN.md](PLAN.md).

- Fixed a wrong-way cab that jammed W 41st. Sixth Avenue gets green sooner on the opening ride, and shorter signal cycles give both approaches more frequent chances to move.
- Spaced the starting traffic out and moved construction barriers to the curb to keep through lanes open. Box trucks continue straight at the showcase intersection. Cars wait for space and time to turn, and a turning vehicle holds only approaches that cross its remaining path.
- Pedestrians wait for vehicles to clear the crossing before stepping off the curb. Once someone enters, approaching traffic yields lane by lane until the pedestrian has passed.
- Drivers wait at the stop line until there is room for their full vehicle beyond the far crosswalk. This keeps a downstream queue from blocking the cross street.
- The city starts with 202 motor vehicles including parked vehicles, plus 24 cyclists and 320 pedestrians.

## Build 11

- From the free-ride start, ride straight toward W 41st and Sixth Avenue. A box truck in the adjacent lane can briefly screen the intersection. The pedestrian phase is timed to bring people into the crossing during the early approach.
- The bike-lane color gives way to a brighter zebra crossing, and a yellow **Corner News** canopy identifies the far side of the intersection.
- Slow for cyclists or pedestrians ahead. Continue straight to see the intersection open up, or turn left at W 41st to follow the delivery route.

## Build 10

- Quicker effort ramp and stronger launch; releasing W eases effort down while wheel-driven fixed-gear pedaling continues until the bike stops.
- Walk-and-mount opening animation with articulated limbs. Free city riding starts immediately; T starts the timed delivery.
- One-way local streets and avenue, with wider two-way streets and a four-lane two-way avenue. Route and merge rules respect direction.
- Most pedestrians use sidewalk corridors. Others use controlled crossings; a small group jaywalks midblock.
- 24 other cyclists with animated cranks, legs, and wheels, integrated into signals and collision checks.
- Compacts, sedans, SUVs, minivans, and box trucks with size-matched collision footprints.
- Sidewalk trees and planters, plus three construction sites with barriers and traffic yielding/merging.
- High graphics selected by default for modern computers; lower settings remain available in the menu.

Build 10 had 288 motor vehicles including parked vehicles, plus 24 cyclists and 320 pedestrians. Traffic uses simplified IDM following with custom path and footprint collision checks.

## Riding references

The [riding reference report](RIDING_REFERENCE_REPORT.md) ties the two source videos to street layout, traffic, rider motion, camera framing, and repeatable playtests.

## Controls

W pedal · A/D steer · S brake / walk back · Shift sprint · Space skid · E deliver.
V side view · P restart free ride · C center camera · R recover · T timed delivery · Escape pause.

## Run and test

Open the generated `index.html` in a WebGL-enabled browser. Players can launch it directly from disk.

Edit the HTML shell and game scripts in `src/`, then run `node build.cjs` to regenerate the single playable file. The build inlines the vendored Three.js and combines the source files in initialization order. Use `node build.cjs --check` to check that the playable file is current. Use `SIM_FIXTURES_ONLY=1 node tests/build10.cjs` for focused regression tests during iteration.

Run `node tests/build10.cjs` (or `node tests/collisions.cjs`). The harness loads the full application and real Three.js geometry with a stub DOM and renderer. It checks city startup, rider mechanics, queue recovery after the rider clears a lane, repeatable street state after retry, sidewalk placement, and NPC and fixture overlaps. From a fresh street reset, each complete signal cycle must have motor traffic passing through W 41st on both axes, completed pedestrian crossings at the junction, and continued motor movement across the city. `SIM_SECONDS` overrides the final city-test duration, which defaults to 256 simulated seconds (four signal cycles). Shorter runs validate only the complete cycles they contain.

The test does not measure GPU performance or replace visual playtesting. GitHub Pages deploys `main` from the repository root. The embedded Three.js MIT license is retained.

For each build, review the harness's **Build evaluation** after the regression results. It shows directional counts by cycle at each intersection and flags queued approaches with no departures, vehicles stopped in the intersection, and prolonged sidewalk stalls. Use the junction coordinates to reproduce the flagged cases on a browser ride. Record whether the player can read the signals and movement cues in [PLAN.md](PLAN.md).
