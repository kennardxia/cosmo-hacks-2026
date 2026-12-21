import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  RefreshCw,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { GameSessionResult } from '../../types';
import {
  Particle3DSystem,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import { instantiateStaticModel, preloadModels } from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

type VaultDifficulty = 'easy' | 'medium' | 'hard';

interface VaultDefuse3DViewProps {
  onComplete: (session: GameSessionResult) => void;
  onExit: () => void;
}

interface WireOption {
  color: 'red' | 'blue' | 'yellow' | 'green';
  hex: number;
  label: string;
}

interface VaultPuzzle {
  difficulty: VaultDifficulty;
  timeLimitSec: number;
  // Module 1: Binary / Representation switches
  bitCount: 4 | 8;
  mod1Prompt: string;
  mod1Hint: string;
  mod1TargetBits: number[]; // MSB first
  // Module 2: Wire Cutter (Logic / CS)
  mod2Prompt: string;
  mod2GateLabel: string;
  wires: WireOption[];
  correctWireIdx: number;
  // Module 3: Rotating Brass Cipher / Algorithm Dial
  mod3Prompt: string;
  mod3Hint: string;
  dialValues: string[];
  correctDialIdx: number;
}

interface BriefcaseState {
  bits: number[];
  cutWires: boolean[];
  dialIdx: number;
  mod1Solved: boolean;
  mod2Solved: boolean;
  mod3Solved: boolean;
}

const WIRE_COLORS: { color: WireOption['color']; hex: number; css: string }[] = [
  { color: 'red', hex: 0xef4444, css: 'bg-rose-500' },
  { color: 'blue', hex: 0x3b82f6, css: 'bg-blue-500' },
  { color: 'yellow', hex: 0xeab308, css: 'bg-amber-400' },
  { color: 'green', hex: 0x22c55e, css: 'bg-emerald-500' },
];

function toBits(val: number, len: 4 | 8): number[] {
  const unsigned = val < 0 ? (256 + val) & 0xff : val & ((1 << len) - 1);
  const out: number[] = [];
  for (let i = len - 1; i >= 0; i--) {
    out.push((unsigned >> i) & 1);
  }
  return out;
}

function generateVaultPuzzle(diff: VaultDifficulty): VaultPuzzle {
  if (diff === 'easy') {
    const target = 3 + Math.floor(Math.random() * 13); // 3..15
    const bits = toBits(target, 4);

    const easyGates: { prompt: string; gate: string; labels: [string, string, string, string]; ans: number }[] = [
      {
        prompt: 'Cut the wire whose AND gate outputs 1.',
        gate: 'AND GATE',
        labels: ['0 AND 1', '1 AND 1', '0 AND 0', '1 AND 0'],
        ans: 1,
      },
      {
        prompt: 'Cut the wire whose OR gate outputs 0.',
        gate: 'OR GATE',
        labels: ['1 OR 0', '1 OR 1', '0 OR 0', '0 OR 1'],
        ans: 2,
      },
      {
        prompt: 'Cut the wire showing an INPUT device.',
        gate: 'HARDWARE I/O',
        labels: ['Monitor', 'Speaker', 'Printer', 'Keyboard'],
        ans: 3,
      },
      {
        prompt: 'Cut the wire whose NOT gate outputs 1.',
        gate: 'NOT GATE',
        labels: ['NOT 0', 'NOT 1', '1 AND 0', '0 AND 1'],
        ans: 0,
      },
    ];
    const g = easyGates[Math.floor(Math.random() * easyGates.length)];

    const shift = 1 + Math.floor(Math.random() * 5);
    const plainIdx = Math.floor(Math.random() * 14); // A..N
    const cipherChar = String.fromCharCode(65 + plainIdx + shift);
    const plainChar = String.fromCharCode(65 + plainIdx);
    const dialChoices: string[] = [];
    for (let i = 0; i < 8; i++) {
      dialChoices.push(String.fromCharCode(65 + ((plainIdx - 3 + i + 26) % 26)));
    }
    const correctDialIdx = dialChoices.indexOf(plainChar);

    return {
      difficulty: diff,
      timeLimitSec: 120,
      bitCount: 4,
      mod1Prompt: `Set 4-Bit Binary Switches to Decimal ${target}`,
      mod1Hint: 'Weights left to right: 8 · 4 · 2 · 1',
      mod1TargetBits: bits,
      mod2Prompt: g.prompt,
      mod2GateLabel: g.gate,
      wires: WIRE_COLORS.map((w, i) => ({ color: w.color, hex: w.hex, label: g.labels[i] })),
      correctWireIdx: g.ans,
      mod3Prompt: `Caesar Dial: Shift "${cipherChar}" back by -${shift}`,
      mod3Hint: `Rotate brass dial to the decoded letter (${cipherChar} - ${shift})`,
      dialValues: dialChoices,
      correctDialIdx,
    };
  }

  if (diff === 'medium') {
    const useHex = Math.random() > 0.45;
    const target = 22 + Math.floor(Math.random() * 215);
    const hexStr = '0x' + target.toString(16).toUpperCase().padStart(2, '0');
    const bits = toBits(target, 8);

    const medGates: { prompt: string; gate: string; labels: [string, string, string, string]; ans: number }[] = [
      {
        prompt: 'Cut the wire where XOR output equals 1.',
        gate: 'XOR GATE',
        labels: ['0 XOR 0', '1 XOR 1', '1 XOR 0', '0 AND 1'],
        ans: 2,
      },
      {
        prompt: 'Cut the wire where NAND output equals 0.',
        gate: 'NAND GATE',
        labels: ['1 NAND 1', '1 NAND 0', '0 NAND 1', '0 NAND 0'],
        ans: 0,
      },
      {
        prompt: 'Cut the wire where NOR output equals 1.',
        gate: 'NOR GATE',
        labels: ['1 NOR 0', '0 NOR 1', '1 NOR 1', '0 NOR 0'],
        ans: 3,
      },
      {
        prompt: 'Cut the byte with VALID EVEN parity (even number of 1s).',
        gate: 'EVEN PARITY',
        labels: ['10110000', '11010010', '11100000', '10000011'],
        ans: 1,
      },
    ];
    const g = medGates[Math.floor(Math.random() * medGates.length)];

    const words: [string, number, string][] = [
      ['KHOOR', 3, 'H'],
      ['FDVH', 3, 'C'],
      ['FUBSWR', 3, 'C'],
      ['ELQDU\\', 3, 'B'],
      ['YDXOW', 3, 'V'],
      ['ORJLF', 3, 'L'],
    ];
    const pick = words[Math.floor(Math.random() * words.length)];
    const startCode = pick[2].charCodeAt(0) - 65;
    const dialChoices: string[] = [];
    for (let i = 0; i < 8; i++) {
      dialChoices.push(String.fromCharCode(65 + ((startCode - 2 + i + 26) % 26)));
    }

    return {
      difficulty: diff,
      timeLimitSec: 95,
      bitCount: 8,
      mod1Prompt: useHex
        ? `Set 8-Bit Binary Switches to Hex ${hexStr}`
        : `Set 8-Bit Binary Switches to Decimal ${target}`,
      mod1Hint: useHex
        ? 'High nibble (128..16) + Low nibble (8..1)'
        : 'Weights: 128 · 64 · 32 · 16 · 8 · 4 · 2 · 1',
      mod1TargetBits: bits,
      mod2Prompt: g.prompt,
      mod2GateLabel: g.gate,
      wires: WIRE_COLORS.map((w, i) => ({ color: w.color, hex: w.hex, label: g.labels[i] })),
      correctWireIdx: g.ans,
      mod3Prompt: `Caesar Cipher: First letter of "${pick[0]}" with Shift -${pick[1]}`,
      mod3Hint: `Decode first letter "${pick[0][0]}" backward by ${pick[1]}`,
      dialValues: dialChoices,
      correctDialIdx: dialChoices.indexOf(pick[2]),
    };
  }

  // HARD: 8-bit Two's Complement + Trace Table / SQL Wire + RPN / Hash Mod Dial
  const negTarget = -(6 + Math.floor(Math.random() * 88)); // -6 to -93
  const bits = toBits(negTarget, 8);

  const hardWires: { prompt: string; gate: string; labels: [string, string, string, string]; ans: number }[] = [
    {
      prompt: 'Trace: x=2; for i=1..3: x = x*2 + 1. Cut final x!',
      gate: 'TRACE TABLE',
      labels: ['x = 15', 'x = 23', 'x = 19', 'x = 31'],
      ans: 1, // 2->5->11->23
    },
    {
      prompt: 'Cut the safe parameterized SQL wire (prevents SQL injection).',
      gate: 'SQL FIREWALL',
      labels: [
        'WHERE id=" + u',
        'WHERE id=?',
        'OR 1=1 --',
        'DROP TABLE u',
      ],
      ans: 1,
    },
    {
      prompt: 'De Morgan: NOT(A OR B) is logically identical to which wire?',
      gate: 'DE MORGAN',
      labels: ['(NOT A) OR B', 'A AND (NOT B)', '(NOT A) AND (NOT B)', 'NOT(A AND B)'],
      ans: 2,
    },
    {
      prompt: 'Binary search on 1024 sorted items: worst-case comparisons?',
      gate: 'O(log n)',
      labels: ['10', '512', '32', '1024'],
      ans: 0,
    },
  ];
  const g = hardWires[Math.floor(Math.random() * hardWires.length)];

  const a = 3 + Math.floor(Math.random() * 5);
  const b = 2 + Math.floor(Math.random() * 4);
  const c = 2 + Math.floor(Math.random() * 3);
  const rpnAns = (a + b) * c;
  const modBase = 7;
  const hashKey = 24 + Math.floor(Math.random() * 40);
  const useRpn = Math.random() > 0.4;
  const ansNum = useRpn ? rpnAns : hashKey % modBase;
  const dialValues: string[] = [];
  for (let i = 0; i < 8; i++) {
    dialValues.push(String(Math.max(0, ansNum - 3 + i)));
  }
  const uniqueDial = Array.from(new Set(dialValues));
  while (uniqueDial.length < 8) {
    uniqueDial.push(String(ansNum + uniqueDial.length + 2));
  }

  return {
    difficulty: diff,
    timeLimitSec: 80,
    bitCount: 8,
    mod1Prompt: `Set 8-Bit Two's Complement for ${negTarget}`,
    mod1Hint: 'MSB weight is -128; add positive weights (64..1) to reach target.',
    mod1TargetBits: bits,
    mod2Prompt: g.prompt,
    mod2GateLabel: g.gate,
    wires: WIRE_COLORS.map((w, i) => ({ color: w.color, hex: w.hex, label: g.labels[i] })),
    correctWireIdx: g.ans,
    mod3Prompt: useRpn
      ? `Evaluate RPN: "${a} ${b} + ${c} *"`
      : `Hash Table Bucket: Compute ${hashKey} mod ${modBase}`,
    mod3Hint: useRpn
      ? 'Push operands, add first two, then multiply by the third.'
      : `Find the remainder when ${hashKey} is divided by ${modBase}.`,
    dialValues: uniqueDial,
    correctDialIdx: uniqueDial.indexOf(String(ansNum)),
  };
}

function initialBriefcaseState(puzzle: VaultPuzzle): BriefcaseState {
  return {
    bits: Array(puzzle.bitCount).fill(0),
    cutWires: [false, false, false, false],
    dialIdx: 0,
    mod1Solved: false,
    mod2Solved: false,
    mod3Solved: false,
  };
}

function bitsMatch(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function makeLedTimerTexture(timeSec: number, danger: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);

  const m = Math.floor(Math.max(0, timeSec) / 60);
  const s = Math.floor(Math.max(0, timeSec) % 60);
  const txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  ctx.fillStyle = danger ? '#fb7185' : '#ef4444';
  ctx.font = 'bold 58px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function VaultDefuse3DView({ onComplete, onExit }: VaultDefuse3DViewProps) {
  const [diff, setDiff] = useState<VaultDifficulty>('medium');
  const [puzzle, setPuzzle] = useState<VaultPuzzle>(() => generateVaultPuzzle('medium'));
  const [history, setHistory] = useState<BriefcaseState[]>(() => [initialBriefcaseState(puzzle)]);
  const [histIdx, setHistIdx] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(puzzle.timeLimitSec);
  const [outcome, setOutcome] = useState<'playing' | 'defused' | 'exploded'>('playing');
  const [banner, setBanner] = useState<string>('Flip switches, cut the valid wire, and align the brass dial!');

  const state = history[histIdx] ?? initialBriefcaseState(puzzle);
  const stateRef = useRef(state);
  stateRef.current = state;
  const puzzleRef = useRef(puzzle);
  puzzleRef.current = puzzle;
  const outcomeRef = useRef(outcome);
  outcomeRef.current = outcome;
  const strikesRef = useRef(strikes);
  strikesRef.current = strikes;
  const timeLeftRef = useRef(timeLeft);
  timeLeftRef.current = timeLeft;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle3DSystem | null>(null);
  const sessionLoggedRef = useRef(false);

  const resetPuzzle = useCallback((nextDiff: VaultDifficulty) => {
    sfx.click();
    const nextP = generateVaultPuzzle(nextDiff);
    setDiff(nextDiff);
    setPuzzle(nextP);
    setHistory([initialBriefcaseState(nextP)]);
    setHistIdx(0);
    setStrikes(0);
    setTimeLeft(nextP.timeLimitSec);
    setOutcome('playing');
    setBanner('New cyber-briefcase armed! Inspect the Mission Briefing to defuse.');
    sessionLoggedRef.current = false;
  }, []);

  const pushState = useCallback(
    (next: BriefcaseState) => {
      setHistory((prev) => [...prev.slice(0, histIdx + 1), next]);
      setHistIdx((i) => i + 1);
    },
    [histIdx]
  );

  const finishRun = useCallback(
    (won: boolean, reason: string) => {
      if (outcomeRef.current !== 'playing') return;
      outcomeRef.current = won ? 'defused' : 'exploded';
      setOutcome(won ? 'defused' : 'exploded');
      setBanner(reason);
      if (won) sfx.victory();
      else sfx.defeat();

      if (!sessionLoggedRef.current) {
        sessionLoggedRef.current = true;
        const mult = diff === 'hard' ? 1.8 : diff === 'medium' ? 1.3 : 1;
        const remBonus = won ? Math.round(timeLeftRef.current * 4) : 0;
        onComplete({
          id: `vlt_${Date.now().toString(36)}`,
          game: 'vault-defuse',
          subject: 'cs',
          yearTier: diff === 'hard' ? 'y12-13' : diff === 'medium' ? 'y10-11' : 'y7-9',
          difficulty: diff,
          deckTitle: `Vault Defuse 3D (${diff})`,
          weakSpotOnly: false,
          victory: won,
          score: won ? Math.round((450 + remBonus - strikesRef.current * 60) * mult) : 0,
          xpEarned: won ? Math.round(95 * mult) : 20,
          coinsEarned: won ? Math.round(55 * mult) : 8,
          metaNote: won
            ? `Defused with ${Math.ceil(timeLeftRef.current)}s left · ${strikesRef.current} strikes`
            : reason,
          answered: 3,
          correct:
            (stateRef.current.mod1Solved ? 1 : 0) +
            (stateRef.current.mod2Solved ? 1 : 0) +
            (stateRef.current.mod3Solved ? 1 : 0),
          maxStreak: won ? 3 : 0,
          newlyMasteredIds: [],
          missed: [],
          timestamp: Date.now(),
        });
      }
    },
    [diff, onComplete]
  );

  const checkAllSolved = useCallback(
    (st: BriefcaseState) => {
      if (st.mod1Solved && st.mod2Solved && st.mod3Solved) {
        finishRun(true, 'VAULT DEFUSED! All 3 Computer Science modules disarmed.');
      }
    },
    [finishRun]
  );

  const triggerStrike = useCallback(
    (msg: string) => {
      sfx.wrong();
      const nextStrikes = strikesRef.current + 1;
      setStrikes(nextStrikes);
      setBanner(`STRIKE ${nextStrikes}/3 — ${msg}`);
      if (nextStrikes >= 3) {
        finishRun(false, '3 Strikes reached — Vault locked down!');
      }
    },
    [finishRun]
  );

  const toggleBit = useCallback(
    (bitIdx: number) => {
      if (outcomeRef.current !== 'playing') return;
      sfx.click();
      const cur = stateRef.current;
      const nextBits = [...cur.bits];
      nextBits[bitIdx] = nextBits[bitIdx] ? 0 : 1;
      const solved = bitsMatch(nextBits, puzzleRef.current.mod1TargetBits);
      if (solved && !cur.mod1Solved) {
        sfx.correct(1);
        setBanner('Module 1 Binary Switches DISARMED!');
      }
      const nextState: BriefcaseState = {
        ...cur,
        bits: nextBits,
        mod1Solved: solved,
      };
      pushState(nextState);
      checkAllSolved(nextState);
    },
    [checkAllSolved, pushState]
  );

  const cutWire = useCallback(
    (wireIdx: number) => {
      if (outcomeRef.current !== 'playing') return;
      const cur = stateRef.current;
      if (cur.cutWires[wireIdx] || cur.mod2Solved) return;
      sfx.wireCut();
      particlesRef.current?.burst(new THREE.Vector3(-0.35 + wireIdx * 0.24, 0.55, 0.3), 0xfbbf24, 16, 4.5, 0.6);

      const nextCut = [...cur.cutWires];
      nextCut[wireIdx] = true;
      const isRight = wireIdx === puzzleRef.current.correctWireIdx;
      const nextState: BriefcaseState = {
        ...cur,
        cutWires: nextCut,
        mod2Solved: isRight ? true : cur.mod2Solved,
      };
      pushState(nextState);

      if (isRight) {
        sfx.correct(2);
        setBanner('Module 2 Logic Wire cleanly snipped — DISARMED!');
        checkAllSolved(nextState);
      } else {
        triggerStrike(`Wrong wire cut (${puzzleRef.current.wires[wireIdx].label})!`);
      }
    },
    [checkAllSolved, pushState, triggerStrike]
  );

  const stepDial = useCallback(
    (delta: number) => {
      if (outcomeRef.current !== 'playing') return;
      sfx.click();
      const cur = stateRef.current;
      const n = puzzleRef.current.dialValues.length;
      const nextIdx = (cur.dialIdx + delta + n) % n;
      const nextState: BriefcaseState = {
        ...cur,
        dialIdx: nextIdx,
      };
      pushState(nextState);
    },
    [pushState]
  );

  const lockDial = useCallback(() => {
    if (outcomeRef.current !== 'playing') return;
    const cur = stateRef.current;
    if (cur.mod3Solved) return;
    if (cur.dialIdx === puzzleRef.current.correctDialIdx) {
      sfx.correct(3);
      const nextState: BriefcaseState = { ...cur, mod3Solved: true };
      pushState(nextState);
      setBanner('Module 3 Brass Cipher Dial UNLOCKED!');
      checkAllSolved(nextState);
    } else {
      triggerStrike(
        `Dial value "${puzzleRef.current.dialValues[cur.dialIdx]}" did not match the cipher!`
      );
    }
  }, [checkAllSolved, pushState, triggerStrike]);

  const canRewind = histIdx > 0 && outcome === 'playing';
  const canForward = histIdx < history.length - 1 && outcome === 'playing';

  const handleRewind = useCallback(() => {
    if (histIdx <= 0 || outcomeRef.current !== 'playing') return;
    sfx.click();
    setHistIdx((i) => Math.max(0, i - 1));
    setBanner('Rewound briefcase action.');
  }, [histIdx]);

  const handleForward = useCallback(() => {
    if (histIdx >= history.length - 1 || outcomeRef.current !== 'playing') return;
    sfx.click();
    setHistIdx((i) => Math.min(history.length - 1, i + 1));
    setBanner('Reapplied briefcase action.');
  }, [histIdx, history.length]);

  // Ctrl+Z / Ctrl+Y keyboard rewind/forward
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleRewind();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleForward();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleForward, handleRewind]);

  // Countdown Timer
  useEffect(() => {
    if (outcome !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => finishRun(false, 'Time expired — Briefcase timer hit 00:00!'), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finishRun, outcome]);

  // 3D Sculpted Briefcase Scene (`vault_briefcase.glb` + Interactive 3D Switches, Wires, Dial & LEDs!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#CBD5E1',
      skyMid: '#E2E8F0',
      skyBottom: '#F8FAFC',
      sunPos: [8, 15, 11],
      shadowBounds: 10,
    });
    const warmDeskLight = new THREE.PointLight(0xffe0b2, 1.35, 18);
    warmDeskLight.position.set(-4.5, 5.5, 4.2);
    scene.add(warmDeskLight);

    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
    camera.position.set(-0.35, 5.1, 6.2);
    camera.lookAt(0, 0.45, 0.35);

    const particles = new Particle3DSystem(scene);
    particlesRef.current = particles;

    // Warm Wooden Studio Workbench Table
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.5, 10),
      flatMat(0xb07c4f, { roughness: 0.72 })
    );
    desk.position.y = -0.25;
    desk.receiveShadow = true;
    scene.add(desk);

    // Subtle Blueprint Mat Prop on left of workbench (like Reference Image 3!)
    const blueprint = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.0),
      flatMat(0x2563eb, { roughness: 0.85 })
    );
    blueprint.rotation.x = -Math.PI / 2;
    blueprint.rotation.z = 0.24;
    blueprint.position.set(-4.4, 0.02, 1.2);
    scene.add(blueprint);

    // Load Sculpted Sculta Cyber-Briefcase `.glb` (9.0 × 5.7 raw -> scale 0.54 = crisp 4.86 × 3.08 desk case!)
    const caseRoot = new THREE.Group();
    scene.add(caseRoot);
    void preloadModels(['vault_briefcase']).then(async () => {
      const model = await instantiateStaticModel('vault_briefcase', undefined, {
        centerXZ: true,
        restOnYZero: true,
      });
      if (disposed || !model) return;
      model.scale.setScalar(0.54);
      caseRoot.add(model);
    });

    // Interactive 3D Pickable Objects Overlayed precisely into the 0.54-scaled Briefcase Bays (deck y ≈ 0.58)
    const pickables: THREE.Object3D[] = [];

    // 1. Top 3D LED Countdown Display + 3 Strike LEDs
    let timerTex = makeLedTimerTexture(timeLeftRef.current, false);
    const timerMat = new THREE.MeshBasicMaterial({ map: timerTex });
    const timerPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.38), timerMat);
    timerPlane.position.set(-0.52, 0.72, -1.04);
    timerPlane.rotation.x = -Math.PI / 2 + 0.12;
    scene.add(timerPlane);

    const strikeLeds: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.08, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000 })
      );
      led.position.set(0.45 + i * 0.3, 0.7, -1.04);
      scene.add(led);
      strikeLeds.push(led);
    }

    // 2. Module 1: 4 or 8 Interactive 3D Binary Toggle Switches (Left Bay: x in [-2.0, -0.85])
    const switchMeshes: { lever: THREE.Mesh; led: THREE.Mesh }[] = [];
    const bitCount = puzzle.bitCount;
    for (let i = 0; i < bitCount; i++) {
      const cols = bitCount === 4 ? 2 : 4;
      const r = Math.floor(i / cols);
      const c = i % cols;
      const sx = -1.98 + (cols === 2 ? c * 0.54 + 0.25 : c * 0.35);
      const sz = -0.15 + r * 0.68;

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.11, 0.08, 12),
        flatMat(0x94a3b8, { metalness: 0.7, roughness: 0.3 })
      );
      base.position.set(sx, 0.62, sz);
      base.userData = { kind: 'bit', idx: i };
      scene.add(base);
      pickables.push(base);

      const lever = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.24, 0.075),
        flatMat(0xe2e8f0, { metalness: 0.6, roughness: 0.25 })
      );
      lever.position.set(sx, 0.73, sz);
      lever.userData = { kind: 'bit', idx: i };
      scene.add(lever);
      pickables.push(lever);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.06, 0.13),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x000000 })
      );
      led.position.set(sx, 0.65, sz - 0.18);
      led.userData = { kind: 'bit', idx: i };
      scene.add(led);
      pickables.push(led);
      switchMeshes.push({ lever, led });
    }

    // 3. Module 2: 4 Curved 3D Cuttable Logic Wires (Center Bay: x in [-0.55, 0.55])
    const wireMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const wx = -0.42 + i * 0.28;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx, 0.61, -0.35),
        new THREE.Vector3(wx, 0.98, 0.12),
        new THREE.Vector3(wx, 0.61, 0.62),
      ]);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.052, 8, false),
        flatMat(WIRE_COLORS[i].hex, { roughness: 0.4 })
      );
      wire.castShadow = true;
      wire.userData = { kind: 'wire', idx: i };
      scene.add(wire);
      pickables.push(wire);
      wireMeshes.push(wire);
    }

    // 4. Module 3: Rotating Brass Cipher Dial (Right Bay: x ≈ 1.48)
    const dialGroup = new THREE.Group();
    dialGroup.position.set(1.48, 0.65, 0.16);
    const dialRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.14, 24),
      flatMat(0xd4a442, { metalness: 0.65, roughness: 0.3 })
    );
    dialRim.userData = { kind: 'dial' };
    const dialKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.24, 16),
      flatMat(0xf5c85b, { metalness: 0.72, roughness: 0.24 })
    );
    dialKnob.position.y = 0.14;
    dialKnob.userData = { kind: 'dial' };
    const pointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.42),
      flatMat(0x0f172a, { roughness: 0.4 })
    );
    pointer.position.set(0, 0.16, -0.26);
    pointer.userData = { kind: 'dial' };
    dialGroup.add(dialRim, dialKnob, pointer);
    scene.add(dialGroup);
    pickables.push(dialRim, dialKnob, pointer);

    // Raycaster for direct 3D interaction on the briefcase!
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (!hits.length) return;
      const data = hits[0].object.userData as { kind?: string; idx?: number };
      if (data.kind === 'bit' && typeof data.idx === 'number') toggleBit(data.idx);
      else if (data.kind === 'wire' && typeof data.idx === 'number') cutWire(data.idx);
      else if (data.kind === 'dial') stepDial(1);
    };
    canvas.addEventListener('pointerdown', onPointerDown);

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

    let lastRenderedSec = -1;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const cur = stateRef.current;
      // Sync 3D switch levers & cyan LEDs
      switchMeshes.forEach((sw, i) => {
        const on = cur.bits[i] === 1;
        const targetRot = on ? -0.45 : 0.45;
        sw.lever.rotation.x += (targetRot - sw.lever.rotation.x) * Math.min(1, dt * 16);
        const m = sw.led.material as THREE.MeshStandardMaterial;
        m.color.setHex(on ? 0x38bdf8 : 0x1e293b);
        m.emissive.setHex(on ? 0x0ea5e9 : 0x000000);
      });

      // Sync cut wires
      wireMeshes.forEach((w, i) => {
        w.visible = !cur.cutWires[i];
      });

      // Sync brass dial rotation
      const targetAngle = -(cur.dialIdx / Math.max(1, puzzleRef.current.dialValues.length)) * Math.PI * 2;
      dialGroup.rotation.y += (targetAngle - dialGroup.rotation.y) * Math.min(1, dt * 12);

      // Sync strike LEDs
      strikeLeds.forEach((led, i) => {
        const lit = i < strikesRef.current;
        const m = led.material as THREE.MeshStandardMaterial;
        m.color.setHex(lit ? 0xf43f5e : 0x334155);
        m.emissive.setHex(lit ? 0xe11d48 : 0x000000);
      });

      // Sync LED timer canvas texture once per second
      const secNow = Math.ceil(timeLeftRef.current);
      if (secNow !== lastRenderedSec) {
        lastRenderedSec = secNow;
        timerTex.dispose();
        timerTex = makeLedTimerTexture(secNow, secNow <= 20);
        timerMat.map = timerTex;
        timerMat.needsUpdate = true;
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
      canvas.removeEventListener('pointerdown', onPointerDown);
      timerTex.dispose();
      particles.dispose();
      particlesRef.current = null;
      disposeScene(scene, renderer);
    };
  }, [cutWire, puzzle.bitCount, stepDial, toggleBit]);

  const bitWeights = useMemo(
    () =>
      puzzle.bitCount === 4
        ? [8, 4, 2, 1]
        : puzzle.difficulty === 'hard'
          ? [-128, 64, 32, 16, 8, 4, 2, 1]
          : [128, 64, 32, 16, 8, 4, 2, 1],
    [puzzle.bitCount, puzzle.difficulty]
  );

  const currentBinaryValue = useMemo(
    () => state.bits.reduce((sum, bit, i) => sum + bit * bitWeights[i], 0),
    [bitWeights, state.bits]
  );

  const fmtTime = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(
    timeLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Top Action Strip (Matches Reference Image 3!) */}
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
            <Cpu className="h-4 w-4 text-indigo-500" />
            Vault Defuse · Computer Science
          </span>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] p-0.5">
            {(['easy', 'medium', 'hard'] as VaultDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => resetPuzzle(d)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition cursor-pointer ${
                  diff === d
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-xl border px-3 py-1 font-mono text-xs font-extrabold tabular-nums ${
              timeLeft <= 20
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-500'
                : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-text)]'
            }`}
          >
            {fmtTime}
          </span>
          <button
            type="button"
            disabled={!canRewind}
            onClick={handleRewind}
            title="Rewind last briefcase action (Ctrl+Z)"
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Rewind
          </button>
          <button
            type="button"
            disabled={!canForward}
            onClick={handleForward}
            title="Forward / Redo action (Ctrl+Y)"
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] disabled:opacity-40 cursor-pointer"
          >
            Forward
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cancel Game
          </button>
        </div>
      </div>

      {/* Main 3D Briefcase Viewport + Floating Mission Briefing & Tactile Module Controls */}
      <div className="relative flex-1 overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full cursor-pointer" />

        {/* Right Floating MISSION BRIEFING · DEFUSE PROTOCOL Card (Matches Reference Image 3!) */}
        <div className="pointer-events-auto absolute top-4 right-4 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 text-slate-100 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
              Mission Briefing · Defuse Protocol
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              {3 - strikes} left
            </span>
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-start gap-2">
              {state.mod1Solved ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              <div>
                <div className="font-bold text-white">Module 1: {puzzle.mod1Prompt}</div>
                <div className="text-[11px] text-slate-400">{puzzle.mod1Hint}</div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              {state.mod2Solved ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              )}
              <div>
                <div className="font-bold text-white">Module 2: {puzzle.mod2GateLabel}</div>
                <div className="text-[11px] text-slate-300">{puzzle.mod2Prompt}</div>
              </div>
            </div>

            <div className="flex items-start gap-2">
              {state.mod3Solved ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              )}
              <div>
                <div className="font-bold text-white">Module 3: {puzzle.mod3Prompt}</div>
                <div className="text-[11px] text-slate-400">{puzzle.mod3Hint}</div>
              </div>
            </div>
          </div>

          <div className="mt-3 border-t border-slate-700/80 pt-2 text-[11px] font-semibold text-slate-300">
            {banner}
          </div>
        </div>

        {/* Outcome Overlay */}
        {outcome !== 'playing' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="studio-card animate-pop w-full max-w-md rounded-3xl p-6 text-center shadow-2xl">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white ${
                  outcome === 'defused' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {outcome === 'defused' ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <ShieldAlert className="h-7 w-7" />
                )}
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-[var(--sf-text)]">
                {outcome === 'defused' ? 'Briefcase Defused!' : 'Security Lockdown!'}
              </h2>
              <p className="mt-1 text-xs text-[var(--sf-muted)]">{banner}</p>
              <div className="mt-5 flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onExit}
                  className="btn-tactile rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-4 py-2.5 text-xs font-bold text-[var(--sf-text)] cursor-pointer"
                >
                  Back to Games
                </button>
                <button
                  type="button"
                  onClick={() => resetPuzzle(diff)}
                  className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Next Briefcase
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Docked Tactile Control Deck (Mirrors 3D Clicks for Zero-Friction Precision!) */}
        <div className="pointer-events-auto absolute inset-x-4 bottom-3.5 grid gap-3 lg:grid-cols-12">
          {/* Mod 1 Switches */}
          <div className="studio-card rounded-2xl border border-[var(--sf-border)] p-3 lg:col-span-5">
            <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-[var(--sf-text)]">
                1. BINARY SWITCHES ({state.bits.join('')})
              </span>
              <span className="rounded-full bg-blue-500/12 px-2 py-0.5 tabular-nums text-blue-600 dark:text-blue-300">
                Value: {currentBinaryValue}
              </span>
            </div>
            <div
              className={`grid gap-1.5 ${puzzle.bitCount === 4 ? 'grid-cols-4' : 'grid-cols-8'}`}
            >
              {state.bits.map((bit, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleBit(i)}
                  className={`btn-tactile flex flex-col items-center rounded-xl border-2 border-b-4 py-1.5 text-[10px] font-extrabold transition cursor-pointer ${
                    bit === 1
                      ? 'border-sky-500 bg-sky-500 text-white'
                      : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)]'
                  }`}
                >
                  <span>{bitWeights[i]}</span>
                  <span className="mt-0.5 font-mono text-xs">{bit}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mod 2 Wire Cutter */}
          <div className="studio-card rounded-2xl border border-[var(--sf-border)] p-3 lg:col-span-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-[var(--sf-text)]">2. CUT LOGIC WIRE</span>
              <span className="text-[var(--sf-muted)]">{puzzle.mod2GateLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {puzzle.wires.map((w, i) => {
                const isCut = state.cutWires[i];
                const badgeBg = WIRE_COLORS[i].css;
                return (
                  <button
                    key={w.color}
                    type="button"
                    disabled={isCut || state.mod2Solved}
                    onClick={() => cutWire(i)}
                    className={`btn-tactile flex items-center gap-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-2 text-left text-[11px] font-bold text-[var(--sf-text)] transition hover:border-blue-500 disabled:opacity-45 cursor-pointer`}
                  >
                    <span className={`h-3 w-3 shrink-0 rounded-full ${badgeBg}`} />
                    <span className="truncate">{isCut ? 'SNIPPED' : w.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mod 3 Brass Dial */}
          <div className="studio-card flex flex-col justify-between rounded-2xl border border-[var(--sf-border)] p-3 lg:col-span-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-[var(--sf-text)]">3. BRASS DIAL</span>
              <span className="text-amber-600 dark:text-amber-300">
                {state.mod3Solved ? 'LOCKED ✓' : 'ALIGN & LOCK'}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                disabled={state.mod3Solved}
                onClick={() => stepDial(-1)}
                className="btn-tactile flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-text)] cursor-pointer disabled:opacity-40"
                aria-label="Rotate dial left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex h-10 flex-1 items-center justify-center rounded-xl border-2 border-amber-500/40 bg-amber-500/12 font-display text-lg font-bold text-[var(--sf-text)]">
                {puzzle.dialValues[state.dialIdx]}
              </div>
              <button
                type="button"
                disabled={state.mod3Solved}
                onClick={() => stepDial(1)}
                className="btn-tactile flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-text)] cursor-pointer disabled:opacity-40"
                aria-label="Rotate dial right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={state.mod3Solved}
                onClick={lockDial}
                className="btn-tactile btn-primary-gold h-10 rounded-xl px-3 font-display text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                Lock
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
