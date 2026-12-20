import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { HeroSkinId, SubjectId } from '../types';
import { SUBJECT_MAP } from '../config/subjects';
import {
  animateHeroRig,
  createCastleKeep,
  createCloudMesh,
  createHeroMesh,
  createLowPolyTree,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';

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

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#1A6CB8',
      skyMid: '#68C3F2',
      skyBottom: '#FFE7B5',
      fogColor: 0x9ed9f6,
      fogDensity: 0.014,
      sunPos: [16, 26, 14],
      shadowBounds: 20,
    });

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140);

    // Main floating island root (bobs gently)
    const island = new THREE.Group();
    scene.add(island);

    // Grass plateau
    const topDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 6.8, 1.1, 10),
      flatMat(0x52ad45, { roughness: 0.8 })
    );
    topDisk.position.y = -0.55;
    topDisk.receiveShadow = true;
    island.add(topDisk);

    // Inner stone plaza
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.6, 0.14, 8),
      flatMat(0xd6ccb6, { roughness: 0.85 })
    );
    plaza.position.set(0, 0.04, 1.3);
    plaza.receiveShadow = true;
    island.add(plaza);

    // Underside layered cliff rock
    const rockMid = new THREE.Mesh(
      new THREE.CylinderGeometry(6.6, 4.1, 2.4, 9),
      flatMat(0x8d6e4e, { roughness: 0.92 })
    );
    rockMid.position.y = -2.25;
    island.add(rockMid);

    const rockBottom = new THREE.Mesh(
      new THREE.ConeGeometry(4.1, 3.4, 8),
      flatMat(0x6b533b, { roughness: 0.95 })
    );
    rockBottom.rotation.x = Math.PI;
    rockBottom.position.y = -5.1;
    island.add(rockBottom);

    // Shimmering creek + waterfall
    const riverMat = flatMat(0x38bdf8, {
      roughness: 0.2,
      metalness: 0.15,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
    });
    const river = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 6.2), riverMat);
    river.position.set(3.2, 0.02, 2.1);
    river.rotation.y = 0.25;
    island.add(river);

    const waterfall = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.5, 0.28), riverMat);
    waterfall.position.set(4.1, -3.2, 5.1);
    waterfall.rotation.y = 0.25;
    island.add(waterfall);

    // Castle Keep in back
    const castle = createCastleKeep(0.95);
    castle.position.set(0, 0, -2.5);
    island.add(castle);

    // Subject Beacon Crystal floating above plaza edge
    const beaconMat = flatMat(subjectAccent, {
      emissive: subjectAccent,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), beaconMat);
    crystal.position.set(-3.1, 2.4, 1.8);
    crystal.castShadow = true;
    island.add(crystal);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.1, 6), flatMat(0x948b7c));
    ped.position.set(-3.1, 0.55, 1.8);
    ped.castShadow = true;
    island.add(ped);

    // Hero character standing in plaza
    const heroRig = createHeroMesh(skinId, 1.12);
    heroRig.group.position.set(0, 0.1, 2.1);
    island.add(heroRig.group);

    // Trees around island rim
    const treeSpecs: [number, number, 'oak' | 'pine', number][] = [
      [-5.1, -1.6, 'pine', 1.1],
      [-4.6, 1.2, 'oak', 0.95],
      [-3.5, -3.8, 'pine', 0.9],
      [4.7, -1.2, 'oak', 1.05],
      [4.2, -3.6, 'pine', 1.15],
      [1.8, -4.8, 'pine', 0.85],
    ];
    for (const [x, z, style, sc] of treeSpecs) {
      const tr = createLowPolyTree(style, sc);
      tr.position.set(x, 0, z);
      tr.rotation.y = x * 1.3;
      island.add(tr);
    }

    // Orbiting mini islands (3 game world beacons!)
    const satellites: { group: THREE.Group; radius: number; angle: number; speed: number; y: number }[] = [];
    const satColors = [0x22c55e, 0xf5b731, 0xef5b3b];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(1.35, 1.15, 0.45, 7),
        flatMat(satColors[i])
      );
      const bot = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 7), flatMat(0x7c5f42));
      bot.rotation.x = Math.PI;
      bot.position.y = -0.9;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        flatMat(satColors[i], { emissive: satColors[i], emissiveIntensity: 0.45 })
      );
      gem.position.y = 1.15;
      gem.name = 'gem';
      g.add(top, bot, gem);
      scene.add(g);
      satellites.push({
        group: g,
        radius: 11.4 + i * 1.1,
        angle: (i * Math.PI * 2) / 3,
        speed: 0.14 + i * 0.03,
        y: 1.4 + (i % 2) * 1.3,
      });
    }

    // Drifting clouds
    const clouds: { mesh: THREE.Group; speed: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const cl = createCloudMesh(0.85 + (i % 3) * 0.35);
      cl.position.set(-22 + i * 7.5, 6.2 + (i % 3) * 1.8, -14 - (i % 4) * 5);
      scene.add(cl);
      clouds.push({ mesh: cl, speed: 0.45 + (i % 3) * 0.2 });
    }

    // Drag-to-orbit camera state
    let yaw = 0.42;
    let pitch = 0.36;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dist = 16.5;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw -= dx * 0.008;
      pitch = Math.max(0.16, Math.min(0.88, pitch + dy * 0.006));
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

      if (!dragging) yaw += dt * 0.14;

      island.position.y = Math.sin(elapsed * 1.15) * 0.24;
      crystal.rotation.y = elapsed * 1.6;
      crystal.position.y = 2.4 + Math.sin(elapsed * 2.4) * 0.22;
      animateHeroRig(heroRig, elapsed, 0.18, 0);

      for (const s of satellites) {
        s.angle += s.speed * dt;
        s.group.position.set(
          Math.cos(s.angle) * s.radius,
          s.y + Math.sin(elapsed * 1.7 + s.angle) * 0.35,
          Math.sin(s.angle) * s.radius
        );
        const gem = s.group.getObjectByName('gem');
        if (gem) gem.rotation.y = elapsed * 2.2;
      }

      for (const c of clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 26) c.mesh.position.x = -26;
      }

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 1.8,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 0.9, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeScene(scene, renderer);
    };
  }, [skinId, subjectAccent]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none block"
    />
  );
}
