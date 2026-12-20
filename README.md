# Dark History Shorts Factory

**Identity:** Epic Cinematic Historical Battlefield Realism (`GLOBAL_STYLE` v1.1.0)
**Format:** 1080×1920 · 30 FPS · 9:16 vertical (YouTube Shorts / Reels / TikTok)

Remotion + React + TypeScript + Three.js (React Three Fiber) video factory.
This repo currently contains the **MVP core**: a 10-second (300-frame) test render
proving (1) a tactical Three.js scene with 300 low-poly units, and (2) a layered
cinematic 2.5D scene with parallax — rendered on GitHub Actions without a GPU.

## MVP video (`DarkHistoryMVP`, 300 frames / 10s @ 30fps)

| Scene | Frames | Type | Notes |
|---|---|---|---|
| 01 Tactical Map | 150 | `3d_tactical_map` | 150 vs 150 low-poly units, aerial-reveal camera, clash at frame 120 |
| 02 Cinematic 2.5D | 150 | `2_5d_cinematic` | Transparent foreground over backdrop, slow push-in + parallax |

All animation is a pure function of `useCurrentFrame()` — every frame is
reproducible (`TacticalMap3D` never uses `useFrame`/`Date.now()`).

## Run locally

```bash
npm ci                # reproducible install (versions pinned in package.json + lockfile)
npm run assets:test   # generate local test images (sharp, no external APIs)
npm run quality       # Zod video-plan + asset validation gate (blocks render on failure)
npm run typecheck     # tsc --noEmit
npm run build         # remotion bundle
npm run render:mvp    # render out/mvp-history-short-10s.mp4
npm run verify:render # ffprobe checks: 1080x1920, 30fps, ~10s, ~300 frames
npm test              # typecheck + assets + quality gate
```

Studio: `npx remotion studio src/index.ts`

## CI — GitHub Actions

`.github/workflows/render-mvp.yml` runs on push to `main` and on manual
`workflow_dispatch`: `npm ci` → generate assets → typecheck → quality gate →
bundle → `remotion render` (explicit entry + composition id, non-interactive) →
ffprobe verification → uploads artifact **`mvp-history-short-10s`**
(`mvp-history-short-10s.mp4`). The workflow fails if any step fails or the
output is missing/empty/invalid.

## Project structure

```
src/config/globalStyle.ts     GLOBAL_STYLE: identity, 1080x1920@30, safe zones, faction colours
src/types/schema.ts           Zod schemas (scene types, cameras, units, clash frame)
src/components/TacticalMap3D.tsx      Three.js tactical scene (@remotion/three + R3F)
src/components/CinematicScene25D.tsx  Layered 2.5D scene (transparent FG + BG, push-in)
src/data/mvp-video.json       Video plan: 2 scenes, 300 frames total
src/Composition.tsx           Series composition (plan validated with Zod)
scripts/generate-test-assets.ts     Local sharp-generated test images
scripts/quality-gate.ts       Blocks render on any plan/asset violation
scripts/verify-render.ts      ffprobe verification of the MP4 output
public/assets/sample/         Generated test assets (bg_test.webp, fg_test.png)
```

## Stack (pinned, mutually compatible)

Remotion 4.0.550 · React 19.3.1 · @react-three/fiber 9.8.2 · three 0.187.0 ·
TypeScript 5.9.3 · Zod 3.25.76 · sharp 0.34.5 · Node ≥ 20

## Status / measured results

✅ **MVP render verified on GitHub Actions** (run
[50609510392](https://github.com/abdulhafzadobe-netizen/dark-history-shorts-factory/actions/runs/50609510392), commit `2e8df8e`):

- `npm ci` · assets · typecheck · quality gate · bundle · render · ffprobe verify — all green
- Render step time: **22s** (22–37s across runs on the hosted runner)
- Output artifact `mvp-history-short-10s`: `mvp-history-short-10s.mp4`, **2,924,219 bytes**
- ffprobe: h264, **1080×1920**, **30/1 fps**, **300 frames**, **10.000s**
- Visual check (extracted frames): tactical scene shows 150 vs 150 units
  advancing from top/bottom and meeting at the gold clash ring at frame 120
  (no interpenetration, no flicker); 2.5D scene shows the transparent
  foreground silhouettes over the backdrop with a slow push-in. No GPU/WebGL
  errors — headless Chromium software rendering handled Three.js fine.

Fixes applied from the first CI attempt: the hosted runner image has no
`ffprobe`, so the workflow now installs `ffmpeg` before verification.
Tactical framing was iterated (portrait advance axis + clash meeting point).

Production features (AI imagery, voice/music, n8n orchestration, full FFmpeg
pipeline) are intentionally **out of scope** for this MVP core and come in
later phases.
