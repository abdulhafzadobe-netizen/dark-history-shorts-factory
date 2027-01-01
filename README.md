# Dark History Shorts Factory — Historical 3D Asset Library

A historical battlefield visualization project using **Remotion**, **Three.js**, and **GitHub Actions**.
This repository contains a curated library of 39 historical 3D character and horse assets,
locally stored in `public/library/`, ready for use in Remotion/Three.js renders without
external downloads at render time.

## Project Structure

```
dark-history-shorts-factory/
├── public/
│   └── library/
│       ├── characters/
│       │   ├── static-cc0/          # CC0 static characters (Mint.gg) — 12 assets
│       │   │   ├── roman/
│       │   │   ├── egyptian/
│       │   │   ├── ottoman/
│       │   │   ├── persian/
│       │   │   ├── greek/
│       │   │   ├── chinese/
│       │   │   ├── arabian/
│       │   │   ├── turkish/
│       │   │   └── japanese/
│       │   ├── rigged-ccby/          # CC BY 4.0 rigged characters (Vinish Kapoor) — 17 assets
│       │   │   ├── roman/
│       │   │   ├── greek/
│       │   │   └── viking/
│       │   ├── archers/               # Archers (mixed CC0 + CC BY 4.0) — 4 assets
│       │   └── commanders/            # Commanders (CC0 static) — 2 assets
│       ├── animals/
│       │   └── horses/                # 10 rigged horses (CC BY 4.0) — 10 assets
│       ├── previews/
│       │   ├── characters/            # Preview images for characters
│       │   └── horses/                # Preview images for horses
│       └── manifests/
│           └── assets.v1.json         # Asset manifest (39 entries)
├── licenses/
│   └── THIRD_PARTY_NOTICES.md         # Full license & attribution records
├── reports/
│   └── asset-library-validation.md    # Asset validation report
├── scripts/
│   └── validate-assets.ts             # Asset validation script
├── src/
│   ├── index.tsx                      # Remotion entry point (registerRoot + compositions)
│   ├── components/
│   │   ├── AssetResolver.ts           # Asset selection by era/faction/role/animation
│   │   └── HistoricalScene.tsx        # Three.js GLB loader + Remotion scene
│   └── assets/
├── .github/
│   └── workflows/
│       └── render.yml                 # GitHub Actions render workflow
├── tsconfig.json
├── package.json
└── README.md
```

## Asset Inventory

| Category | Count | License | Source | Rigged |
|----------|-------|---------|--------|--------|
| Static Characters (CC0) | 12 | CC0 1.0 | Mint.gg | No |
| Rigged Characters (CC BY 4.0) | 17 | CC BY 4.0 | Vinish Kapoor | Yes |
| Archers | 4 | CC0 + CC BY 4.0 | Mint.gg + Vinish Kapoor | Mixed |
| Commanders | 2 | CC0 1.0 | Mint.gg | No |
| Horses | 10 | CC BY 4.0 | Vinish Kapoor | Yes |
| **Total** | **39** | | | |

### Static CC0 Characters (12)
Roman Legionary, Ancient Egyptian Soldier, Ottoman Janissary, Ancient Persian Warrior,
Spartan Hoplite, Ancient Chinese Warrior, Arabian Warrior, Medieval Turkish Warrior,
Realistic Samurai, Roman Emperor, Ancient Egyptian Pharaoh, Medieval Archer

### Rigged CC BY 4.0 Characters (17)
Roman Legionary, Centurion, General, Auxiliary Archer, Gladiator, 2nd Gladiator,
Greek Hoplite, Spartan Hoplite, Greek Archer, Amazon Warrior, Greek General,
Thracian Peltast, Viking Warrior, Viking Chieftain, Shieldmaiden, Berserker, Viking Archer

### Horses (10)
Bay, Arabian, Draft, Friesian, War, Paint, Appaloosa, Palomino, Western (with Saddle), Race

All horses include 6 animations: Idle, Walk, Trot, Gallop, Graze, Rear.

## License Summary

- **CC0 1.0** (12 assets): Commercial use, modification, redistribution — no attribution required
- **CC BY 4.0** (27 assets): Commercial use, modification — **attribution required**

See `licenses/THIRD_PARTY_NOTICES.md` for full attribution records.

## Installation

```bash
npm install
```

## Available Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `npm run typecheck` | `tsc --noEmit` | TypeScript type checking |
| `npm run build` | `remotion bundle ...` | Bundle Remotion project |
| `npm run render` | `remotion render ...` | Render a composition to video |
| `npm run validate:assets` | `tsx scripts/validate-assets.ts` | Validate all 39 assets |

## Asset Resolver Usage

The `AssetResolver` selects assets from the manifest by era, faction, role, rigging,
animation, and shot class. It never falls back to a different civilization.

```typescript
import { resolveAsset } from './src/components/AssetResolver';

// Get a rigged Roman legionary with Walk animation for a wide shot
const result = await resolveAsset({
  factionId: 'roman',
  role: 'infantry',
  rigged: true,
  animation: 'walk',
  shotSize: 'wide',
});

if (result.error) {
  console.error(result.error); // No fallback to another civilization
} else {
  const url = staticFile(result.localPath); // e.g. library/characters/rigged-ccby/roman/roman-legionary.glb
  // Load with Three.js GLTFLoader
}
```

## Three.js + Remotion Integration

Use `staticFile()` from Remotion to get the public URL of a library asset, then load it
with Three.js `GLTFLoader`:

```typescript
import { staticFile } from 'remotion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const assetUrl = staticFile('library/characters/rigged-ccby/roman/roman-legionary.glb');
const loader = new GLTFLoader();
loader.load(assetUrl, (gltf) => scene.add(gltf.scene));
```

No external downloads occur at render time. All assets are loaded from `public/library/`.

## GitHub Actions

The `.github/workflows/render.yml` workflow:
1. Checks out the repository
2. Installs Node.js dependencies
3. Runs TypeScript type check
4. Bundles the Remotion project
5. Validates the asset library (all 39 assets)
6. Renders a test composition
7. Uploads the render output as an artifact

## Validation

All 39 assets passed validation (623 checks, 0 failures):
- GLB magic number (`glTF`) and chunk structure verified
- File sizes and SHA-256 hashes match manifest
- Rigged assets contain expected Animation Clips
- Static assets contain no animation data
- No duplicate IDs or file paths
- No absolute paths in manifest
- All assets have valid licenses (CC0-1.0 or CC-BY-4.0)

See `reports/asset-library-validation.md` for the full report.

## Attribution (CC BY 4.0 assets)

For every CC BY 4.0 asset used in a rendered output, include:
```
{Asset Name} by Vinish Kapoor (CC BY 4.0)
```
Source: https://vinish.dev/

CC0 assets (Mint.gg) do not require attribution.
