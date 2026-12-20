import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { HeroSkinId, SubjectId } from '../types';
import { SUBJECT_MAP } from '../config/subjects';
import {
  createCastleKeep,
  createCloudMesh,
  createLowPolyTree,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';
import {
  instantiateHeroActor,
  instantiateStaticModel,
  type AnimatedActor,
} from '../three/assetLoader';

interface Hub3DCanvasProps {
  skinId: HeroSkinId;
  subject: SubjectId;
}

export function Hub3DCanvas({ skinId, subject }: Hub3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subjectAccent = SUBJECT_MAP[subject].accentNum;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#1A6CB8',
      skyMid: '#68C3F2',
      skyBottom: '#FFE7B5',
      fogColor: 0x9ed9f6,
      fogDensity: 0.011,
      sunPos: [16, 26, 14],
      shadowBounds: 22,
    });

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.2, 160);

    const island = new THREE.Group();
    scene.add(island);

    // Sculpted layered floating island
    const topDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(7.8, 7.2, 1.15, 12),
      flatMat(0x52ad45, { roughness: 0.8 })
    );
    topDisk.position.y = -0.58;
    topDisk.receiveShadow = true;
    island.add(topDisk);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.85, 0.14, 10),
      flatMat(0xd6ccb6, { roughness: 0.85 })
    );
    plaza.position.set(0, 0.04, 1.4);
    plaza.receiveShadow = true;
    island.add(plaza);

    const earthMid = new THREE.Mesh(
      new THREE.CylinderGeometry(7.1, 4.4, 2.5, 10),
      flatMat(0x8d6e4e, { roughness: 0.92 })
    );
    earthMid.position.y = -2.35;
    island.add(earthMid);

    const rockBottom = new THREE.Mesh(
      new THREE.ConeGeometry(4.4, 3.8, 9),
      flatMat(0x634c36, { roughness: 0.95 })
    );
    rockBottom.rotation.x = Math.PI;
    rockBottom.position.y = -5.45;
    island.add(rockBottom);

    // Animated shimmering creek + waterfall droplets
    const riverMat = flatMat(0x38bdf8, {
      roughness: 0.18,
      metalness: 0.15,
      emissive: 0x0284c7,
      emissiveIntensity: 0.28,
    });
    const river = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 6.8), riverMat);
    river.position.set(3.4, 0.02, 2.2);
    river.rotation.y = 0.25;
    island.add(river);

    const waterfall = new THREE.Mesh(new THREE.BoxGeometry(1.35, 7.2, 0.28), riverMat);
    waterfall.position.set(4.35, -3.5, 5.5);
    waterfall.rotation.y = 0.25;
    island.add(waterfall);

    // Subject Beacon Crystal
    const beaconMat = flatMat(subjectAccent, {
      emissive: subjectAccent,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), beaconMat);
    crystal.position.set(-3.3, 2.45, 1.9);
    crystal.castShadow = true;
    island.add(crystal);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 1.1, 6), flatMat(0x948b7c));
    ped.position.set(-3.3, 0.55, 1.9);
    ped.castShadow = true;
    island.add(ped);

    // Load crafted Sculta Castle Keep, Trees & BoneDry Rigged Hero!
    let heroActor: AnimatedActor | null = null;
    void (async () => {
      const [castleGlb, treeGlb, rockGlb, actor] = await Promise.all([
        instantiateStaticModel('castle_keep', 6.2),
        instantiateStaticModel('prop_tree_pine', 2.8),
        instantiateStaticModel('prop_rock', 1.0),
        instantiateHeroActor(skinId, 2.2),
      ]);
      if (disposed) {
        actor.dispose();
        return;
      }

      const castle = castleGlb ?? createCastleKeep(0.95);
      castle.position.set(0, 0, -2.5);
      island.add(castle);

      heroActor = actor;
      heroActor.group.position.set(0, 0.1, 2.15);
      heroActor.play('idle', 0.01);
      island.add(heroActor.group);

      const treeCoords: [number, number, number][] = [
        [-5.4, -1.6, 1.05],
        [-4.9, 1.4, 0.9],
        [-3.7, -4.1, 0.95],
        [4.9, -1.3, 1.05],
        [4.4, -3.8, 1.15],
        [1.9, -5.2, 0.85],
      ];
      for (const [x, z, sc] of treeCoords) {
        const tr = treeGlb ? treeGlb.clone(true) : createLowPolyTree('pine', sc);
        tr.scale.setScalar(sc);
        tr.position.set(x, 0, z);
        tr.rotation.y = x * 1.4;
        island.add(tr);
      }

      if (rockGlb) {
        for (const [rx, rz, sc] of [
          [-5.6, 2.9, 0.8],
          [5.4, 0.6, 0.7],
        ] as [number, number, number][]) {
          const rk = rockGlb.clone(true);
          rk.scale.setScalar(sc);
          rk.position.set(rx, 0, rz);
          island.add(rk);
        }
      }
    })();

    // Orbiting mini islands (representing our 3 3D Games)
    const satellites: { group: THREE.Group; radius: number; angle: number; speed: number; y: number }[] = [];
    const satColors = [0x22c55e, 0x38bdf8, 0xef5b3b];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.18, 0.46, 7),
        flatMat(satColors[i])
      );
      const bot = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.5, 7), flatMat(0x7c5f42));
      bot.rotation.x = Math.PI;
      bot.position.y = -0.95;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        flatMat(satColors[i], { emissive: satColors[i], emissiveIntensity: 0.5 })
      );
      gem.position.y = 1.2;
      gem.name = 'gem';
      g.add(top, bot, gem);
      scene.add(g);
      satellites.push({
        group: g,
        radius: 12.2 + i * 1.15,
        angle: (i * Math.PI * 2) / 3,
        speed: 0.13 + i * 0.025,
        y: 1.5 + (i % 2) * 1.4,
      });
    }

    // Drifting sunlit clouds
    const clouds: { mesh: THREE.Group; speed: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const cl = createCloudMesh(0.95 + (i % 3) * 0.4);
      cl.position.set(-26 + i * 8, 6.8 + (i % 3) * 1.9, -15 - (i % 4) * 5);
      scene.add(cl);
      clouds.push({ mesh: cl, speed: 0.45 + (i % 3) * 0.18 });
    }

    // Drag-to-orbit camera
    let yaw = 0.36;
    let pitch = 0.32;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dist = 17.5;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.008;
      pitch = Math.max(0.14, Math.min(0.84, pitch + (e.clientY - lastY) * 0.006));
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

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      if (!dragging) yaw += dt * 0.12;

      island.position.y = Math.sin(elapsed * 1.1) * 0.22;
      crystal.rotation.y = elapsed * 1.7;
      crystal.position.y = 2.45 + Math.sin(elapsed * 2.4) * 0.22;

      if (heroActor) {
        heroActor.update(dt, elapsed, 0.2, 0);
      }

      for (const s of satellites) {
        s.angle += s.speed * dt;
        s.group.position.set(
          Math.cos(s.angle) * s.radius,
          s.y + Math.sin(elapsed * 1.6 + s.angle) * 0.35,
          Math.sin(s.angle) * s.radius
        );
        const gem = s.group.getObjectByName('gem');
        if (gem) gem.rotation.y = elapsed * 2.2;
      }

      for (const c of clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 28) c.mesh.position.x = -28;
      }

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 1.6,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 0.5, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      heroActor?.dispose();
      disposeScene(scene, renderer);
    };
  }, [skinId, subjectAccent]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
}
