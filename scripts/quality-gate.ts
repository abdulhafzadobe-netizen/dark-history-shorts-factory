/**
 * Quality Gate: validates the video plan (Zod) and all referenced assets.
 * Exits non-zero on ANY failure so CI never starts a render with bad input.
 * Run assets first: npm run assets:test
 */
import {existsSync, readFileSync, statSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import sharp from 'sharp';
import {videoPlanSchema} from '../src/types/schema';
import {GLOBAL_STYLE} from '../src/config/globalStyle';

const ROOT = process.cwd();
const PUBLIC_DIR = resolve(ROOT, 'public');

function fail(sceneId: string | null, message: string): never {
  console.error(`QUALITY GATE FAILED${sceneId ? ` [scene: ${sceneId}]` : ''}: ${message}`);
  process.exit(1);
}

function isSafePublicPath(rel: string): boolean {
  // Must be a relative path inside public/, no traversal, no absolute paths.
  if (rel.startsWith('/') || rel.includes('..') || rel.includes('\\')) return false;
  const abs = resolve(PUBLIC_DIR, rel);
  return abs === PUBLIC_DIR || abs.startsWith(PUBLIC_DIR + sep);
}

async function checkAsset(sceneId: string, rel: string, kind: 'background' | 'foreground') {
  if (!isSafePublicPath(rel)) {
    fail(sceneId, `${kind} path "${rel}" is unsafe or escapes the public/ directory`);
  }
  const abs = join(PUBLIC_DIR, rel);
  if (!existsSync(abs)) {
    fail(sceneId, `${kind} asset missing: public/${rel} (run: npm run assets:test)`);
  }
  const size = statSync(abs).size;
  if (size === 0) fail(sceneId, `${kind} asset is empty (0 bytes): public/${rel}`);
  let meta: sharp.Metadata;
  try {
    meta = await sharp(abs).metadata();
  } catch {
    fail(sceneId, `${kind} asset is not a readable image: public/${rel}`);
  }
  if (!meta!.width || !meta!.height) {
    fail(sceneId, `${kind} asset has no dimensions: public/${rel}`);
  }
  if (kind === 'background') {
    if (meta!.width! < GLOBAL_STYLE.width || meta!.height! < GLOBAL_STYLE.height) {
      fail(
        sceneId,
        `background must be at least ${GLOBAL_STYLE.width}x${GLOBAL_STYLE.height}, got ${meta!.width}x${meta!.height}: public/${rel}`,
      );
    }
  }
  if (kind === 'foreground' && !meta!.hasAlpha) {
    fail(sceneId, `foreground must have transparency (alpha channel) for 2.5D parallax: public/${rel}`);
  }
  console.log(`  ok asset ${kind}: public/${rel} (${meta!.width}x${meta!.height}, ${size} bytes, alpha=${!!meta!.hasAlpha})`);
}

async function main() {
  const planPath = join(ROOT, 'src', 'data', 'mvp-video.json');
  if (!existsSync(planPath)) fail(null, 'src/data/mvp-video.json not found');

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(planPath, 'utf8'));
  } catch (e) {
    fail(null, `mvp-video.json is not valid JSON: ${(e as Error).message}`);
  }

  const parsed = videoPlanSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
    fail(null, 'video plan failed Zod validation');
  }

  const plan = parsed.data;
  console.log(`plan "${plan.title}": ${plan.totalFrames} frames, ${plan.scenes.length} scene(s)`);

  for (const scene of plan.scenes) {
    console.log(`checking scene ${scene.id} (${scene.type}, ${scene.durationFrames}f, camera=${scene.camera})`);
    if (scene.type === '3d_tactical_map') {
      const t = scene.tactical!;
      if (t.factionAUnits > 300 || t.factionBUnits > 300) {
        fail(scene.id, `unit counts must not exceed 300 per faction (A=${t.factionAUnits}, B=${t.factionBUnits})`);
      }
      if (t.clashFrame !== undefined && (t.clashFrame < 0 || t.clashFrame > scene.durationFrames)) {
        fail(scene.id, `clashFrame ${t.clashFrame} outside scene duration ${scene.durationFrames}`);
      }
    }
    if (scene.type === '2_5d_cinematic') {
      await checkAsset(scene.id, scene.cinematic!.background, 'background');
      await checkAsset(scene.id, scene.cinematic!.foreground, 'foreground');
    }
  }

  console.log('QUALITY GATE PASSED');
}

main().catch((err) => {
  console.error('QUALITY GATE FAILED:', err);
  process.exit(1);
});
