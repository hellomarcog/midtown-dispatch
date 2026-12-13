# Midtown Dispatch project plan

## Vertical slice

Midtown Dispatch is a proof of concept for the fixed-gear courier experience. Generate the standalone playable `index.html` from editable files in `src/`. Use simple geometric primitives and low-fidelity visuals to make streets, hazards, and rider motion readable. Spend iteration time on bike handling, physics, traffic interactions, and the style and feel of a delivery run.

## Playtest priorities

- [ ] **First delivery.** From a fresh launch, have a new player mount, start the timed job, find The Meridian, brake at the stage door, hand off the delivery, and retry. Check whether the Build 11 prompt and footer make the timed job easy to find from free ride.
- [ ] **Bike feel and road readability.** Ride through starts, braking, tight turns, and skid recovery. Check whether the chase camera shows the rider's line, traffic gaps, and nearby hazards early enough to react. Use the reference footage below to tune motion and timing where it helps.
- [ ] **Route choice and traffic.** Ride both the avenue and the service lane. Compare elapsed time, stops, difficult turns, and exposure to traffic. Watch key intersections and construction approaches long enough to spot persistent queues. Use the playtest to check whether both routes are understandable and viable, alongside the automated overlap and W 41st traffic checks.
- [ ] **Delivery rules and regression coverage.** Exercise timeout, recovery, a successful handoff, retry, and saved bests. Once scoring is agreed, add focused timed-delivery checks to the existing harness. Keep an interactive browser pass for ride feel, HUD readability, and performance.

## Decisions to revisit after playtesting

- [ ] **Opening flow.** Keep free ride as the default with a visible timed-delivery action, or make the delivery the starting path. Build 10 currently starts in free ride. Use the first-delivery playtest to see where new riders hesitate.
- [ ] **Scoring and recovery.** Decide whether crash and recovery penalties affect the deadline alone or also the displayed result and personal best. Build 10 subtracts time from the countdown and saves raw elapsed time. Crashes also affect the grade, while recovery does not.

Record the approved outcomes in [DECISIONS.md](DECISIONS.md).

## Build 11 intersection prototype

- [x] Prototype W 41st and Sixth Avenue using one existing moving box truck, a clearer zebra crossing, and the yellow Corner News canopy beyond the junction.
- [ ] Playtest the approach with normal controls. Note when the crossing becomes visible, which cues help the rider slow or change line, and whether the exit landmark is visible before checking the map.

## Build 12 traffic flow

Current priority: sustain changing vehicle gaps and pedestrian crossings over repeated signal cycles. Keep expansion secondary; see D005 in [DECISIONS.md](DECISIONS.md).

Retain the existing street network for this repair pass. A smaller map remains an option if sustained activity cannot be achieved within the current scope.

- [x] Correct the wrong-way cab at W 41st, let the opening avenue queue clear sooner, and give traffic enough room to move past work sites and turning cars.
- [x] Fix pedestrian and junction spillback deadlocks. Verify four complete signal cycles with motor flow on both axes, completed pedestrian crossings at W 41st, and no NPC overlaps.
- [x] Verify that retry restores the street state and a two-car queue recovers after the rider clears its lane.
- [ ] Ride the avenue and watch W 41st through repeated signal cycles. Check that queues clear in both directions and that open stretches still let riders plan their next move.

## Build 13 street behavior and rider feedback

The Build 12 ride found streets that opened with movement and later froze. Applying the expanded evaluation to Build 12 reproduced a 254-second stop inside the junction at x = −160, z = 0 and entire cycles with waiting vehicles but no departures on some approaches. Check activity around the map and over repeated cycles.

Build 13 preview verification passed `node tests/build10.cjs`. W 41st served both axes in each of four cycles, both parking bays completed pull-ins and pull-outs, and the simulation detected zero overlaps. Firefox verified braking, backward walking, and the curb rise.

- [ ] Fix the northbound and southbound queues on the western avenue. At x = −160 and z = −90, 0, and 90, the simulation recorded zero departures in both directions during cycles two through four despite queues waiting on green.
- [ ] Clear the sidewalk and crosswalk exit conflict near x = −144.45, z = 109.65. The evaluation flagged a walker yielding there for 250.5 seconds.

- [ ] Verify that vehicles use green, amber, and red in sequence, keep the intersection clear, and resume after cross traffic clears.
- [ ] Verify signaled pedestrian crossings and identify people who stop away from a crossing.
- [ ] Check pull-in and pull-out parking, and brake lights that communicate slowing, stopping, and moving off.
- [ ] Check that S / ↓ slows the bike, then lets the rider walk it backward. Check rear wheel and crank motion, the subtle rise onto the sidewalk, and the rider's reaction when brushing a person.
- [ ] Run the build evaluation and record what it flags. Use a browser ride to check how the street, braking, curb, and contact cues read from the chase camera.

## Build 14 two-block vertical slice

- [x] Verify four-cycle traffic flow at all six intersections, portal arrivals and departures, and recovery after lane blockages.
- [x] Observe taxi pull-ins, double-parked delivery stops, pedestrian-aware turns, and cyclists filtering past queues in simulation.
- [x] Check marked crossings, gap-based jaywalking, and sidewalk movement with brief curb pauses.
- [ ] Ride both courier approaches end to end. Firefox passed a staged service-lane ride and timed handoff at The Meridian. Check the W 42nd service-lane exit under traffic.
- [ ] Review the four-second crosswalk yield by vehicle 18 at Sixth Avenue and W 41st (x = 0, z = 90). The queue cleared and traffic continued. Watch for visible vehicle arrivals or departures from the playable edge and check how clearly taxi pickup dwells read.
- [ ] Add passenger boarding and evaluate a distinct low-speed approach for drivers who inch forward on green before turning.
- [ ] Add explicit imports and narrow module interfaces when a system needs a deeper refactor. The first split preserves the shared game runtime and checks that its generated HTML is current.

## Reference footage

The [riding reference report](RIDING_REFERENCE_REPORT.md) contains timestamped observations and four Build 14 playtest scenarios. Use it alongside the open checks below.

- [x] **Marco:** Share riding footage. [Clip 1](bike_example1.mp4) and [clip 2](bike_example2.mp4) provide a moving third-person reference for the game's chase view.
- [ ] **Marco, if available:** Share a short side or rear three-quarter clip of a fixed-gear rider starting, pedaling, turning, and slowing down. This angle helps show body position and weight transfer.
- [x] **Lead agent:** Sample both clips and review frame sequences around changing traffic gaps, rider line changes, and crossings.
- [ ] **Traffic and street layout:** In clip 2 around **0:08–0:15**, the rider moves through a tight group of vehicles, gains room at a broad crosswalk, then closes on the next group. Compare that rhythm with Build 10 by tracking queue length, gaps, and how quickly they change along one avenue. Compare relative speeds before tuning overall density.
- [ ] **Bike and rider:** In clip 1 around **0:47–0:54**, crossing cars draw close and the rider makes a pronounced lateral move. Compare the visible sequence of approach, steering, lean, and straightening with the same type of maneuver in Build 10. Use longer straight stretches to judge cadence and upper-body motion.
- [ ] **Chase camera:** Compare the same close passes and crossings in-game. Check whether the rider, the opening ahead, and traffic entering from the sides stay legible when the rider changes line. Tune follow distance and camera lag with a repeatable ride.

Use the footage for relative motion and visual timing. Absolute vehicle speeds, rider forces, and camera field of view require calibration before they can be inferred from the clips.
