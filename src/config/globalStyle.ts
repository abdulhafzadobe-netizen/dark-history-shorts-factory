/**
 * GLOBAL_STYLE — single source of truth for the Dark History visual identity.
 * Identity: Epic Cinematic Historical Battlefield Realism (v1.1.0)
 */
export const GLOBAL_STYLE = {
  identity: 'Epic Cinematic Historical Battlefield Realism',
  version: '1.1.0',
  width: 1080,
  height: 1920,
  fps: 30,
  aspectRatio: '9:16',
  safeZones: {
    // Fractions of frame height kept clear of critical content (Shorts UI overlays).
    top: 0.15,
    bottom: 0.22,
  },
  colors: {
    factionA: '#9e2a2b',
    factionB: '#1d3557',
    accentGold: '#d4a373',
    background: '#0d0f12',
  },
} as const;

export type GlobalStyle = typeof GLOBAL_STYLE;
