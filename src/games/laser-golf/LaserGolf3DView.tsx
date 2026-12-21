import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowLeft,
  ChevronRight,
  Crosshair,
  Flame,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import type { GameSessionResult } from '../../types';
import {
  Particle3DSystem,
  createCloudMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import { instantiateStaticModel, preloadModels } from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

type GolfDifficulty = 'easy' | 'medium' | 'hard';

interface LaserGolf3DViewProps {
  onComplete: (session: GameSessionResult) => void;
  onExit: () => void;
}

interface MirrorSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

interface ObstacleBox {
  x: number;
  z: number;
  w: number;
  d: number;
}

interface GolfLevel {
  id: string;
  difficulty: GolfDifficulty;
  title: string;
  clueTitle: string;
  clueText: string;
  targetAngleDeg: number; // 0° = +X right, positive CCW toward -Z (top rail)
  par: number;
  cannon: [number, number];
  mirrors: MirrorSeg[];
  obstacles: ObstacleBox[];
  stars: [number, number][];
  hole: [number, number];
}

interface RaySegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

interface RayTraceResult {
  segments: RaySegment[];
  hitHole: boolean;
  hitStars: boolean[];
  bounces: number;
}

const TABLE_X = 5.1;
const TABLE_Z = 2.75;

function raySegmentIntersect(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): { t: number; nx: number; nz: number } | null {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const denom = dx * vz - dz * vx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = x1 - ox;
  const qpz = z1 - oz;
  const t = (qpx * vz - qpz * vx) / denom;
  const u = (qpx * dz - qpz * dx) / denom;
  if (t > 0.02 && u >= -0.001 && u <= 1.001) {
    const len = Math.hypot(vx, vz) || 1;
    let nx = -vz / len;
    let nz = vx / len;
    if (nx * dx + nz * dz > 0) {
      nx = -nx;
      nz = -nz;
    }
    return { t, nx, nz };
  }
  return null;
}

function pointToSegDist(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const l2 = vx * vx + vz * vz;
  if (l2 < 1e-6) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / l2));
  return Math.hypot(px - (x1 + t * vx), pz - (z1 + t * vz));
}

function traceLaser(level: GolfLevel, angleDeg: number, maxBounces = 4): RayTraceResult {
  const rad = (angleDeg * Math.PI) / 180;
  let ox = level.cannon[0];
  let oz = level.cannon[1];
  let dx = Math.cos(rad);
  let dz = -Math.sin(rad); // Positive angle aims upward (-Z) on table!

  const segments: RaySegment[] = [];
  const hitStars = level.stars.map(() => false);
  let hitHole = false;
  let bounces = 0;

  // Obstacle bounding segments (absorb beam)
  const blockSegs: MirrorSeg[] = [];
  for (const ob of level.obstacles) {
    const hw = ob.w / 2;
    const hd = ob.d / 2;
    blockSegs.push(
      { x1: ob.x - hw, z1: ob.z - hd, x2: ob.x + hw, z2: ob.z - hd },
      { x1: ob.x + hw, z1: ob.z - hd, x2: ob.x + hw, z2: ob.z + hd },
      { x1: ob.x + hw, z1: ob.z + hd, x2: ob.x - hw, z2: ob.z + hd },
      { x1: ob.x - hw, z1: ob.z + hd, x2: ob.x - hw, z2: ob.z - hd }
    );
  }
  // Outer table borders (absorb)
  const borderSegs: MirrorSeg[] = [
    { x1: -TABLE_X, z1: -TABLE_Z, x2: TABLE_X, z2: -TABLE_Z },
    { x1: TABLE_X, z1: -TABLE_Z, x2: TABLE_X, z2: TABLE_Z },
    { x1: TABLE_X, z1: TABLE_Z, x2: -TABLE_X, z2: TABLE_Z },
    { x1: -TABLE_X, z1: TABLE_Z, x2: -TABLE_X, z2: -TABLE_Z },
  ];

  for (let step = 0; step <= maxBounces; step++) {
    let bestT = 22;
    let hitType: 'none' | 'mirror' | 'block' = 'none';
    let bestN: [number, number] = [0, 0];

    for (const m of level.mirrors) {
      const h = raySegmentIntersect(ox, oz, dx, dz, m.x1, m.z1, m.x2, m.z2);
      if (h && h.t < bestT) {
        bestT = h.t;
        hitType = 'mirror';
        bestN = [h.nx, h.nz];
      }
    }
    for (const b of [...blockSegs, ...borderSegs]) {
      const h = raySegmentIntersect(ox, oz, dx, dz, b.x1, b.z1, b.x2, b.z2);
      if (h && h.t < bestT) {
        bestT = h.t;
        hitType = 'block';
      }
    }

    const ex = ox + dx * bestT;
    const ez = oz + dz * bestT;

    // Check stars along this segment
    level.stars.forEach(([sx, sz], i) => {
      if (pointToSegDist(sx, sz, ox, oz, ex, ez) <= 0.45) {
        hitStars[i] = true;
      }
    });

    // Check target hole along this segment
    const holeDist = pointToSegDist(level.hole[0], level.hole[1], ox, oz, ex, ez);
    if (holeDist <= 0.44) {
      // Truncate ray neatly right into the hole center!
      const proj = (level.hole[0] - ox) * dx + (level.hole[1] - oz) * dz;
      segments.push({
        x1: ox,
        z1: oz,
        x2: ox + dx * Math.max(0.1, proj),
        z2: oz + dz * Math.max(0.1, proj),
      });
      hitHole = true;
      break;
    }

    segments.push({ x1: ox, z1: oz, x2: ex, z2: ez });

    if (hitType === 'mirror') {
      const dot = dx * bestN[0] + dz * bestN[1];
      dx = dx - 2 * dot * bestN[0];
      dz = dz - 2 * dot * bestN[1];
      ox = ex + dx * 0.03;
      oz = ez + dz * 0.03;
      bounces += 1;
    } else {
      break;
    }
  }

  return { segments, hitHole, hitStars, bounces };
}

/**
 * Dynamically constructs a GUARANTEED 100% solvable Laser Golf level by shooting a
 * golden verification ray at `targetAngleDeg`, placing the hole cleanly along the
 * reflected segment and placing 3 golden stars directly along the path!
 */
function buildLevel(
  id: string,
  difficulty: GolfDifficulty,
  title: string,
  clueTitle: string,
  clueText: string,
  targetAngleDeg: number,
  cannon: [number, number],
  mirrors: MirrorSeg[],
  obstacles: ObstacleBox[],
  par = 2
): GolfLevel {
  const probe: GolfLevel = {
    id,
    difficulty,
    title,
    clueTitle,
    clueText,
    targetAngleDeg,
    par,
    cannon,
    mirrors,
    obstacles,
    stars: [],
    hole: [99, 99],
  };
  const traced = traceLaser(probe, targetAngleDeg, 3);
  const segs = traced.segments;
  const lastSeg = segs[segs.length - 1];
  const hx = lastSeg.x1 + (lastSeg.x2 - lastSeg.x1) * 0.72;
  const hz = lastSeg.z1 + (lastSeg.z2 - lastSeg.z1) * 0.72;

  const stars: [number, number][] = [];
  if (segs.length >= 2) {
    stars.push([
      segs[0].x1 + (segs[0].x2 - segs[0].x1) * 0.52,
      segs[0].z1 + (segs[0].z2 - segs[0].z1) * 0.52,
    ]);
    stars.push([
      lastSeg.x1 + (lastSeg.x2 - lastSeg.x1) * 0.28,
      lastSeg.z1 + (lastSeg.z2 - lastSeg.z1) * 0.28,
    ]);
    stars.push([
      lastSeg.x1 + (lastSeg.x2 - lastSeg.x1) * 0.5,
      lastSeg.z1 + (lastSeg.z2 - lastSeg.z1) * 0.5,
    ]);
  } else {
    stars.push(
      [lastSeg.x1 + (hx - lastSeg.x1) * 0.28, lastSeg.z1 + (hz - lastSeg.z1) * 0.28],
      [lastSeg.x1 + (hx - lastSeg.x1) * 0.55, lastSeg.z1 + (hz - lastSeg.z1) * 0.55],
      [lastSeg.x1 + (hx - lastSeg.x1) * 0.78, lastSeg.z1 + (hz - lastSeg.z1) * 0.78]
    );
  }

  return {
    ...probe,
    stars,
    hole: [hx, hz],
  };
}

const LEVELS_BY_DIFF: Record<GolfDifficulty, GolfLevel[]> = {
  easy: [
    buildLevel(
      'e1',
      'easy',
      'Level 1 · Straight Line 180°',
      'Easy Geometry',
      'Straight line = 180°. Known angle = 135°. Set launch angle (180° − 135°) to bounce off the mirror!',
      45,
      [-3.9, 1.35],
      [{ x1: -2.4, z1: -1.8, x2: 0.4, z2: -1.8 }],
      [{ x: -0.4, z: 1.0, w: 1.1, d: 0.35 }],
      2
    ),
    buildLevel(
      'e2',
      'easy',
      'Level 2 · Right Angle 90°',
      'Easy Geometry',
      'A right angle equals 90°. Subtract 58° from 90° to aim cleanly across the mirror!',
      32,
      [-4.0, 1.4],
      [{ x1: -1.2, z1: -1.65, x2: 2.2, z2: -1.65 }],
      [{ x: 0.5, z: 1.3, w: 1.2, d: 0.35 }],
      2
    ),
    buildLevel(
      'e3',
      'easy',
      'Level 3 · Triangle Angle Sum',
      'Easy Geometry',
      'Angles in a triangle add up to 180°. Two angles are 72° and 68°. Find the missing angle!',
      40,
      [-4.1, 1.5],
      [{ x1: -1.8, z1: -1.75, x2: 1.2, z2: -1.75 }],
      [{ x: 1.2, z: 1.45, w: 1.1, d: 0.35 }],
      2
    ),
  ],
  medium: [
    buildLevel(
      'm1',
      'medium',
      'Level 1 · Gradient & Slope',
      'Medium Math · Slopes',
      'A line has gradient m = 1 (rise = run). What angle does it make above the horizontal (+X)?',
      45,
      [-4.0, 1.55],
      [{ x1: -2.2, z1: -1.85, x2: 0.8, z2: -1.85 }],
      [{ x: -0.2, z: 1.1, w: 1.3, d: 0.4 }],
      2
    ),
    buildLevel(
      'm2',
      'medium',
      'Level 2 · Intro SOH-CAH-TOA',
      'Medium Math · Trigonometry',
      'In a right triangle, sin(θ) = 0.5 (opposite = 5, hypotenuse = 10). Set launch angle θ!',
      30,
      [-4.2, 1.45],
      [{ x1: -1.0, z1: -1.65, x2: 2.4, z2: -1.65 }],
      [{ x: -0.5, z: 1.25, w: 1.4, d: 0.4 }],
      2
    ),
    buildLevel(
      'm3',
      'medium',
      'Level 3 · Compass Bearing',
      'Medium Math · Bearings',
      'A compass bearing of 030° is 30° clockwise from North (90°). Find its standard angle from East (+X)!',
      60,
      [-4.1, 1.6],
      [{ x1: -3.2, z1: -1.85, x2: -0.6, z2: -1.85 }],
      [{ x: 0.2, z: 0.9, w: 1.2, d: 0.4 }],
      2
    ),
  ],
  hard: [
    buildLevel(
      'h1',
      'hard',
      'Level 1 · Inverse Tangent (arctan)',
      'Hard Math · Inverse Trig',
      'Target slope vector is (dx = 4, dy = 3). Compute arctan(3/4) rounded to the nearest integer degree!',
      37,
      [-4.2, 1.5],
      [
        { x1: -1.5, z1: -1.8, x2: 1.8, z2: -1.8 },
        { x1: 3.6, z1: -0.6, x2: 3.6, z2: 2.1 },
      ],
      [{ x: 0.2, z: 1.3, w: 1.3, d: 0.4 }],
      2
    ),
    buildLevel(
      'h2',
      'hard',
      'Level 2 · Double Mirror Optics',
      'Hard Math · Vectors',
      'Vector v = (3, 4). Calculate the angle θ = arctan(4/3) above horizontal to double-bounce into the hole!',
      53,
      [-4.0, 1.6],
      [
        { x1: -2.8, z1: -1.9, x2: 0.2, z2: -1.9 },
        { x1: -0.2, z1: 1.9, x2: 2.8, z2: 1.9 },
      ],
      [{ x: 0.3, z: -0.2, w: 0.9, d: 0.4 }],
      2
    ),
    buildLevel(
      'h3',
      'hard',
      'Level 3 · Cosine Rule Angle',
      'Hard Math · Cosine Rule',
      'In a triangle with sides 5, 7, 8, find the angle opposite side 7 using cos(θ) = (5²+8²−7²)/(2·5·8)!',
      60,
      [-4.1, 1.55],
      [
        { x1: -3.2, z1: -1.9, x2: -0.4, z2: -1.9 },
        { x1: -0.6, z1: 1.95, x2: 2.4, z2: 1.95 },
      ],
      [{ x: 0.2, z: 0.1, w: 0.9, d: 0.4 }],
      2
    ),
  ],
};

export function LaserGolf3DView({ onComplete, onExit }: LaserGolf3DViewProps) {
  const [diff, setDiff] = useState<GolfDifficulty>('easy');
  const [levelIdx, setLevelIdx] = useState(0);
  const [angleHistory, setAngleHistory] = useState<number[]>([25]);
  const [histIdx, setHistIdx] = useState(0);
  const [shots, setShots] = useState(0);
  const [firing, setFiring] = useState(false);
  const [lastResult, setLastResult] = useState<RayTraceResult | null>(null);
  const [cleared, setCleared] = useState(false);

  const levels = LEVELS_BY_DIFF[diff];
  const level = levels[levelIdx % levels.length];
  const angle = angleHistory[histIdx] ?? 25;

  const angleRef = useRef(angle);
  angleRef.current = angle;
  const levelRef = useRef(level);
  levelRef.current = level;
  const firingRef = useRef(firing);
  firingRef.current = firing;
  const activeBeamRef = useRef<{ segments: RaySegment[]; progress: number } | null>(null);
  const particlesRef = useRef<Particle3DSystem | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const previewTrace = useMemo(
    () => traceLaser(level, angle, diff === 'easy' ? 1 : 0),
    [angle, diff, level]
  );

  const setAngleTracked = (nextDeg: number) => {
    const clamped = Math.max(-75, Math.min(85, Math.round(nextDeg)));
    if (clamped === angle) return;
    setAngleHistory((prev) => [...prev.slice(0, histIdx + 1), clamped]);
    setHistIdx((i) => i + 1);
  };

  const resetFor = (nextDiff: GolfDifficulty, nextIdx: number) => {
    sfx.click();
    setDiff(nextDiff);
    setLevelIdx(nextIdx);
    setAngleHistory([25]);
    setHistIdx(0);
    setShots(0);
    setFiring(false);
    setLastResult(null);
    setCleared(false);
    activeBeamRef.current = null;
  };

  const fireLaser = () => {
    if (firing || cleared) return;
    sfx.laserFire();
    const res = traceLaser(level, angle, 4);
    setShots((s) => s + 1);
    setFiring(true);
    setLastResult(res);
    activeBeamRef.current = { segments: res.segments, progress: 0 };

    if (res.bounces > 0) {
      window.setTimeout(() => sfx.ricochet(), 220);
    }

    window.setTimeout(() => {
      setFiring(false);
      if (res.hitHole) {
        setCleared(true);
        sfx.victory();
        particlesRef.current?.burst(
          new THREE.Vector3(level.hole[0], 0.55, level.hole[1]),
          0xfacc15,
          36,
          7,
          1.1
        );
        const starCount = res.hitStars.filter(Boolean).length;
        const mult = diff === 'hard' ? 1.8 : diff === 'medium' ? 1.3 : 1;
        onComplete({
          id: `lg_${Date.now().toString(36)}`,
          game: 'laser-golf',
          subject: 'math',
          yearTier: diff === 'hard' ? 'y12-13' : diff === 'medium' ? 'y10-11' : 'y7-9',
          difficulty: diff,
          deckTitle: `Laser Golf (${diff}) · ${level.title}`,
          weakSpotOnly: false,
          victory: true,
          score: Math.round((300 + starCount * 100 - Math.min(shots, 3) * 40) * mult),
          xpEarned: Math.round((65 + starCount * 15) * mult),
          coinsEarned: Math.round((35 + starCount * 10) * mult),
          metaNote: `Hole-in-${shots + 1} · ${starCount}/3 Stars · ${angle}°`,
          answered: shots + 1,
          correct: 1,
          maxStreak: starCount,
          newlyMasteredIds: [],
          missed: [],
          timestamp: Date.now(),
        });
      } else {
        sfx.wrong();
      }
    }, 650);
  };

  // Live 3D Floating Optics Golf Table Scene (`golf_table.glb` + `golf_cannon.glb`)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#58B4F2',
      skyMid: '#B5E2FF',
      skyBottom: '#F5FBFF',
      sunPos: [12, 22, 14],
      shadowBounds: 16,
    });

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 120);
    camera.position.set(-0.2, 8.6, 8.2);
    camera.lookAt(0, 0.2, 0.25);

    const particles = new Particle3DSystem(scene);
    particlesRef.current = particles;

    // Drifting sky clouds & floating rock shards
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const cl = createCloudMesh(0.85 + (i % 3) * 0.25);
      cl.position.set(-14 + i * 5.8, -1.2 + (i % 2) * 3.8, -6 - (i % 3) * 3.2);
      scene.add(cl);
      clouds.push(cl);
    }

    // Load Sculpted Sculta Floating Golf Table
    void preloadModels(['golf_table', 'golf_cannon']).then(async () => {
      const [tableM, cannonM] = await Promise.all([
        instantiateStaticModel('golf_table', undefined, { centerXZ: true, restOnYZero: false }),
        instantiateStaticModel('golf_cannon', 1.45, { centerXZ: true, restOnYZero: true }),
      ]);
      if (disposed) return;
      if (tableM) {
        tableM.scale.set(1.22, 1.0, 1.05);
        tableM.position.y = -0.18;
        scene.add(tableM);
      }
      if (cannonM) {
        cannonHolder.add(cannonM);
      }
    });

    // Crisp Felt Surface Plane on top of table
    const felt = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_X * 2, 0.14, TABLE_Z * 2),
      flatMat(0x2f8f5b, { roughness: 0.82 })
    );
    felt.position.y = 0.15;
    felt.receiveShadow = true;
    scene.add(felt);

    // Cannon Pivot Group
    const cannonHolder = new THREE.Group();
    cannonHolder.position.set(level.cannon[0], 0.24, level.cannon[1]);
    scene.add(cannonHolder);

    // Mirrors
    const mirrorMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      metalness: 0.92,
      roughness: 0.08,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
    });
    const frameMat = flatMat(0x64748b, { metalness: 0.7, roughness: 0.3 });
    for (const m of level.mirrors) {
      const len = Math.hypot(m.x2 - m.x1, m.z2 - m.z1);
      const ang = Math.atan2(m.z2 - m.z1, m.x2 - m.x1);
      const mg = new THREE.Group();
      mg.position.set((m.x1 + m.x2) / 2, 0.56, (m.z1 + m.z2) / 2);
      mg.rotation.y = -ang;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, 0.14), mirrorMat);
      glass.castShadow = true;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(len + 0.16, 0.84, 0.09), frameMat);
      frame.position.z = -0.05;
      mg.add(glass, frame);
      scene.add(mg);
    }

    // Wooden Obstacles
    const woodMat = flatMat(0x8b5a2b, { roughness: 0.75 });
    for (const ob of level.obstacles) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(ob.w, 0.45, ob.d), woodMat);
      mesh.position.set(ob.x, 0.44, ob.z);
      mesh.castShadow = true;
      scene.add(mesh);
    }

    // 3 Spinning Golden Stars
    const starMeshes: THREE.Mesh[] = [];
    const starMat = flatMat(0xfacc15, { metalness: 0.4, roughness: 0.25, emissive: 0xca8a04 });
    for (const [sx, sz] of level.stars) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starMat);
      st.position.set(sx, 0.65, sz);
      st.castShadow = true;
      scene.add(st);
      starMeshes.push(st);
    }

    // Target Hole + Golden Flag
    const holeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.42, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    holeRing.rotation.x = -Math.PI / 2;
    holeRing.position.set(level.hole[0], 0.24, level.hole[1]);
    const holeCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.08, 20),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    holeCup.position.set(level.hole[0], 0.21, level.hole[1]);
    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8),
      flatMat(0xd4a442, { metalness: 0.7, roughness: 0.25 })
    );
    flagPole.position.set(level.hole[0], 0.92, level.hole[1]);
    const flagCloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.34, 0.04),
      flatMat(0xf59e0b, { roughness: 0.5 })
    );
    flagCloth.position.set(level.hole[0] + 0.28, 1.42, level.hole[1]);
    scene.add(holeRing, holeCup, flagPole, flagCloth);

    // Dotted Aim Preview Line
    const aimGeo = new THREE.BufferGeometry();
    const aimMat = new THREE.LineDashedMaterial({
      color: 0xfef08a,
      dashSize: 0.25,
      gapSize: 0.16,
    });
    const aimLine = new THREE.Line(aimGeo, aimMat);
    scene.add(aimLine);

    // Fired Glowing Laser Beam Group
    const beamGroup = new THREE.Group();
    scene.add(beamGroup);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const orbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    orbMesh.visible = false;
    scene.add(orbMesh);

    const resize = () => {
      const p = canvas.parentElement;
      if (!p) return;
      const w = Math.max(1, p.clientWidth);
      const h = Math.max(1, p.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    let lastAimDeg = 9999;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;

      // Rotate cannon barrel smoothly to current angle
      const rad = (angleRef.current * Math.PI) / 180;
      cannonHolder.rotation.y = rad - Math.PI / 2;

      // Rebuild dotted aim line when angle changes
      if (lastAimDeg !== angleRef.current) {
        lastAimDeg = angleRef.current;
        const tr = traceLaser(
          levelRef.current,
          angleRef.current,
          levelRef.current.difficulty === 'easy' ? 1 : 0
        );
        const pts: THREE.Vector3[] = [];
        const maxSegLen =
          levelRef.current.difficulty === 'easy'
            ? 14
            : levelRef.current.difficulty === 'medium'
              ? 4.2
              : 2.1;
        let used = 0;
        for (const s of tr.segments) {
          if (used >= maxSegLen) break;
          const slen = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
          const take = Math.min(slen, maxSegLen - used);
          const f = slen > 1e-4 ? take / slen : 0;
          if (pts.length === 0) pts.push(new THREE.Vector3(s.x1, 0.45, s.z1));
          pts.push(new THREE.Vector3(s.x1 + (s.x2 - s.x1) * f, 0.45, s.z1 + (s.z2 - s.z1) * f));
          used += take;
        }
        aimGeo.setFromPoints(pts);
        aimLine.computeLineDistances();
      }

      // Spin golden stars
      starMeshes.forEach((st, i) => {
        st.rotation.y = t * 2.2 + i;
        st.position.y = 0.65 + Math.sin(t * 3 + i) * 0.1;
      });
      clouds.forEach((cl, i) => {
        cl.position.x += dt * (0.28 + (i % 3) * 0.08);
        if (cl.position.x > 18) cl.position.x = -18;
      });

      // Animate fired beam
      const active = activeBeamRef.current;
      while (beamGroup.children.length > 0) {
        const ch = beamGroup.children.pop() as THREE.Mesh;
        ch.geometry.dispose();
      }
      if (active) {
        active.progress = Math.min(1, active.progress + dt * 1.9);
        const totalSegs = active.segments.length;
        const scaled = active.progress * totalSegs;
        for (let i = 0; i < totalSegs; i++) {
          const frac = Math.max(0, Math.min(1, scaled - i));
          if (frac <= 0) continue;
          const s = active.segments[i];
          const ex = s.x1 + (s.x2 - s.x1) * frac;
          const ez = s.z1 + (s.z2 - s.z1) * frac;
          const len = Math.hypot(ex - s.x1, ez - s.z1);
          if (len > 0.02) {
            const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 8), beamMat);
            cyl.position.set((s.x1 + ex) / 2, 0.5, (s.z1 + ez) / 2);
            cyl.rotation.z = Math.PI / 2;
            cyl.rotation.y = -Math.atan2(ez - s.z1, ex - s.x1);
            beamGroup.add(cyl);
            orbMesh.visible = true;
            orbMesh.position.set(ex, 0.5, ez);
          }
        }
      } else {
        orbMesh.visible = false;
      }

      particles.update(dt);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      aimGeo.dispose();
      aimMat.dispose();
      particles.dispose();
      particlesRef.current = null;
      disposeScene(scene, renderer);
    };
  }, [level]);

  const starsCollected = lastResult?.hitStars.filter(Boolean).length ?? 0;

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Top Action Strip (Matches Reference Image 2!) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Games
          </button>
          <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--sf-text)]">
            <Crosshair className="h-4 w-4 text-blue-500" />
            Laser Golf · Mathematics
          </span>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-0.5">
            {(['easy', 'medium', 'hard'] as GolfDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => resetFor(d, 0)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition cursor-pointer ${
                  diff === d
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={histIdx <= 0}
            onClick={() => {
              sfx.click();
              setHistIdx((i) => Math.max(0, i - 1));
            }}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Rewind
          </button>
          <button
            type="button"
            disabled={histIdx >= angleHistory.length - 1}
            onClick={() => {
              sfx.click();
              setHistIdx((i) => Math.min(angleHistory.length - 1, i + 1));
            }}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
          >
            Forward
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </button>
        </div>
      </div>

      {/* Main 3D Floating Optics Golf Viewport */}
      <div className="relative flex-1 overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Top-Center Floating Math Clue Card (Matches Reference Image 2!) */}
        <div className="pointer-events-auto absolute top-4 left-1/2 w-[560px] max-w-[calc(100vw-2rem)] -translate-x-1/2">
          <div className="hud-light rounded-2xl px-5 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                {level.title}
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                {level.clueTitle} · Hole {levelIdx + 1}/{levels.length}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-semibold leading-snug text-slate-800">
              {level.clueText}
            </p>
          </div>
        </div>

        {/* Bottom-Left Shot / Par / Stars Pill */}
        <div className="hud-light absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl px-4 py-2 text-xs font-extrabold text-slate-800 shadow-md">
          <span className="tabular-nums">Shot: {shots}</span>
          <span className="text-slate-300">·</span>
          <span className="tabular-nums">Par: {level.par}</span>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-0.5">
            {[0, 1, 2].map((i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < starsCollected
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-slate-200 text-slate-300'
                }`}
              />
            ))}
          </span>
        </div>

        {/* Bottom-Right Tactile Circular Protractor Dial & FIRE! Button (Matches Reference Image 2!) */}
        <div className="hud-light pointer-events-auto absolute right-4 bottom-4 w-56 rounded-3xl p-4 shadow-xl">
          <div className="relative mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-amber-500/80 bg-gradient-to-b from-amber-50 to-white shadow-inner">
            {/* Protractor Outer-Rim Angle Pointer SVG (Keeps center degree readout 100% clear!) */}
            <svg viewBox="0 0 120 120" className="pointer-events-none absolute inset-0 h-full w-full">
              <circle cx="60" cy="60" r="53" fill="none" stroke="#d97706" strokeWidth="1.5" strokeDasharray="3 5" />
              <line
                x1={60 + Math.cos((angle * Math.PI) / 180) * 38}
                y1={60 - Math.sin((angle * Math.PI) / 180) * 38}
                x2={60 + Math.cos((angle * Math.PI) / 180) * 53}
                y2={60 - Math.sin((angle * Math.PI) / 180) * 53}
                stroke="#2563eb"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle
                cx={60 + Math.cos((angle * Math.PI) / 180) * 53}
                cy={60 - Math.sin((angle * Math.PI) / 180) * 53}
                r="3.5"
                fill="#2563eb"
              />
            </svg>

            <span className="text-[10px] font-bold uppercase text-slate-500">Angle</span>
            <span className="font-display text-2xl font-bold tabular-nums text-slate-900">
              {angle}°
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAngleTracked(angle - 1)}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Decrease angle"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setAngleTracked(angle + 1)}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Increase angle"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={-45}
            max={80}
            value={angle}
            onChange={(e) => setAngleTracked(Number(e.target.value))}
            className="mt-3 w-full accent-amber-500 cursor-pointer"
            aria-label="Launch angle slider"
          />

          <button
            type="button"
            disabled={firing || cleared}
            onClick={fireLaser}
            className="btn-tactile btn-primary-gold mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-sm font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Flame className="h-4 w-4" />
            {firing ? 'FIRING…' : 'FIRE!'}
          </button>

          {previewTrace.bounces > 0 && diff === 'easy' && (
            <div className="mt-1.5 text-center text-[10px] font-bold text-emerald-700">
              Mirror reflection detected!
            </div>
          )}
        </div>

        {/* Hole Cleared Victory Overlay */}
        {cleared && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="studio-card animate-pop w-full max-w-md rounded-3xl p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-slate-950">
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-[var(--sf-text)]">
                Hole Cleared in {shots} Shot{shots > 1 ? 's' : ''}!
              </h2>
              <p className="mt-1 text-xs text-[var(--sf-muted)]">
                Exact angle {angle}° hit the target with {starsCollected}/3 stars!
              </p>
              <div className="mt-5 flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => resetFor(diff, levelIdx)}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-4 py-2.5 text-xs font-bold text-[var(--sf-text)] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => resetFor(diff, (levelIdx + 1) % levels.length)}
                  className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  Next Hole
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
