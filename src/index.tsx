import { createElement, Fragment } from 'react';
import { Composition, registerRoot } from 'remotion';
import { HistoricalScene } from './components/HistoricalScene';

const common = { fps: 24, width: 1920, height: 1080 };

const makeComp = (id: string, props: Record<string, unknown>, duration: number) =>
  createElement(Composition, {
    id,
    component: HistoricalScene,
    props,
    durationInFrames: duration,
    ...common,
  } as any);

/**
 * Root composition for Dark History Shorts Factory render tests.
 *
 * Renders all historical 3D asset test compositions loaded from the local public
 * library via AssetResolver + Three.js GLTFLoader. No external downloads at render
 * time.
 *
 * Scenes:
 *  1. Static Roman legionary (medium shot)
 *  2. Rigged Roman legionary walking (wide shot)
 *  3. Rigged Viking warrior (medium shot)
 *  4. Rigged archer (medium shot)
 *  5. Rigged bay horse walking (wide shot)
 */
export const Root = () =>
  createElement(Fragment, null,
    makeComp('roman-legionary-static', {
      query: { factionId: 'roman', role: 'infantry', rigged: false, shotSize: 'medium' },
      label: 'Roman Legionary (static)',
    }, 30),
    makeComp('roman-legionary-walk', {
      query: { factionId: 'roman', role: 'infantry', rigged: true, animation: 'walk', shotSize: 'wide' },
      label: 'Roman Legionary (rigged, walk)',
    }, 60),
    makeComp('viking-warrior', {
      query: { factionId: 'viking', role: 'infantry', rigged: true, animation: 'idle', shotSize: 'medium' },
      label: 'Viking Warrior (rigged)',
    }, 60),
    makeComp('archer-rigged', {
      query: { role: 'archer', rigged: true, shotSize: 'medium' },
      label: 'Archer (rigged)',
    }, 45),
    makeComp('bay-horse-walk', {
      query: { kind: 'horse', rigged: true, animation: 'walk', shotSize: 'wide' },
      label: 'Bay Horse (walk)',
    }, 90),
  );

registerRoot(Root);
