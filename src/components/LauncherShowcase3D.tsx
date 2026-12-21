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
  previewClip: 'idle' | 'run' | 'jump' | 'attack' | 'hit';
  clipNonce: number;
  autoSpin: boolean;
}

export function LauncherShowcase3D({
  selectedMode,
  skinId,
  subject,
  previewClip,
  clipNonce,
  autoSpin,
}: LauncherShowcase3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroActorRef = useRef<AnimatedActor | null>(null);
  const autoSpinRef = useRef(autoSpin);
  const subjectMeta = SUBJECT_MAP[subject];

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // React to live animation clip triggers without rebuilding the 3D scene
  useEffect(() => {
    const actor = heroActorRef.current;
    if (!actor) return;
    if (previewClip === 'jump' || previewClip === 'attack' || previewClip === 'hit') {
      actor.playOneShot(previewClip, 0.56, 0.08);
    } else {
      actor.play(previewClip, 0.14);
    }
  }, [previewClip, clipNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();

    const skyCfg =
      selectedMode === 'td-3d'
        ? { top: '#1A6CB8', mid: '#68C4F2', bot: '#FFE5B4', fog: 0x9cdbf7 }
        : selectedMode === 'skytiles-3d'
          ? { top: '#0F5CA8', mid: '#5AC0F5', bot: '#FFF0C2', fog: 0x96d5f6 }
          : { top: '#244A78', mid: '#78B4DD', bot: '#FFD7A3', fog: 0xbcd6e8 };

    setupSunlitLighting(scene, {
      skyTop: skyCfg.top,
      skyMid: skyCfg.mid,
      skyBottom: skyCfg.bot,
      fogColor: skyCfg.fog,
      fogDensity: 0.012,
      sunPos: [14, 24, 14],
      shadowBounds: 18,
    });

    const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 120);
    const stage = new THREE.Group();
    scene.add(stage);

    const actors: AnimatedActor[] = [];
    let orbitingDragon: AnimatedActor | null = null;
    let floatingCrystal: THREE.Object3D | null = null;

    // Floating sunlit clouds in background
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const cl = createCloudMesh(0.85 + (i % 3) * 0.3);
      cl.position.set(-18 + i * 7.5, 5.2 + (i % 3) * 1.5, -12 - (i % 3) * 3.5);
      scene.add(cl);
      clouds.push(cl);
    }

    void (async () => {
      await preloadModels([
        'island_hub',
        'castle_keep',
        'tower_archer',
        'tower_ice',
        'tower_lightning',
        'skytile_pad',
        'colosseum_arena',
        'crystal_shrine',
        'prop_tree_pine',
        'hero_knight',
        'enemy_dragon',
        'boss_colossus',
      ]);
      if (disposed) return;

      if (selectedMode === 'td-3d') {
        const [island, castle, tArch, tIce, tStorm, tree, hero, dragon] = await Promise.all([
          instantiateStaticModel('island_hub', 6.4, { restOnYZero: false }),
          instantiateStaticModel('castle_keep', 4.6),
          instantiateStaticModel('tower_archer', 2.45),
          instantiateStaticModel('tower_ice', 2.45),
          instantiateStaticModel('tower_lightning', 2.55),
          instantiateStaticModel('prop_tree_pine', 2.1),
          instantiateHeroActor(skinId, 1.85),
          instantiateMonsterActor('enemy_dragon', 'dragon', {
            targetHeight: 1.15,
            defaultClip: 'fly',
            keepOriginalMaterials: true,
          }),
        ]);
        if (disposed) {
          hero.dispose();
          dragon.dispose();
          return;
        }
        if (island) {
          island.position.y = 0.05;
          stage.add(island);
        }
        if (castle) {
          castle.position.set(0, 0.12, -2.1);
          stage.add(castle);
        }
        if (tArch) {
          tArch.position.set(-3.4, 0.1, 1.5);
          stage.add(tArch);
        }
        if (tIce) {
          tIce.position.set(3.4, 0.1, 1.5);
          stage.add(tIce);
        }
        if (tStorm) {
          tStorm.position.set(-3.5, 0.1, -2.0);
          stage.add(tStorm);
        }
        if (tree) {
          for (const [tx, tz, sc] of [
            [4.2, -1.9, 1.0],
            [-4.8, -0.4, 0.9],
            [2.4, -3.9, 0.95],
          ] as [number, number, number][]) {
            const tr = tree.clone(true);
            tr.scale.setScalar(sc);
            tr.position.set(tx, 0.1, tz);
            stage.add(tr);
          }
        }
        hero.group.position.set(0, 0.2, 2.3);
        hero.play(previewClip, 0.01);
        stage.add(hero.group);
        heroActorRef.current = hero;
        actors.push(hero);

        orbitingDragon = dragon;
        stage.add(dragon.group);
        actors.push(dragon);
      } else if (selectedMode === 'skytiles-3d') {
        const [pad, hero, rival1, rival2] = await Promise.all([
          instantiateStaticModel('skytile_pad', 2.6, { restOnYZero: false }),
          instantiateHeroActor(skinId, 2.0),
          instantiateHeroActor('frostmage', 1.85),
          instantiateHeroActor('dragonrider', 1.85),
        ]);
        if (disposed) {
          hero.dispose();
          rival1.dispose();
          rival2.dispose();
          return;
        }
        const tileSpecs: [number, number, number][] = [
          [-2.3, -2.3, 0xef5b3b],
          [2.3, -2.3, 0xf5b731],
          [-2.3, 2.3, 0x22c55e],
          [2.3, 2.3, 0x38bdf8],
        ];
        for (const [tx, tz, hex] of tileSpecs) {
          if (pad) {
            const p = pad.clone(true);
            p.scale.setScalar(0.56);
            p.position.set(tx, -0.1, tz);
            stage.add(p);
          }
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(3.8, 0.14, 3.8),
            flatMat(hex, { roughness: 0.45 })
          );
          cap.position.set(tx, 0.05, tz);
          cap.receiveShadow = true;
          stage.add(cap);
        }

        hero.group.position.set(-1.9, 0.12, 2.0);
        hero.play(previewClip, 0.01);
        stage.add(hero.group);
        heroActorRef.current = hero;
        actors.push(hero);

        rival1.group.position.set(2.1, 0.12, -1.9);
        rival1.group.rotation.y = -0.6;
        rival1.play('run', 0.01);
        stage.add(rival1.group);
        actors.push(rival1);

        rival2.group.position.set(2.2, 0.12, 2.1);
        rival2.group.rotation.y = -2.2;
        rival2.play('jump', 0.01);
        stage.add(rival2.group);
        actors.push(rival2);
      } else {
        // Boss Raid 3D: Colosseum Showdown!
        const [colosseum, shrine, hero, boss] = await Promise.all([
          instantiateStaticModel('colosseum_arena', 7.2, { restOnYZero: false }),
          instantiateStaticModel('crystal_shrine', 1.4),
          instantiateHeroActor(skinId, 1.9),
          instantiateMonsterActor('boss_colossus', 'boss', {
            targetHeight: 3.7,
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
          colosseum.scale.setScalar(0.42);
          colosseum.position.y = 0.02;
          stage.add(colosseum);
        }
        if (shrine) {
          shrine.position.set(-2.9, 0.1, 0.8);
          stage.add(shrine);
          floatingCrystal = shrine;
        }
        hero.group.position.set(0, 0.1, 3.0);
        hero.group.rotation.y = Math.PI;
        hero.play(previewClip, 0.01);
        stage.add(hero.group);
        heroActorRef.current = hero;
        actors.push(hero);

        boss.group.position.set(0, 0.1, -1.6);
        boss.group.rotation.y = 0;
        boss.play('idle', 0.01);
        stage.add(boss.group);
        actors.push(boss);
      }
    })();

    // Interactive Drag-to-Orbit
    let yaw = 0.45;
    let pitch = 0.34;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dist = selectedMode === 'td-3d' ? 16.4 : 13.2;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.009;
      pitch = Math.max(0.14, Math.min(0.82, pitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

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

      if (!dragging && autoSpinRef.current) yaw += dt * 0.18;
      stage.position.y = Math.sin(elapsed * 1.15) * 0.16;

      for (const a of actors) {
        a.update(dt, elapsed, 0.8, 0);
      }
      if (orbitingDragon) {
        const a = elapsed * 0.85;
        orbitingDragon.group.position.set(
          Math.cos(a) * 3.7,
          3.45 + Math.sin(elapsed * 2.1) * 0.28,
          Math.sin(a) * 3.7
        );
        orbitingDragon.group.rotation.y = -a;
      }
      if (floatingCrystal) {
        floatingCrystal.rotation.y += dt * 1.1;
      }
      for (const c of clouds) {
        c.position.x += dt * 0.4;
        if (c.position.x > 24) c.position.x = -24;
      }

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 1.5,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 1.35, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      actors.forEach((a) => a.dispose());
      heroActorRef.current = null;
      disposeScene(scene, renderer);
    };
  }, [selectedMode, skinId, subjectMeta.accentNum, subjectMeta.bossPrimaryNum, subjectMeta.bossSecondaryNum]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
}
