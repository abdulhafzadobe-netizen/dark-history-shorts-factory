import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {GLOBAL_STYLE} from '../config/globalStyle';

type Props = {
  factionAUnits: number;
  factionBUnits: number;
  clashFrame?: number;
};

const COLS = 15; // across the battlefield (Z)
const SPACING = 0.85;
// Low-poly shared unit geometry: a 12-triangle box body + shared materials.
// Positions are computed declaratively from the Remotion frame in render(),
// so every frame is perfectly reproducible (no useFrame / Date.now()).

function formation(i: number) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return {col, row};
}

// Deterministic pseudo-jitter in [-1, 1] from an integer seed (no Math.random).
function jitter(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

const Unit: React.FC<{
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  position: [number, number, number];
}> = ({geometry, material, position}) => (
  <mesh geometry={geometry} material={material} position={position} />
);

export const TacticalMap3D: React.FC<Props> = ({factionAUnits, factionBUnits, clashFrame = 120}) => {
  const frame = useCurrentFrame();

  // Shared low-poly assets (created once, reused by all 300 units).
  const {boxGeo, matA, matB, groundMat, groundGeo, goldMat, goldGeo, grid} = useMemo(() => {
    const boxGeo = new THREE.BoxGeometry(0.55, 0.9, 0.55); // 12 triangles
    const matA = new THREE.MeshLambertMaterial({color: GLOBAL_STYLE.colors.factionA});
    const matB = new THREE.MeshLambertMaterial({color: GLOBAL_STYLE.colors.factionB});
    const groundMat = new THREE.MeshLambertMaterial({color: '#171b1f'});
    const groundGeo = new THREE.PlaneGeometry(44, 34);
    const goldMat = new THREE.MeshBasicMaterial({color: GLOBAL_STYLE.colors.accentGold});
    const goldGeo = new THREE.TorusGeometry(2.6, 0.09, 6, 48);
    const grid = new THREE.GridHelper(40, 40, 0x3a4149, 0x232930);
    return {boxGeo, matA, matB, groundMat, groundGeo, goldMat, goldGeo, grid};
  }, []);

  // Advance progress: both armies march to the centre, arriving at clashFrame.
  const advance = interpolate(frame, [0, clashFrame], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // After the clash: a small extra push + deterministic jitter pulse.
  const clashPulse = interpolate(frame, [clashFrame, clashFrame + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Front rows start at x=∓5.85; marching 5.2 brings them to ∓0.65 at the clash
  // (they meet at the centre instead of interpenetrating).
  const marchDistance = 5.2;
  const clashPush = clashPulse * 0.35;

  // Aerial reveal: the whole battlefield group dollies in (camera stays fixed,
  // which keeps every frame a pure function of the Remotion frame).
  const groupY = interpolate(frame, [0, 150], [2.6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const groupZ = interpolate(frame, [0, 150], [-4.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const groupRotX = interpolate(frame, [0, 150], [-0.04, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const unitsA = useMemo(() => {
    const arr: React.ReactNode[] = [];
    for (let i = 0; i < factionAUnits; i++) {
      const {col, row} = formation(i);
      const z = (col - (COLS - 1) / 2) * SPACING;
      const startX = -13.5 + row * SPACING;
      const x = startX + advance * marchDistance + clashPush + clashPulse * jitter(i + 1) * 0.18;
      const zz = z + clashPulse * jitter(i + 101) * 0.12;
      arr.push(<Unit key={`a-${i}`} geometry={boxGeo} material={matA} position={[x, 0.45, zz]} />);
    }
    return arr;
  }, [factionAUnits, advance, clashPush, clashPulse, boxGeo, matA]);

  const unitsB = useMemo(() => {
    const arr: React.ReactNode[] = [];
    for (let i = 0; i < factionBUnits; i++) {
      const {col, row} = formation(i);
      const z = (col - (COLS - 1) / 2) * SPACING;
      const startX = 13.5 - row * SPACING;
      const x = startX - advance * marchDistance - clashPush + clashPulse * jitter(i + 501) * 0.18;
      const zz = z + clashPulse * jitter(i + 601) * 0.12;
      arr.push(<Unit key={`b-${i}`} geometry={boxGeo} material={matB} position={[x, 0.45, zz]} />);
    }
    return arr;
  }, [factionBUnits, advance, clashPush, clashPulse, boxGeo, matB]);

  return (
    <AbsoluteFill style={{backgroundColor: GLOBAL_STYLE.colors.background}}>
      <ThreeCanvas
        width={GLOBAL_STYLE.width}
        height={GLOBAL_STYLE.height}
        camera={{position: [0, 24, 21], fov: 48, near: 0.1, far: 140}}
        gl={{antialias: false}}
        dpr={1}
      >
        <color attach="background" args={[GLOBAL_STYLE.colors.background]} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[8, 18, 6]} intensity={1.15} />

        {/* Rotate the battlefield 90° so the armies advance along the vertical
            (portrait) axis: A from the top, B from the bottom, clash at centre. */}
        <group position={[0, groupY, groupZ]} rotation={[groupRotX, Math.PI / 2, 0]}>
          {/* Ground */}
          <mesh geometry={groundGeo} material={groundMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} />
          <primitive object={grid} position={[0, 0.01, 0]} />

          {/* Centre clash marker (gold ring, flat on the ground) */}
          <mesh
            geometry={goldGeo}
            material={goldMat}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0.03, 0]}
            scale={[1, 1, 1]}
          />

          {unitsA}
          {unitsB}
        </group>
      </ThreeCanvas>

      {/* HUD overlays (Remotion DOM layer above the WebGL canvas) */}
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <div style={{position: 'absolute', top: 110, left: 0, right: 0, textAlign: 'center'}}>
          <div
            style={{
              color: '#e8e3d8',
              fontFamily: 'Georgia, serif',
              fontSize: 46,
              letterSpacing: 5,
              textTransform: 'uppercase',
              textShadow: '0 4px 24px rgba(0,0,0,0.95)',
            }}
          >
            Tactical Map
          </div>
          <div style={{color: GLOBAL_STYLE.colors.accentGold, fontSize: 26, letterSpacing: 3, marginTop: 8}}>
            {factionAUnits + factionBUnits} UNITS — CLASH AT FRAME {clashFrame}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 64,
            bottom: GLOBAL_STYLE.height * GLOBAL_STYLE.safeZones.bottom + 30,
            display: 'flex',
            gap: 36,
            fontFamily: 'Arial, sans-serif',
            fontSize: 28,
            color: '#f2ead9',
            textShadow: '0 3px 14px rgba(0,0,0,0.95)',
          }}
        >
          <span>
            <span style={{display: 'inline-block', width: 22, height: 22, background: GLOBAL_STYLE.colors.factionA, marginRight: 10}} />
            A · {factionAUnits}
          </span>
          <span>
            <span style={{display: 'inline-block', width: 22, height: 22, background: GLOBAL_STYLE.colors.factionB, marginRight: 10}} />
            B · {factionBUnits}
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
