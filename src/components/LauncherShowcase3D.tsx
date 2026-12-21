import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { GameModeId, HeroSkinId, SubjectId } from '../types';
import { SUBJECT_MAP } from '../config/subjects';
import {
  createCloudMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';
import {
  instantiateHeroActor,
  instantiateMonsterActor,
  instantiateStaticModel,
  preloadModels,
  type AnimatedActor,
} from '../three/assetLoader';

interface LauncherShowcase3DProps {
  selectedMode: GameModeId;
  skinId: HeroSkinId;
  subject: SubjectId;
  compact?: boolean;
}

/**
 * Lightweight sunlit 3D diorama preview rendered inside each Game Card on the Play screen.
 * Uses our real crafted Sculta + BoneDry .glb models with gentle idle rotation & full GPU cleanup!
 */
export function LauncherShowcase3D({
  selectedMode,
  skinId,
  subject,
  compact = true,
}: LauncherShowcase3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subjectMeta = SUBJECT_MAP[subject];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
    const scene = new THREE.Scene();

    const skyCfg =
      selectedMode === 'td-3d'
        ? { top: '#7CC8F8', mid: '#BCE4FF', bot: '#F3FAFF' }
        : selectedMode === 'skytiles-3d'
          ? { top: '#73C2F7', mid: '#B9E2FF', bot: '#F5FAFF' }
          : { top: '#8CC4EC', mid: '#CAE3F5', bot: '#FFF3DC' };

    setupSunlitLighting(scene, {
      skyTop: skyCfg.top,
      skyMid: skyCfg.mid,
      skyBottom: skyCfg.bot,
      sunPos: [14, 24, 16],
      shadowBounds: 16,
    });

    const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.2, 100);
    const stage = new THREE.Group();
    scene.add(stage);

    const actors: AnimatedActor[] = [];
    let orbitingDragon: AnimatedActor | null = null;

    // Puffy daylight clouds
    for (let i = 0; i < 4; i++) {
      const cl = createCloudMesh(0.75 + (i % 2) * 0.25);
      cl.position.set(-10 + i * 7, 4.2 + (i % 2) * 1.4, -10 - (i % 2) * 2.5);
      scene.add(cl);
    }

    void (async () => {
      await preloadModels([
        'td_island',
        'castle_keep',
        'tower_archer',
        'tower_ice',
        'tower_lightning',
        'skytile_pad',
        'colosseum_arena',
        'prop_tree_pine',
        'prop_tree_oak',
        'hero_knight',
        'enemy_dragon',
        'boss_colossus',
      ]);
      if (disposed) return;

      if (selectedMode === 'td-3d') {
        const [island, castle, tArch, tIce, tree, oak, dragon] = await Promise.all([
          instantiateStaticModel('td_island', 5.2, { restOnYZero: false }),
          instantiateStaticModel('castle_keep', 3.9),
          instantiateStaticModel('tower_archer', 2.2),
          instantiateStaticModel('tower_ice', 2.2),
          instantiateStaticModel('prop_tree_pine', 1.8),
          instantiateStaticModel('prop_tree_oak', 1.8),
          instantiateMonsterActor('enemy_dragon', 'dragon', {
            targetHeight: 1.05,
            defaultClip: 'fly',
            keepOriginalMaterials: true,
          }),
        ]);
        if (disposed) {
          dragon.dispose();
          return;
        }
        if (island) {
          island.position.y = 0.2;
          stage.add(island);
        }
        if (castle) {
          castle.position.set(1.2, 0.2, -1.2);
          stage.add(castle);
        }
        if (tArch) {
          tArch.position.set(-2.9, 0.2, 1.3);
          stage.add(tArch);
        }
        if (tIce) {
          tIce.position.set(2.8, 0.2, 1.5);
          stage.add(tIce);
        }
        if (tree) {
          tree.position.set(-3.6, 0.2, -1.6);
          stage.add(tree);
        }
        if (oak) {
          oak.position.set(-0.8, 0.2, -2.4);
          stage.add(oak);
        }
        orbitingDragon = dragon;
        stage.add(dragon.group);
        actors.push(dragon);
      } else if (selectedMode === 'skytiles-3d') {
        const [hero, rival] = await Promise.all([
          instantiateHeroActor(skinId, 1.75),
          instantiateHeroActor('ranger', 1.65),
        ]);
        if (disposed) {
          hero.dispose();
          rival.dispose();
          return;
        }
        const goldRim = flatMat(0xd6a442, { metalness: 0.4, roughness: 0.38 });
        const tiles: [number, number, number][] = [
          [-2.0, -2.0, 0x22c55e],
          [2.0, -2.0, 0x38bdf8],
          [-2.0, 2.0, 0xf5b731],
          [2.0, 2.0, 0xef5b3b],
        ];
        for (const [tx, tz, hex] of tiles) {
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(3.4, 0.42, 3.4),
            flatMat(hex, { roughness: 0.42 })
          );
          cap.position.set(tx, 0, tz);
          cap.receiveShadow = true;
          const base = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.34, 3.55), goldRim);
          base.position.set(tx, -0.32, tz);
          stage.add(cap, base);
        }
        hero.group.position.set(-1.8, 0.22, 1.8);
        hero.group.rotation.y = 0.5;
        hero.play('run', 0.01);
        stage.add(hero.group);
        actors.push(hero);

        rival.group.position.set(1.9, 0.22, -1.8);
        rival.group.rotation.y = -0.8;
        rival.play('jump', 0.01);
        stage.add(rival.group);
        actors.push(rival);
      } else {
        const [colosseum, hero, boss] = await Promise.all([
          instantiateStaticModel('colosseum_arena', 6.4, { restOnYZero: false }),
          instantiateHeroActor(skinId, 1.85),
          instantiateMonsterActor('boss_colossus', 'boss', {
            targetHeight: 3.5,
            primaryHex: subjectMeta.bossPrimaryNum,
            accentHex: subjectMeta.bossSecondaryNum,
            capeHex: subjectMeta.accentNum,
            defaultClip: 'idle',
          }),
        ]);
        if (disposed) {
          hero.dispose();
          boss.dispose();
          return;
        }
        if (colosseum) {
          colosseum.scale.setScalar(0.38);
          stage.add(colosseum);
        }
        hero.group.position.set(2.2, 0.1, 2.4);
        hero.group.rotation.y = -2.35;
        hero.play('idle', 0.01);
        stage.add(hero.group);
        actors.push(hero);

        boss.group.position.set(-1.2, 0.1, -1.4);
        boss.group.rotation.y = 0.72;
        boss.play('idle', 0.01);
        stage.add(boss.group);
        actors.push(boss);
      }
    })();

    const dist = selectedMode === 'td-3d' ? 14.5 : selectedMode === 'skytiles-3d' ? 11.2 : 11.4;
    const baseYaw = selectedMode === 'bossraid-3d' ? 0.3 : 0.55;
    const pitch = selectedMode === 'skytiles-3d' ? 0.52 : 0.36;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      const yaw = baseYaw + Math.sin(elapsed * 0.45) * (compact ? 0.25 : 0.4);
      stage.position.y = Math.sin(elapsed * 1.1) * 0.12;

      for (const a of actors) a.update(dt, elapsed, 0.6, 0);
      if (orbitingDragon) {
        const a = elapsed * 0.85;
        orbitingDragon.group.position.set(Math.cos(a) * 3.4, 3.2, Math.sin(a) * 3.4);
        orbitingDragon.group.rotation.y = -a;
      }

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 1.3,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 1.0, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      actors.forEach((a) => a.dispose());
      disposeScene(scene, renderer);
    };
  }, [compact, selectedMode, skinId, subjectMeta.accentNum, subjectMeta.bossPrimaryNum, subjectMeta.bossSecondaryNum]);

  return <canvas ref={canvasRef} className="block h-full w-full" />;
}
