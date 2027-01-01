import { createElement } from 'react';
import { Composition, registerRoot } from 'remotion';
import { HistoricalScene } from './components/HistoricalScene';

const common = { fps: 24, width: 1920, height: 1080 };

/**
 * Root composition for Dark History Shorts Factory render tests.
 */
export const Root = () => null;

registerRoot(Root);

/**
 * Scene 1: Static Roman legionary (medium shot)
 */
export const RomanLegionaryStatic = () =>
  createElement(Composition, {
    id: 'roman-legionary-static',
    component: HistoricalScene,
    props: {
      query: { factionId: 'roman', role: 'infantry', rigged: false, shotSize: 'medium' },
      label: 'Roman Legionary (static)',
    },
    durationInFrames: 30,
    ...common,
  } as any);

/**
 * Scene 2: Rigged Roman legionary walking (wide shot)
 */
export const RomanLegionaryWalk = () =>
  createElement(Composition, {
    id: 'roman-legionary-walk',
    component: HistoricalScene,
    props: {
      query: { factionId: 'roman', role: 'infantry', rigged: true, animation: 'walk', shotSize: 'wide' },
      label: 'Roman Legionary (rigged, walk)',
    },
    durationInFrames: 60,
    ...common,
  } as any);

/**
 * Scene 3: Rigged Viking warrior (medium shot)
 */
export const VikingWarrior = () =>
  createElement(Composition, {
    id: 'viking-warrior',
    component: HistoricalScene,
    props: {
      query: { factionId: 'viking', role: 'infantry', rigged: true, animation: 'idle', shotSize: 'medium' },
      label: 'Viking Warrior (rigged)',
    },
    durationInFrames: 60,
    ...common,
  } as any);

/**
 * Scene 4: Rigged archer (medium shot)
 */
export const ArcherRigged = () =>
  createElement(Composition, {
    id: 'archer-rigged',
    component: HistoricalScene,
    props: {
      query: { role: 'archer', rigged: true, shotSize: 'medium' },
      label: 'Archer (rigged)',
    },
    durationInFrames: 45,
    ...common,
  } as any);

/**
 * Scene 5: Rigged bay horse walking (wide shot)
 */
export const BayHorseWalk = () =>
  createElement(Composition, {
    id: 'bay-horse-walk',
    component: HistoricalScene,
    props: {
      query: { kind: 'horse', rigged: true, animation: 'walk', shotSize: 'wide' },
      label: 'Bay Horse (walk)',
    },
    durationInFrames: 90,
    ...common,
  } as any);
