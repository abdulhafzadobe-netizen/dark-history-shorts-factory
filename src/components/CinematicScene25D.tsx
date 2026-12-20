import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {GLOBAL_STYLE} from '../config/globalStyle';

type Props = {
  background: string; // e.g. "assets/sample/bg_test.webp" (relative to public/)
  foreground: string; // transparent PNG layer
};

function toStaticFile(p: string): string {
  // Accept both "assets/sample/x.png" and "/assets/sample/x.png"
  return staticFile(p.replace(/^\//, ''));
}

/**
 * Layered 2.5D cinematic scene: opaque background + transparent foreground
 * with a slow deterministic push-in (zoom) and subtle parallax offset.
 * All motion is a pure function of useCurrentFrame() -> reproducible per frame.
 */
export const CinematicScene25D: React.FC<Props> = ({background, foreground}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Background: gentle push-in beyond frame edges (no exposed borders).
  const bgScale = interpolate(progress, [0, 1], [1.08, 1.2]);
  const bgTranslateY = interpolate(progress, [0, 1], [0, -18]);

  // Foreground: moves slightly more (parallax) and counter-scales a touch.
  const fgScale = interpolate(progress, [0, 1], [1.12, 1.18]);
  const fgTranslateY = interpolate(progress, [0, 1], [0, 26]);
  const fgTranslateX = interpolate(progress, [0, 1], [0, -10]);

  return (
    <AbsoluteFill style={{backgroundColor: GLOBAL_STYLE.colors.background, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale}) translateY(${bgTranslateY}px)`,
          transformOrigin: '50% 55%',
        }}
      >
        <Img
          src={toStaticFile(background)}
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: `scale(${fgScale}) translate(${fgTranslateX}px, ${fgTranslateY}px)`,
          transformOrigin: '50% 60%',
        }}
      >
        <Img
          src={toStaticFile(foreground)}
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      </AbsoluteFill>

      {/* Title inside the top safe zone (15% of 1920 = 288px) */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-start',
          alignItems: 'center',
          paddingTop: 120,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            color: GLOBAL_STYLE.colors.accentGold,
            fontFamily: 'Georgia, serif',
            fontSize: 44,
            letterSpacing: 6,
            textTransform: 'uppercase',
            textShadow: '0 4px 24px rgba(0,0,0,0.9)',
          }}
        >
          The Clash Approaches
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
