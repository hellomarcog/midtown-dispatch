# Midtown Dispatch project plan

## Vertical slice

Midtown Dispatch is a proof of concept for the fixed-gear courier experience. Generate the standalone playable `index.html` from editable files in `src/`. Use simple geometric primitives and low-fidelity visuals to make streets, hazards, and rider motion readable. Spend iteration time on bike handling, physics, traffic interactions, and the style and feel of a delivery run.

## Current baseline

Build 14 is the two-block, six-intersection vertical slice with a roster of 40 motor vehicles, 80 pedestrians, and eight NPC cyclists. Its four-cycle simulation verified traffic on both axes at all six intersections, portal arrivals and departures, queue recovery, taxi pull-ins, delivery stops, pedestrian crossings, and cyclist filtering. It recorded zero overlaps and flagged a four-second crosswalk yield by vehicle 18 at Sixth and W 41st (x = 0, z = 90). The older western avenue and sidewalk stalls did not recur during that run. Firefox verified a staged service-lane ride and timed handoff. Full route rides remain open.

## Next playtests

Use the [riding reference report](RIDING_REFERENCE_REPORT.md) for timestamped evidence and the four reference scenarios.

- [ ] **First delivery and onboarding.** From a fresh launch, have a new rider mount, find the timed job from free ride, find The Meridian, brake at the stage door, hand off, and retry. Observe where they look for controls and when they consult the map. Check HUD readability and browser performance during the ride.
- [ ] **Avenue versus service lane.** Ride both routes end to end at the same traffic settings. Record elapsed time, stops, difficult turns, forced corrections, missed turns, and traffic exposure. At the W 42nd service-lane exit, check whether the rider can see and yield to crosstown traffic before entering the street.
- [ ] **W 41st cross-traffic approach.** Use clip 1 at **0:47–0:54**. Ride toward a crossing with a tall vehicle passing across it. Record when the rider first sees cross traffic, where they slow or change line, and whether Corner News and the exit stay visible. Check the four-second crosswalk yield flagged by the simulation.
- [ ] **Queue release into open road.** Use clip 2 at **0:07–0:16**. Track queue length, relative speeds, usable gaps, and how lanes release across successive signal cycles. Check whether the rider can see where a gap ends and reset their line before the next queue. Watch for prolonged waits at construction, loading, western avenue approaches, sidewalks, and crosswalk exits.
- [ ] **Lateral move in sun and shade.** Repeat a gentle line correction and a sharp avoidance move. Check front-wheel direction, lean, hip and shoulder movement, recovery to a straight line, chase framing, and brake light readability. Compare the order and timing with clip 1 at **0:47–0:54**.
- [ ] **Rider and street feedback.** Exercise launch, braking, tight turns, skids and recovery, S / ↓ braking and backward walking, curb transitions, and pedestrian contact. Check wheel–crank coupling and whether the chase view makes the impact, curb rise, and recovery cues readable.
- [ ] **Delivery rules and regression coverage.** Exercise timeout, rider recovery, handoff, retry, and personal-best persistence. Add focused tests once the scoring and recovery decision below is settled.

## Design follow-ups from the riding report

Use the playtests to decide which tuning changes to keep.

### City and route readability

- [ ] Give loading, retail, and quieter frontages distinct curbside roles. Use planters, bollards, construction, storefronts, and signage to show where a line narrows and where the rider has room to prepare.
- [ ] Keep the avenue’s building scale with simple repeated façades. Save distinctive shapes and contrast for turns, crossings, and the stage door. Check that the stop bar, people waiting, possible conflicts, and room to straighten on the exit are readable in sequence.
- [ ] Preserve distinct route costs. Compare the avenue’s sightlines and room to maneuver with the quieter service lane and its tighter W 42nd exit. Check that slowing, waiting, and taking a wider line remain viable on timed jobs.

### Traffic, curb activity, and crossings

- [ ] Tune lane-by-lane queue release and following gaps using the reference ride. Check the entrance, usable width, and exit of a filtering line. Use brake lights, wheels turning, and vehicles starting to roll to show when the line may close.
- [ ] Add passenger boarding at taxi pickup stops. Telegraph pull-in, dwell, and departure, and check whether a waiting passenger and a visible merge check make the taxi’s intent clear.
- [ ] Prototype a distinct low-speed inch-forward approach for selected drivers on green before turning. Check that the rider can read the difference between preparation and commitment and that crosswalks and the intersection stay clear.
- [ ] Check sightlines beside buses and double-parked trucks. Preserve a visible safer line or a place to wait. Verify that pedestrian and cyclist approach cues give a rider time to react when the sightline allows.
- [ ] Watch the perimeter from a normal ride for visible vehicle appearances and disappearances. Check whether NPC activity near the playable edge reads as traffic arriving from the surrounding city.

### Rider, camera, and sensory cues

- [ ] Tune small filtering corrections and stronger avoidance moves separately. Keep hands planted, allow the elbows to absorb movement, and check that lean, hip and shoulder motion, and straightening stay legible. Use the stationary bike shot in clip 2 for the rig’s proportions and silhouette.
- [ ] Tune chase follow distance, lag, and straight-line look-ahead using the same maneuvers. Keep the rider, the far end of the opening, and traffic entering from the sides in view while allowing the rider to move across the frame.
- [ ] Evaluate paint, covers, seams, curb cuts, and shadows as motion and depth cues. Verify front-then-rear wheel elevation where the surface rises. Check rider silhouette, curbs, crossing markings, and brake lights in sun and shade.
- [ ] Test directional traffic audio alongside close-passing vehicle sound, chain, and tire sound. Check whether players can locate the side of an approaching vehicle during a ride.

## Decisions and technical follow-ups

- [ ] **Opening flow.** Decide whether free ride stays the default with a visible timed-delivery action or the player starts directly on a job. Use first-delivery observations.
- [ ] **Scoring and recovery.** Decide how crashes and recovery affect the deadline, displayed result, grade, and personal best. Check whether the timed game rewards reading gaps early and leaves room for a safe delay.
- [ ] **Source boundaries.** Add explicit imports and narrow interfaces as individual systems need a deeper refactor. The current source split shares one runtime and produces a standalone HTML file.
- [ ] **Optional reference footage.** If available, capture a short side or rear three-quarter clip of a fixed-gear rider starting, pedaling, turning, and slowing to help evaluate cadence, posture, and weight transfer.

Record approved decisions in [DECISIONS.md](DECISIONS.md). Use the footage for relative motion and visual timing. Absolute speed, rider forces, grip, and field of view require calibration.

## Previous builds

### Build 11 intersection prototype

- [x] Prototype W 41st and Sixth Avenue using one existing moving box truck, a clearer zebra crossing, and the yellow Corner News canopy beyond the junction.

### Build 12 traffic flow

Build 12 prioritized changing vehicle gaps and recurring pedestrian crossings on the original map. See D005 in [DECISIONS.md](DECISIONS.md).

- [x] Correct the wrong-way cab at W 41st, let the opening avenue queue clear sooner, and give traffic enough room to move past work sites and turning cars.
- [x] Fix pedestrian and junction spillback deadlocks. Verify four complete signal cycles with motor flow on both axes, completed pedestrian crossings at W 41st, and no NPC overlaps.
- [x] Verify that retry restores the street state and a two-car queue recovers after the rider clears its lane.

### Build 13 street behavior and rider feedback

The Build 12 ride found streets that opened with movement and later froze. Applying the expanded evaluation to Build 12 reproduced a 254-second stop inside the junction at x = −160, z = 0 and entire cycles with waiting vehicles but no departures on some approaches. Check activity around the map and over repeated cycles.

Build 13 preview verification passed `node tests/build10.cjs`. W 41st served both axes in each of four cycles, both parking bays completed pull-ins and pull-outs, and the simulation detected zero overlaps. Firefox verified braking, backward walking, and the curb rise.

- **Western avenue stall.** At x = −160 and z = −90, 0, and 90, the simulation recorded zero departures in both directions during cycles two through four despite queues waiting on green.
- **Sidewalk stall near x = −144.45, z = 109.65.** The evaluation flagged a walker yielding there for 250.5 seconds.
