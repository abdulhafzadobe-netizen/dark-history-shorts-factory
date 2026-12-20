import React from 'react';
import {Series} from 'remotion';
import videoPlanJson from './data/mvp-video.json';
import {videoPlanSchema, type Scene} from './types/schema';
import {TacticalMap3D} from './components/TacticalMap3D';
import {CinematicScene25D} from './components/CinematicScene25D';

// Validate the plan at import time: a malformed plan must fail loudly, never render silently wrong.
export const videoPlan = videoPlanSchema.parse(videoPlanJson);

const SceneRenderer: React.FC<{scene: Scene}> = ({scene}) => {
  switch (scene.type) {
    case '3d_tactical_map':
      return (
        <TacticalMap3D
          factionAUnits={scene.tactical!.factionAUnits}
          factionBUnits={scene.tactical!.factionBUnits}
          clashFrame={scene.tactical!.clashFrame}
        />
      );
    case '2_5d_cinematic':
      return (
        <CinematicScene25D
          background={scene.cinematic!.background}
          foreground={scene.cinematic!.foreground}
        />
      );
    default:
      throw new Error(`Unknown scene type: ${(scene as Scene).type}`);
  }
};

export const DarkHistoryComposition: React.FC = () => {
  return (
    <Series>
      {videoPlan.scenes.map((scene) => (
        <Series.Sequence
          key={scene.id}
          durationInFrames={scene.durationFrames}
          name={scene.name}
        >
          <SceneRenderer scene={scene} />
        </Series.Sequence>
      ))}
    </Series>
  );
};
