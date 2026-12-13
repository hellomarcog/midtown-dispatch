# Midtown Dispatch decisions

Record approved decisions here with their rationale. When a decision changes, record the replacement and mark the earlier entry as superseded. Keep open tasks in [PLAN.md](PLAN.md).

## D001 — Build a proof-of-concept vertical slice

Focus on the fixed-gear courier experience. Prioritize mechanics, physics, and how riding and deliveries feel while establishing the game's style.

## D002 — Develop and play from one HTML file (superseded by D009)

Keep the game source and playable build in `index.html` throughout the vertical slice. It opens directly in a browser with no build step. The separate Node.js regression harness supports testing.

## D003 — Use primitives and low-fidelity visuals

Use simple geometric forms and make visual changes where they help players read the street, anticipate hazards, or understand rider motion. This keeps iteration focused on the mechanics and feel of the game.

## D004 — Use real riding footage as reference

Use fixed-gear riding footage from New York to ground the camera, traffic interactions, street scale, and rider animation. Start with ordinary Midtown rider POV and use side or rear footage for body position and cadence when available. See the [riding reference report](RIDING_REFERENCE_REPORT.md) for clip observations and playtest scenarios, and [PLAN.md](PLAN.md) for footage collection.

## D005 — Prioritize sustained street activity

Traffic and pedestrians are central to the courier challenge: queues must release, gaps must change, and crossings must remain active beyond the opening minute. Prioritize proving that behavior over expanding the city. A smaller playable area is acceptable if needed to achieve it; reducing the map is not itself the acceptance criterion. Validate repeated signal cycles and recovery after the rider clears a blocked lane, alongside collision safety and browser playtesting.

## D006 — Evaluate each build in simulation and on a ride

Build 12 passed the W 41st tests and still felt frozen to the player elsewhere. Review traffic by intersection, direction, and cycle, and check where vehicles and pedestrians spend time stopped. Record actionable findings with the build. Use a normal browser ride to check cues and behavior the harness cannot judge, including whether riders can anticipate gaps, braking, and crossings.

## D007 — Use the brake control to walk the bike back

S and ↓ brake a rolling bike. Holding the control at a stop lets the rider put both feet down and walk it backward at low speed to make room. Keep the rear wheel and cranks coupled in both rolling directions.

## D008 — Concentrate the vertical slice on two blocks

Use the three cross streets and two avenues to create six intersections and keep two delivery approaches. Budget 40 motor vehicles, 80 pedestrians, and eight NPC cyclists. Feed traffic through perimeter entrances so fewer vehicles can produce changing gaps, queues, and curbside encounters.

## D009 — Generate a standalone game from focused source files

Keep editable game code in `src/` and vendor Three.js separately. The dependency-free Node build combines the files into one playable `index.html`. The first split keeps an ordered shared runtime so the game can still open directly from disk while specialists edit separate source files. Supersedes D002.
