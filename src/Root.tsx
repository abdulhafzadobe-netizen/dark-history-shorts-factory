import React from 'react';
import {Composition} from 'remotion';
import {DarkHistoryComposition, videoPlan} from './Composition';
import {GLOBAL_STYLE} from './config/globalStyle';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="DarkHistoryMVP"
      component={DarkHistoryComposition}
      durationInFrames={videoPlan.totalFrames}
      fps={GLOBAL_STYLE.fps}
      width={GLOBAL_STYLE.width}
      height={GLOBAL_STYLE.height}
    />
  );
};
