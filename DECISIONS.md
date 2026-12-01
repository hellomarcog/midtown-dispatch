# Midtown Dispatch decisions

Record approved decisions here with their rationale. When a decision changes, record the replacement and mark the earlier entry as superseded. Keep open tasks in [PLAN.md](PLAN.md).

## D001 — Build a proof-of-concept vertical slice

Focus on the fixed-gear courier experience. Prioritize mechanics, physics, and how riding and deliveries feel while establishing the game's style.

## D002 — Develop and play from one HTML file

Keep the game source and playable build in `index.html` throughout the vertical slice. It opens directly in a browser with no build step. The separate Node.js regression harness supports testing.

## D003 — Use primitives and low-fidelity visuals

Use simple geometric forms and make visual changes where they help players read the street, anticipate hazards, or understand rider motion. This keeps iteration focused on the mechanics and feel of the game.

## D004 — Use real riding footage as reference

Use fixed-gear riding footage from New York to ground the camera, traffic interactions, street scale, and rider animation. Start with ordinary Midtown rider POV and use side or rear footage for body position and cadence when available. The footage collection task is tracked in [PLAN.md](PLAN.md).
