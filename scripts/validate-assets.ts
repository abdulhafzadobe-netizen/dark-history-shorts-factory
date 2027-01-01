/**
 * Asset Validator for Dark History Shorts Factory
 * 
 * Validates the 3D asset library at public/library/ against the manifest and quality rules.
 * Run with:  npx tsx scripts/validate-assets.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_ROOT = path.join(ROOT, 'public');
const MANIFEST_PATH = path.join(PUBLIC_ROOT, 'library', 'manifests', 'assets.v1.json');

interface ManifestAsset {
  id: string;
  name: string;
  path: string;
  kind: string;
  era: string[];
  factionId: string;
  roles: string[];
  rigged: boolean;
  animations: string[];
  license: string;
  sourceUrl: string;
  attribution: string | null;
  polycount: number;
  fileSizeBytes: number;
  fileHashSha256: string;
  shotClasses: string[];
  suitableForMotion: boolean;
  status: string;
  historicalNotes?: string;
  previewUrl?: string;
}

interface Manifest {
  version: string;
  totalAssets: number;
  approved: number;
  needsReview: number;
  rejected: number;
  totalSizeBytes: number;
  totalSizeMB: string;
  assets: ManifestAsset[];
}

let failures = 0;
let checks = 0;

function check(name: string, passed: boolean, detail?: string): void {
  checks++;
  if (!passed) failures++;
  const status = passed ? 'PASS' : 'FAIL';
  console.log(`  [${status}] ${name}` + (detail ? ` — ${detail}` : ''));
}

function validateGlb(filePath: string): {
  valid: boolean;
  magic: string;
  version: number;
  hasJsonChunk: boolean;
  hasBinChunk: boolean;
  animations: string[];
  errors: string[];
} {
  const result = {
    valid: false,
    magic: '',
    version: 0,
    hasJsonChunk: false,
    hasBinChunk: false,
    animations: [] as string[],
    errors: [] as string[],
  };

  if (!fs.existsSync(filePath)) {
    result.errors.push('File does not exist');
    return result;
  }

  const buf = fs.readFileSync(filePath);
  if (buf.length < 20) {
    result.errors.push('File too small to be a valid GLB');
    return result;
  }

  result.magic = buf.slice(0, 4).toString('ascii');
  if (result.magic !== 'glTF') {
    result.errors.push(`Invalid magic: ${result.magic}`);
    return result;
  }

  result.version = buf.readUInt32LE(4);
  const declaredLength = buf.readUInt32LE(8);
  if (declaredLength !== buf.length) {
    result.errors.push(`Length mismatch: header ${declaredLength}, actual ${buf.length}`);
  }

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkLength = buf.readUInt32LE(offset);
    const chunkType = buf.slice(offset + 4, offset + 8).toString('ascii');
    if (chunkType === 'JSON') {
      result.hasJsonChunk = true;
      try {
        const json = JSON.parse(buf.slice(offset + 8, offset + 8 + chunkLength).toString('utf8'));
        if (json.animations && Array.isArray(json.animations)) {
          result.animations = json.animations.map((a: any) => a.name).filter(Boolean);
        }
      } catch (e) {
        result.errors.push(`JSON chunk parse error: ${(e as Error).message}`);
      }
    } else if (chunkType === 'BIN\\0') {
      result.hasBinChunk = true;
    }
    offset += 8 + chunkLength;
  }

  result.valid = result.magic === 'glTF' && result.hasJsonChunk && result.errors.length === 0;
  return result;
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function main(): void {
  console.log('=== Dark History Shorts Factory — Asset Validator ===\n');

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error(`FATAL: Manifest not found at ${MANIFEST_PATH}`);
    process.exit(1);
  }

  const manifest: Manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  console.log(`Manifest version: ${manifest.version}`);
  console.log(`Declared assets: ${manifest.totalAssets}`);
  console.log(`Approved: ${manifest.approved}, Needs review: ${manifest.needsReview}, Rejected: ${manifest.rejected}\n`);

  // --- 1. Manifest JSON validity ---
  console.log('1. Manifest structure');
  check('Manifest is valid JSON', true);
  check('Manifest has version field', typeof manifest.version === 'string');
  check('Manifest has totalAssets', typeof manifest.totalAssets === 'number');
  check('Manifest.assets is array', Array.isArray(manifest.assets));
  check('Declared totalAssets matches array length', manifest.totalAssets === manifest.assets.length);
  console.log('');

  // --- 2. Per-asset validation ---
  console.log('2. Per-asset validation');
  const ids = new Set<string>();
  const paths = new Set<string>();
  let approvedCount = 0;
  let riggedCount = 0;
  let staticCount = 0;
  let horseCount = 0;
  let soldierCount = 0;
  let archerCount = 0;
  let commanderCount = 0;
  let totalSize = 0;

  for (const asset of manifest.assets) {
    const filePath = path.join(PUBLIC_ROOT, asset.path);
    const fileExists = fs.existsSync(filePath);

    console.log(`\n  Asset: ${asset.id} (${asset.name})`);
    check('ID is unique', !ids.has(asset.id), ids.has(asset.id) ? `duplicate ID: ${asset.id}` : 'ok');
    ids.add(asset.id);

    check('Path is unique', !paths.has(asset.path), paths.has(asset.path) ? `duplicate path: ${asset.path}` : 'ok');
    paths.add(asset.path);

    check('Path is relative (no absolute)', !/^[A-Z]:\\|^\//.test(asset.path), asset.path);
    check('Path uses library/ prefix', asset.path.startsWith('library/'), asset.path);
    check('File exists on disk', fileExists, fileExists ? 'found' : 'MISSING');

    if (fileExists) {
      const stat = fs.statSync(filePath);
      const actualSize = stat.size;
      totalSize += actualSize;

      check('Extension is .glb', asset.path.toLowerCase().endsWith('.glb'), asset.path);
      check('File size > 0', actualSize > 0, `${actualSize} bytes`);
      check('File size matches manifest', actualSize === asset.fileSizeBytes,
        `manifest ${asset.fileSizeBytes}, actual ${actualSize}`);

      const glb = validateGlb(filePath);
      check('GLB magic is glTF', glb.magic === 'glTF', glb.magic);
      check('GLB has JSON chunk', glb.hasJsonChunk);
      check('GLB is valid', glb.valid, glb.errors.join('; '));

      const hash = sha256File(filePath);
      check('SHA-256 matches manifest', hash === asset.fileHashSha256,
        hash === asset.fileHashSha256 ? 'ok' : 'hash mismatch');

      // Rigged assets must have animations
      if (asset.rigged) {
        riggedCount++;
        check('Rigged asset has animations', glb.animations.length > 0, glb.animations.join(', ') || 'none');
        check('Declared animations present on disk',
          asset.animations.every((a: string) => glb.animations.includes(a)),
          `declared: ${asset.animations.join(',')}, found: ${glb.animations.join(',')}`);
      } else {
        staticCount++;
        check('Static asset has no animations', glb.animations.length === 0,
          glb.animations.length > 0 ? `unexpected: ${glb.animations.join(',')}` : 'ok');
      }

      // License
      check('License is CC0-1.0 or CC-BY-4.0',
        asset.license === 'CC0-1.0' || asset.license === 'CC-BY-4.0', asset.license);

      // Status
      check('Status is approved (not needs_review/rejected)', asset.status === 'approved', asset.status);
      if (asset.status === 'approved') approvedCount++;

      // Categorization counts
      if (asset.kind === 'horse') horseCount++;
      if (asset.kind === 'commander') commanderCount++;
      else if (asset.kind === 'archer') archerCount++;
      else if (asset.kind === 'character') {
        if (asset.roles.includes('commander')) commanderCount++;
        else if (asset.roles.includes('archer')) archerCount++;
        else soldierCount++;
      }
    } else {
      check('GLB magic is glTF', false, 'file missing');
      check('GLB has JSON chunk', false, 'file missing');
      check('GLB is valid', false, 'file missing');
      check('File size > 0', false, 'file missing');
      check('File size matches manifest', false, 'file missing');
      check('SHA-256 matches manifest', false, 'file missing');
    }
  }

  console.log('');

  // --- 3. Library-wide checks ---
  console.log('3. Library-wide checks');
  const allAssets = manifest.assets;
  check('No duplicate IDs', ids.size === allAssets.length);
  check('No duplicate file paths', paths.size === allAssets.length);
  check('No approved asset without file', allAssets.every((a) => {
    if (a.status === 'approved') {
      return fs.existsSync(path.join(PUBLIC_ROOT, a.path));
    }
    return true;
  }));
  check('No static asset used for motion (suitableForMotion matches rigged)',
    allAssets.every((a) => a.suitableForMotion === a.rigged));
  check('No absolute paths in manifest', allAssets.every((a) => !/^[A-Z]:\\|^\//.test(a.path)));
  check('Total asset count matches', allAssets.length === 39);
  console.log('');

  // --- 4. Summary ---
  console.log('4. Summary');
  console.log(`  Total assets:     ${allAssets.length}`);
  console.log(`  Approved:         ${approvedCount}`);
  console.log(`  Rigged:           ${riggedCount}`);
  console.log(`  Static:           ${staticCount}`);
  console.log(`  Horses:           ${horseCount}`);
  console.log(`  Soldiers:         ${soldierCount}`);
  console.log(`  Archers:          ${archerCount}`);
  console.log(`  Commanders:       ${commanderCount}`);
  console.log(`  Total size:       ${(totalSize / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  Total checks:     ${checks}`);
  console.log(`  Failures:         ${failures}`);
  console.log('');

  const reportPath = path.join(ROOT, 'reports', 'asset-library-validation.md');
  const reportLines: string[] = [];
  reportLines.push('# Asset Library Validation Report');
  reportLines.push('');
  reportLines.push(`Generated: ${new Date().toISOString()}`);
  reportLines.push(`Manifest: ${MANIFEST_PATH}`);
  reportLines.push('');
  reportLines.push('## Counts');
  reportLines.push(`- Total assets: ${allAssets.length}`);
  reportLines.push(`- Approved: ${approvedCount}`);
  reportLines.push(`- Rigged: ${riggedCount}`);
  reportLines.push(`- Static: ${staticCount}`);
  reportLines.push(`- Horses: ${horseCount}`);
  reportLines.push(`- Soldiers: ${soldierCount}`);
  reportLines.push(`- Archers: ${archerCount}`);
  reportLines.push(`- Commanders: ${commanderCount}`);
  reportLines.push(`- Total size: ${(totalSize / (1024 * 1024)).toFixed(2)} MB`);
  reportLines.push('');
  reportLines.push('## Validation Result');
  reportLines.push(`- Total checks: ${checks}`);
  reportLines.push(`- Failures: ${failures}`);
  reportLines.push(`- Status: ${failures === 0 ? 'PASSED' : 'FAILED'}`);
  reportLines.push('');
  reportLines.push('## Per-Asset Status');
  for (const a of allAssets) {
    const filePath = path.join(PUBLIC_ROOT, a.path);
    const exists = fs.existsSync(filePath);
    reportLines.push(`- ${a.id}: ${a.name} — ${a.license} — rigged=${a.rigged} — status=${a.status} — file=${exists ? 'OK' : 'MISSING'}`);
  }
  reportLines.push('');
  fs.writeFileSync(reportPath, reportLines.join('\n'));
  console.log(`Report written: ${reportPath}`);

  if (failures > 0) {
    console.error(`\nVALIDATION FAILED with ${failures} error(s).`);
    process.exit(1);
  } else {
    console.log('\nVALIDATION PASSED — all assets verified.');
  }
}

main();
