# Hyperframes Composition Brief: Ficha de Service

## Objective
Create a concise, polished product film for the Spanish-language service-history website. Show the customer flow from plate lookup to service details and the next contact action.

## Output
- Composition directory: `brag-output/composition/`
- Render: `brag-output/brag.mp4`
- Poster: `brag-output/brag.jpg`, selected from a settled hook/result frame and baked into frame 0.
- Format: landscape, 1920×1080, 30 fps.
- Duration: 20 seconds.

## Source material
- Project root: `D:/Programacion/lubricentro-web/lubricentro-web`
- Product name: Ficha de Service.
- Source UI: `src/views/cliente.js`, `src/security.js`, `src/styles.css`, `src/main.js`, and `src/config.js`.
- Exact product copy to show: “¿Cuándo te toca el próximo service?”, “Ingresá tu patente”, “Consultar”, “Escanear QR”, “Qué se hizo en el último service”, “Contactar para el próximo service”, and “Historial digital de tu vehículo”.
- Recreate the customer interface from source code. Do not start the app against its configured backend or read from Supabase.

## Privacy and factual grounding
- All plate, date, mileage, progress, oil, and filter values in the demo must be invented and visibly labeled “Datos de ejemplo”. Use plate `AB123CD` and an internally consistent fictional service record.
- Never use records from a database, `.env` values, real phone numbers, customer names, production URLs, or credentials.
- Do not include the workshop-only panel. Do not show placeholder sponsors.
- The WhatsApp CTA is configurable in the product: show the button text only, with no number or URL.
- Do not invent performance claims or feature copy.

## Creative direction
- Preset: polished.
- Direction: confident, workshop character, clear interface, restrained motion.
- Angle: a service history that follows the plate; enter or scan it, see the next-service state and history, then contact the shop.
- Hook: “¿Cuándo te toca el próximo service?” over the actual plate-search UI.
- Outro: “Ficha de Service” plus the site's real footer line, “Historial digital de tu vehículo”.
- Avoid generic SaaS language, abstract filler, rapid unreadable copy, unrelated redesign, and any data not grounded in project code.

## Visual identity
- Background `#0c0d0f`; surfaces `#16181c` and `#1d2025`.
- Main text `#f3f0e9`; accent `#ff6600`; positive state `#3ec27a`.
- Display font: Barlow Condensed. Body font: Inter Variable.
- Preserve the site's fine grid, dark panels, Argentine plate, status badge, and progress bar. Use restrained orange diagonals inspired by the existing header stripe.
- Show source UI directly or faithfully recreate its existing controls and copy; this is the centerpiece, not a generic dashboard.

## LOOK line
`1920×1080, 30 fps; ground #0c0d0f; panels #16181c / #1d2025; text #f3f0e9; accent #ff6600; positive #3ec27a; display Barlow Condensed 700; body Inter Variable 400/700; 140 px outer margins; 24 px panel radius; 44 px project grid at 2.5%; local radial glow at 17%; 5 px orange/charcoal header stripe. BANNED: generic glass panels, unrelated gradients, text under 28 px, invented performance claims, customer records, looping UI pulses, waveform graphics, and abstract particles.`

## Storyboard
Use `brag-plan.md` as the creative contract:
1. La pregunta — 3s — real client search UI and the headline.
2. Una patente — 4s — type fictional plate `AB123CD`, click “Consultar”; keep “Escanear QR” visible.
3. Estado a la vista — 4s — fictional, labeled result with “Próximo”, days remaining, and progress.
4. El último service — 4s — existing history labels with fictional details held long enough to read.
5. Próximo paso — 5s — configurable WhatsApp CTA text and real brand/footer line.

## Audio
- Music asset: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`.
- Mix: restrained warm business bed, around 0.28 volume, gentle fade-in and fade-out; no voiceover.
- Cue preset: `C:/Users/Franco/.codex/plugins/cache/brag/brag/0.6.0/skills/brag/assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json`; 109.96 BPM. Major reveal near 8.74s and CTA near 17.47s are optional cue targets. Preserve reading time over beat alignment.
- Beat grid may guide motion accents only; do not reveal readable lines at fast beat intervals.
- SFX: use the bundled SFX analysis guidance if available; choose at most a few quiet, low-risk UI accents that match the simulated typing, query, and CTA. Keep track indices separate from music.
- Audio-reactive motion: HyperFrames doctor confirmed FFmpeg and FFprobe are missing. If they remain unavailable, document this and omit audio-reactive animation rather than adding a generic waveform or particles.

## Hyperframes requirements
- Use the current Hyperframes composition contract and native motion/timing conventions; create the composition under `brag-output/composition/`.
- Run `npx hyperframes check` and resolve all errors before render.
- Render locally to `../brag.mp4`; capture the best settled poster to `../brag.jpg` and replace frame 0 with that poster while preserving duration, frame count, and audio.
- Keep all work local. Do not publish or use remote rendering.

## Environment note
The Hyperframes CLI is not present in the project dependencies or local executable search. The initial `npx --no-install hyperframes --version` lookup attempted the npm registry and failed with `ENOTFOUND`; the required CLI/skill documentation still needs to be made available before implementation and rendering.
