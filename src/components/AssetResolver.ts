/**
 * AssetResolver — Dark History Shorts Factory
 * 
 * Selects 3D assets from the manifest based on era, faction, role, rigging, animation,
 * and shot class. Never falls back to a different civilization. Returns clear errors
 * when no matching asset exists.
 * 
 * Browser-compatible: loads the manifest via fetch() from the public directory.
 */

export interface AssetSelectionQuery {
  era?: string;
  factionId?: string;
  role?: 'infantry' | 'archer' | 'commander' | 'horse' | 'mount' | 'gladiator' | 'hoplite' | 'peltast' | 'centurion' | 'samurai';
  rigged?: boolean;
  animation?: string;        // e.g. 'walk', 'gallop'
  shotSize?: 'medium' | 'wide';
  kind?: 'character' | 'horse' | 'commander' | 'archer';
}

export interface AssetSelectionResult {
  asset: ManifestAsset | null;
  localPath: string;   // path relative to public/ for staticFile()
  error?: string;
}

export interface ManifestAsset {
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
  fileSizeBytes: number;
  shotClasses: string[];
  suitableForMotion: boolean;
  status: string;
}

const MANIFEST_PATH = '/library/manifests/assets.v1.json';

let manifestCache: ManifestAsset[] | null = null;
let manifestPromise: Promise<ManifestAsset[]> | null = null;

async function loadManifest(manifestUrl: string): Promise<ManifestAsset[]> {
  if (manifestCache) return manifestCache;
  if (manifestPromise) return manifestPromise;

  manifestPromise = (async () => {
    const res = await fetch(manifestUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch manifest: ${res.status} ${res.statusText}`);
    }
    const raw = await res.json();
    manifestCache = raw.assets as ManifestAsset[];
    return manifestCache;
  })();

  return manifestPromise;
}

function matchAsset(asset: ManifestAsset, q: AssetSelectionQuery): boolean {
  if (asset.status !== 'approved') return false;

  if (q.era && !asset.era.includes(q.era)) return false;
  if (q.factionId && asset.factionId !== q.factionId && asset.factionId !== 'none') return false;
  if (q.kind && asset.kind !== q.kind) return false;

  if (q.role && !asset.roles.includes(q.role)) return false;

  if (q.rigged !== undefined && asset.rigged !== q.rigged) return false;

  // Animation: asset must have the requested animation clip (case-insensitive)
  if (q.animation) {
    const animLower = asset.animations.map(a => a.toLowerCase());
    if (!animLower.includes(q.animation.toLowerCase())) return false;
  }

  // Shot class: asset must support the requested shot size
  if (q.shotSize && !asset.shotClasses.includes(q.shotSize)) return false;

  // A rigged asset required for motion must have animations
  if (q.rigged === true && asset.animations.length === 0) return false;

  return true;
}

/**
 * Resolve a single asset matching the query.
 * Throws a clear error if no matching asset exists (never falls back to another civilization).
 */
export async function resolveAsset(
  q: AssetSelectionQuery,
  manifestUrl: string = MANIFEST_PATH,
): Promise<AssetSelectionResult> {
  const assets = await loadManifest(manifestUrl);
  const matches = assets.filter(a => matchAsset(a, q));

  if (matches.length === 0) {
    const detail = JSON.stringify(q);
    return {
      error: `No approved asset matches query: ${detail}. No fallback to another civilization is performed.`,
      asset: null,
      localPath: '',
    };
  }

  // Prefer rigged when motion is requested, otherwise first match
  const preferred = q.rigged === true
    ? matches.find(m => m.rigged) || matches[0]
    : matches[0];

  return {
    asset: preferred,
    localPath: preferred.path, // e.g. "library/characters/static-cc0/roman/roman-legionary-soldier.glb"
  };
}

/**
 * Resolve multiple assets (e.g. for populating a formation).
 * Returns all matches; empty array if none.
 */
export async function resolveAssets(
  q: AssetSelectionQuery,
  manifestUrl: string = MANIFEST_PATH,
): Promise<{ assets: ManifestAsset[]; error?: string }> {
  const assets = await loadManifest(manifestUrl);
  const matches = assets.filter(a => matchAsset(a, q));
  if (matches.length === 0) {
    return {
      assets: [],
      error: `No approved assets match query: ${JSON.stringify(q)}`,
    };
  }
  return { assets: matches };
}

/**
 * List all available factions in the manifest.
 */
export async function listFactions(manifestUrl: string = MANIFEST_PATH): Promise<string[]> {
  const assets = await loadManifest(manifestUrl);
  return [...new Set(assets.map(a => a.factionId).filter(Boolean))].sort();
}

/**
 * List all available eras in the manifest.
 */
export async function listEras(manifestUrl: string = MANIFEST_PATH): Promise<string[]> {
  const assets = await loadManifest(manifestUrl);
  return [...new Set(assets.flatMap(a => a.era))].sort();
}

/**
 * List all assets for debugging / UI.
 */
export async function listAssets(manifestUrl: string = MANIFEST_PATH): Promise<ManifestAsset[]> {
  return loadManifest(manifestUrl);
}
