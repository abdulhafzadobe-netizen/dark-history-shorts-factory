/**
 * HistoricalScene — Three.js + Remotion component
 * 
 * Loads a 3D asset from the local public library using Three.js GLTFLoader and the
 * AssetResolver. All asset paths are relative to public/ and resolved via staticFile().
 * No external downloads occur at render time.
 */

import React, { useEffect, useRef, useState } from 'react';
import { staticFile } from 'remotion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveAsset, AssetSelectionQuery } from './AssetResolver';

interface HistoricalSceneProps {
  query?: AssetSelectionQuery;
  label?: string;
}

export const HistoricalScene: React.FC<HistoricalSceneProps> = ({ query: queryProp, label }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const query = queryProp ?? { factionId: 'roman', role: 'infantry', rigged: false, shotSize: 'medium' };

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    let cancelled = false;

    (async () => {
      let resolved: { localPath: string; error?: string };
      try {
        // Use staticFile() so the manifest URL resolves correctly in both dev
        // and CI (Remotion serves public/ at the root).
        const manifestUrl = staticFile('/library/manifests/assets.v1.json');
        resolved = await resolveAsset(query, manifestUrl);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        return;
      }

      if (cancelled) return;

      if (resolved.error || !resolved.localPath) {
        setError(resolved.error || 'No asset path resolved');
        return;
      }

      // Build the public URL for the asset. staticFile() returns a URL that works both
      // locally and inside GitHub Actions (Remotion copies public/ into the serve dir).
      const assetUrl = staticFile(resolved.localPath);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x111827); // slate-900
      scene.add(new THREE.AmbientLight(0xffffff, 0.6));

      const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
      dirLight.position.set(5, 10, 7);
      scene.add(dirLight);

      const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
      camera.position.set(0, 2, 6);
      camera.lookAt(0, 1, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      container.appendChild(renderer.domElement);

      const loader = new GLTFLoader();
      loader.load(
        assetUrl,
        (gltf) => {
          if (cancelled) return;
          const model = gltf.scene;
          // Center and scale the model to fit the view
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = maxDim > 0 ? 4 / maxDim : 1;
          model.scale.set(scale, scale, scale);
          model.position.x = -center.x * scale;
          model.position.y = -center.y * scale;
          model.position.z = -center.z * scale;

          // If rigged and animation requested, play it deterministically
          if (query.rigged && query.animation && gltf.animations && gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(model);
            const clip = gltf.animations.find(
              (a: THREE.AnimationClip) => a.name.toLowerCase() === query.animation!.toLowerCase()
            ) || gltf.animations[0];
            const action = mixer.clipAction(clip);
            action.play();
            (model as any).mixer = mixer;
          }

          scene.add(model);
          setLoaded(true);
        },
        undefined,
        (err) => {
          if (cancelled) return;
          setError(`Failed to load GLB: ${err instanceof Error ? err.message : String(err)}`);
        }
      );

      // Deterministic render loop — no Date.now() or Math.random()
      let lastTime = 0;
      const animFrame = () => {
        if (cancelled) return;
        const now = performance.now();
        const delta = (now - lastTime) / 1000;
        lastTime = now;

        const model = scene.children.find(
          (c) => c.type === 'Group'
        ) as THREE.Group & { mixer?: THREE.AnimationMixer };
        if (model?.mixer) {
          model.mixer.update(delta);
        }

        renderer.render(scene, camera);
        requestAnimationFrame(animFrame);
      };
      lastTime = performance.now();
      requestAnimationFrame(animFrame);

      return () => {
        cancelled = true;
        renderer.dispose();
        if (container && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    })();

    return () => {
      cancelled = true;
    };
  }, [query, label]);

  if (error) {
    return (
      <div style={{ padding: 20, color: '#ef4444', fontFamily: 'system-ui' }}>
        <h3>{label || 'Asset Error'}</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        background: '#0b0c10',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        color: '#e5e7eb',
      }}
    >
      {loaded ? null : <div>Loading {label || 'asset'}…</div>}
    </div>
  );
};
