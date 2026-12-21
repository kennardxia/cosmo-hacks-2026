import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  BookOpen,
  Check,
  ChevronRight,
  Eraser,
  FlaskConical,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { GameSessionResult, PlayerProgress } from '../../types';
import {
  ALCHEMY_ELEMENTS,
  ALCHEMY_ELEMENT_MAP,
  ALCHEMY_STARTERS,
  CLEAN_ALCHEMY_RECIPES,
  findSmartHint,
  isElementExhausted,
  lookupAlchemyMix,
  type AlchemyCategory,
} from '../../data/alchemyRecipes';
import {
  Particle3DSystem,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import { instantiateStaticModel, preloadModels } from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

interface AlchemyLab3DViewProps {
  progress: PlayerProgress;
  onUpdateDiscovered: (discovered: string[], bonusXp?: number, bonusCoins?: number) => void;
  onLogMilestone: (session: GameSessionResult) => void;
}

interface WorkbenchStep {
  slotA: string | null;
  slotB: string | null;
  lastResultId: string | null;
  message: string;
}

const CAT_META: Record<
  AlchemyCategory,
  { label: string; badge: string; dot: string }
> = {
  chemistry: {
    label: 'Chemistry',
    badge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
    dot: 'bg-sky-500',
  },
  biology: {
    label: 'Biology',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  physics: {
    label: 'Physics',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
    dot: 'bg-amber-500',
  },
  earth: {
    label: 'Earth & Space',
    badge: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    dot: 'bg-indigo-500',
  },
};

const MILESTONES = [15, 30, 60, 100, 140, ALCHEMY_ELEMENTS.length];

export function AlchemyLab3DView({
  progress,
  onUpdateDiscovered,
  onLogMilestone,
}: AlchemyLab3DViewProps) {
  const discovered = progress.alchemyDiscovered;
  const discoveredSet = useMemo(() => new Set(discovered), [discovered]);

  const [catFilter, setCatFilter] = useState<'all' | AlchemyCategory>('all');
  const [search, setSearch] = useState('');
  const [steps, setSteps] = useState<WorkbenchStep[]>([
    {
      slotA: null,
      slotB: null,
      lastResultId: null,
      message: 'Click or drag two Science elements into the 3D Cauldron to react!',
    },
  ]);
  const [stepIdx, setStepIdx] = useState(0);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [showCodex, setShowCodex] = useState(false);
  const [codexFilter, setCodexFilter] = useState<'all' | AlchemyCategory>('all');
  const [codexSearch, setCodexSearch] = useState('');
  const [codexShowLocked, setCodexShowLocked] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [celebration, setCelebration] = useState<string | null>(null);

  const curStep = steps[stepIdx] ?? steps[0];
  const slotARef = useRef<string | null>(curStep.slotA);
  slotARef.current = curStep.slotA;
  const slotBRef = useRef<string | null>(curStep.slotB);
  slotBRef.current = curStep.slotB;

  const liquidColorRef = useRef<number>(0x22d3ee);
  const particlesRef = useRef<Particle3DSystem | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const smartHint = useMemo(() => findSmartHint(discoveredSet), [discoveredSet]);

  const pushStep = useCallback(
    (next: WorkbenchStep) => {
      setSteps((prev) => [...prev.slice(0, stepIdx + 1), next]);
      setStepIdx((i) => i + 1);
    },
    [stepIdx]
  );

  const performMix = useCallback(
    (idA: string, idB: string) => {
      const elA = ALCHEMY_ELEMENT_MAP[idA];
      const elB = ALCHEMY_ELEMENT_MAP[idB];
      if (!elA || !elB) return;

      const recipe = lookupAlchemyMix(idA, idB);
      if (!recipe) {
        sfx.bubble();
        particlesRef.current?.burst(new THREE.Vector3(0, 1.35, 0), 0x94a3b8, 12, 3.5, 0.7);
        pushStep({
          slotA: idA,
          slotB: idB,
          lastResultId: null,
          message: `No known reaction between ${elA.name} + ${elB.name}. Try another pair or click Smart Hint!`,
        });
        return;
      }

      const resultEl = ALCHEMY_ELEMENT_MAP[recipe.result];
      if (!resultEl) return;

      const colNum = parseInt(resultEl.colorHex.replace('#', ''), 16) || 0x38bdf8;
      liquidColorRef.current = colNum;
      particlesRef.current?.burst(new THREE.Vector3(0, 1.45, 0), colNum, 32, 6.2, 1.05);
      particlesRef.current?.shockwave(new THREE.Vector3(0, 1.35, 0), colNum, 2.4, 0.5);

      const isNew = !discoveredSet.has(resultEl.id);
      if (isNew) {
        sfx.alchemyDiscover();
        const nextList = [...discovered, resultEl.id];
        onUpdateDiscovered(nextList, 25, 12);
        setHintLevel(0);

        if (MILESTONES.includes(nextList.length)) {
          sfx.victory();
          setCelebration(`Milestone Reached: ${nextList.length}/${ALCHEMY_ELEMENTS.length} Discoveries!`);
          window.setTimeout(() => setCelebration(null), 4000);
          onLogMilestone({
            id: `alc_${Date.now().toString(36)}`,
            game: 'alchemy',
            subject: 'science',
            yearTier: 'y10-11',
            deckTitle: `Science Alchemy Lab · ${nextList.length}/${ALCHEMY_ELEMENTS.length}`,
            weakSpotOnly: false,
            victory: true,
            score: nextList.length * 50,
            xpEarned: 60,
            coinsEarned: 35,
            metaNote: `Unlocked ${resultEl.name} (${nextList.length} total)`,
            answered: nextList.length,
            correct: nextList.length,
            maxStreak: nextList.length,
            newlyMasteredIds: [],
            missed: [],
            timestamp: Date.now(),
          });
        }
      } else {
        sfx.bubble();
      }

      pushStep({
        slotA: idA,
        slotB: idB,
        lastResultId: resultEl.id,
        message: isNew
          ? `NEW DISCOVERY! ${elA.name} + ${elB.name} → ${resultEl.name} (${resultEl.symbol})`
          : `Synthesised ${resultEl.name}: ${elA.name} + ${elB.name}`,
      });
    },
    [discovered, discoveredSet, onLogMilestone, onUpdateDiscovered, pushStep]
  );

  const handleSelectElement = (id: string) => {
    sfx.click();
    // If both slots already filled (from a previous reaction), start fresh in Slot A!
    if (!curStep.slotA || (curStep.slotA && curStep.slotB)) {
      pushStep({
        slotA: id,
        slotB: null,
        lastResultId: null,
        message: `Loaded ${ALCHEMY_ELEMENT_MAP[id]?.name} into Slot A. Pick a second element to combine!`,
      });
      return;
    }
    performMix(curStep.slotA, id);
  };

  const handleClearWorkbench = () => {
    sfx.click();
    pushStep({
      slotA: null,
      slotB: null,
      lastResultId: null,
      message: 'Workbench cleared. Select or drag two Science elements to react.',
    });
  };

  const handleResetProgress = () => {
    sfx.click();
    onUpdateDiscovered([...ALCHEMY_STARTERS], 0, 0);
    setSteps([
      {
        slotA: null,
        slotB: null,
        lastResultId: null,
        message: 'Experiment progress reset to the 6 foundational Science starters.',
      },
    ]);
    setStepIdx(0);
    setHintLevel(0);
    setConfirmReset(false);
  };

  // Filtered unlocked inventory list
  const visibleInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discovered
      .map((id) => ALCHEMY_ELEMENT_MAP[id])
      .filter((el): el is NonNullable<typeof el> => Boolean(el))
      .filter((el) => catFilter === 'all' || el.category === catFilter)
      .filter(
        (el) =>
          !q ||
          el.name.toLowerCase().includes(q) ||
          el.symbol.toLowerCase().includes(q) ||
          el.desc.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catFilter, discovered, search]);

  // Filtered Discovery Codex recipes
  const codexRecipes = useMemo(() => {
    const q = codexSearch.trim().toLowerCase();
    return CLEAN_ALCHEMY_RECIPES.filter((r) => {
      const resEl = ALCHEMY_ELEMENT_MAP[r.result];
      if (!resEl) return false;
      if (codexFilter !== 'all' && resEl.category !== codexFilter) return false;
      const unlocked = discoveredSet.has(r.result);
      if (!codexShowLocked && !unlocked) return false;
      if (!q) return true;
      const aEl = ALCHEMY_ELEMENT_MAP[r.a];
      const bEl = ALCHEMY_ELEMENT_MAP[r.b];
      return (
        resEl.name.toLowerCase().includes(q) ||
        resEl.symbol.toLowerCase().includes(q) ||
        (unlocked &&
          ((aEl?.name.toLowerCase().includes(q) ?? false) ||
            (bEl?.name.toLowerCase().includes(q) ?? false)))
      );
    });
  }, [codexFilter, codexSearch, codexShowLocked, discoveredSet]);

  // Live 3D Sculpted Alchemy Workbench (`alchemy_desk.glb`) + Bubbling Cauldron & Floating Orbs!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#93C5FD',
      skyMid: '#DBEAFE',
      skyBottom: '#FEF3C7',
      sunPos: [8, 14, 12],
      shadowBounds: 12,
    });

    const hearthLight = new THREE.PointLight(0xff8c42, 1.8, 12);
    hearthLight.position.set(0, 1.1, 1.6);
    scene.add(hearthLight);

    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 80);
    camera.position.set(0.3, 4.1, 5.9);
    camera.lookAt(0, 1.15, 0);

    const particles = new Particle3DSystem(scene);
    particlesRef.current = particles;

    // Warm Lab Floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.8, 0.3, 24),
      flatMat(0xd6cfc2, { roughness: 0.88 })
    );
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    scene.add(floor);

    // Load Sculpted Sculta Alchemy Desk `.glb`
    void preloadModels(['alchemy_desk']).then(async () => {
      const deskModel = await instantiateStaticModel('alchemy_desk', 2.4, {
        centerXZ: true,
        restOnYZero: true,
      });
      if (disposed || !deskModel) return;
      scene.add(deskModel);
    });

    // Glowing Bubbling Cauldron Potion Surface
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const liquidDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.5, 0.08, 20), liquidMat);
    liquidDisc.position.set(0, 1.32, 0.04);
    scene.add(liquidDisc);

    // Floating Slot A & Slot B Ingredient Orbs
    const orbAMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const orbA = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), orbAMat);
    orbA.position.set(-1.35, 2.05, 0.2);
    orbA.visible = false;
    scene.add(orbA);

    const orbBMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const orbB = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), orbBMat);
    orbB.position.set(1.35, 2.05, 0.2);
    orbB.visible = false;
    scene.add(orbB);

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

    const targetCol = new THREE.Color(0x22d3ee);
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let bubbleAcc = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      bubbleAcc += dt;

      // Gentle liquid color transition & shimmer
      targetCol.setHex(liquidColorRef.current);
      liquidMat.color.lerp(targetCol, Math.min(1, dt * 4));
      liquidMat.emissive.lerp(targetCol, Math.min(1, dt * 4));
      liquidDisc.position.y = 1.31 + Math.sin(t * 3.5) * 0.015;
      hearthLight.intensity = 1.65 + Math.sin(t * 7.2) * 0.22;

      // Ambient rising cauldron bubbles
      if (bubbleAcc > 0.38) {
        bubbleAcc = 0;
        const bx = (Math.random() - 0.5) * 0.65;
        const bz = (Math.random() - 0.5) * 0.65;
        particles.burst(new THREE.Vector3(bx, 1.38, bz), liquidColorRef.current, 1, 1.3, 0.85);
      }

      // Update floating Ingredient Orbs
      const aEl = slotARef.current ? ALCHEMY_ELEMENT_MAP[slotARef.current] : null;
      const bEl = slotBRef.current ? ALCHEMY_ELEMENT_MAP[slotBRef.current] : null;
      if (aEl) {
        orbA.visible = true;
        orbA.position.y = 2.02 + Math.sin(t * 2.8) * 0.1;
        orbA.rotation.y = t * 1.4;
        orbAMat.color.set(aEl.colorHex);
        orbAMat.emissive.set(aEl.colorHex);
      } else {
        orbA.visible = false;
      }

      if (bEl) {
        orbB.visible = true;
        orbB.position.y = 2.02 + Math.cos(t * 2.8) * 0.1;
        orbB.rotation.y = -t * 1.4;
        orbBMat.color.set(bEl.colorHex);
        orbBMat.emissive.set(bEl.colorHex);
      } else {
        orbB.visible = false;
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
      particles.dispose();
      particlesRef.current = null;
      disposeScene(scene, renderer);
    };
  }, []);

  const resultEl = curStep.lastResultId ? ALCHEMY_ELEMENT_MAP[curStep.lastResultId] : null;
  const pct = Math.round((discovered.length / ALCHEMY_ELEMENTS.length) * 100);

  return (
    <div className="flex h-[calc(100vh-54px)] flex-col overflow-hidden bg-[var(--sf-bg)]">
      {/* Top Lab Control Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface)] px-4 py-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-display text-base font-bold text-[var(--sf-text)]">
            <FlaskConical className="h-4.5 w-4.5 text-emerald-500" />
            Science Alchemy Lab
          </span>
          <span className="rounded-full bg-emerald-500/12 px-3 py-0.5 tabular-nums text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
            {discovered.length} / {ALCHEMY_ELEMENTS.length} Discovered ({pct}%)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setHintLevel((h) => (h >= 2 ? 1 : ((h + 1) as 1 | 2)));
            }}
            disabled={!smartHint}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/12 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-40 cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Smart Hint
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              setShowCodex(true);
            }}
            className="btn-tactile btn-primary-blue inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Combination List / Codex
          </button>

          <button
            type="button"
            disabled={stepIdx <= 0}
            onClick={() => {
              sfx.click();
              setStepIdx((i) => Math.max(0, i - 1));
            }}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Rewind
          </button>
          <button
            type="button"
            disabled={stepIdx >= steps.length - 1}
            onClick={() => {
              sfx.click();
              setStepIdx((i) => Math.min(steps.length - 1, i + 1));
            }}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] disabled:opacity-40 cursor-pointer"
          >
            Forward
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClearWorkbench}
            className="btn-tactile inline-flex items-center gap-1 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--sf-text)] hover:bg-[var(--sf-surface-2)] cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Desk
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            title="Reset Experiment Progress"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split: Left Element Shelf + Right Live 3D Cauldron Workbench */}
      <div className="grid flex-1 overflow-hidden lg:grid-cols-12">
        {/* Left: Searchable & Category-Filtered Science Inventory */}
        <aside className="flex flex-col overflow-hidden border-r border-[var(--sf-border)] bg-[var(--sf-surface)] p-3.5 lg:col-span-4 xl:col-span-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--sf-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search elements (e.g. Water, DNA)..."
              className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] py-2 pr-3 pl-9 text-xs font-semibold text-[var(--sf-text)] placeholder:text-[var(--sf-muted)] focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {(['all', 'chemistry', 'biology', 'physics', 'earth'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-lg px-2 py-1 text-[10.5px] font-bold transition cursor-pointer ${
                  catFilter === cat
                    ? 'bg-blue-600 text-white'
                    : 'bg-[var(--sf-surface-2)] text-[var(--sf-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {cat === 'all' ? 'All' : CAT_META[cat].label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-2">
              {visibleInventory.map((el) => {
                const exhausted = isElementExhausted(el.id, discoveredSet);
                const selected = curStep.slotA === el.id || curStep.slotB === el.id;
                return (
                  <button
                    key={el.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', el.id);
                    }}
                    onClick={() => handleSelectElement(el.id)}
                    title={el.desc}
                    className={`btn-tactile relative flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] hover:border-blue-400'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className="inline-block rounded-md px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white shadow-xs"
                        style={{ backgroundColor: el.colorHex }}
                      >
                        {el.symbol}
                      </span>
                      {exhausted && (
                        <span
                          title="All recipes using this element discovered!"
                          className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300"
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate w-full text-xs font-bold text-[var(--sf-text)]">
                      {el.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Full 3D Cauldron Workbench + Drop Zone + Reaction HUD */}
        <section
          className={`relative flex flex-col overflow-hidden lg:col-span-8 xl:col-span-9 ${
            dragOver ? 'ring-4 ring-inset ring-emerald-400' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const droppedId = e.dataTransfer.getData('text/plain');
            if (droppedId && ALCHEMY_ELEMENT_MAP[droppedId]) {
              handleSelectElement(droppedId);
            }
          }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Smart Hint Floating Toast */}
          {hintLevel > 0 && smartHint && (
            <div className="animate-pop absolute top-4 left-4 right-4 z-10 mx-auto max-w-lg rounded-2xl border-2 border-amber-400/60 bg-amber-50/95 px-4 py-3 text-xs font-semibold text-amber-950 shadow-lg backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display font-bold">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  Smart Hint ({hintLevel === 1 ? 'Nudge' : 'Full Pair'})
                </span>
                <button
                  type="button"
                  onClick={() => setHintLevel(0)}
                  className="text-amber-700 hover:text-amber-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1">
                {hintLevel === 1
                  ? `Try combining ${ALCHEMY_ELEMENT_MAP[smartHint.a]?.name} with another unlocked element (click Smart Hint again to reveal both).`
                  : `Combine ${ALCHEMY_ELEMENT_MAP[smartHint.a]?.name} + ${ALCHEMY_ELEMENT_MAP[smartHint.b]?.name} to discover a new ${CAT_META[ALCHEMY_ELEMENT_MAP[smartHint.result]?.category ?? 'chemistry'].label} item!`}
              </p>
            </div>
          )}

          {/* Milestone Celebration Toast */}
          {celebration && (
            <div className="animate-pop absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-emerald-600 px-5 py-2 font-display text-sm font-bold text-white shadow-xl">
              <Sparkles className="mr-1.5 inline h-4 w-4" />
              {celebration}
            </div>
          )}

          {/* Bottom Reaction Slots & Scientific Explanation Panel */}
          <div className="pointer-events-auto absolute inset-x-4 bottom-4 mx-auto max-w-3xl rounded-3xl border border-[var(--sf-border)] bg-[var(--sf-surface)]/92 p-4 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Slot A + Slot B -> Result */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex h-11 min-w-[110px] items-center justify-center rounded-xl border-2 border-dashed border-blue-400/60 bg-[var(--sf-surface-2)] px-3 text-xs font-bold text-[var(--sf-text)]">
                  {curStep.slotA ? ALCHEMY_ELEMENT_MAP[curStep.slotA]?.name : 'Slot A'}
                </div>
                <span className="font-display text-lg font-bold text-[var(--sf-muted)]">+</span>
                <div className="flex h-11 min-w-[110px] items-center justify-center rounded-xl border-2 border-dashed border-amber-400/60 bg-[var(--sf-surface-2)] px-3 text-xs font-bold text-[var(--sf-text)]">
                  {curStep.slotB ? ALCHEMY_ELEMENT_MAP[curStep.slotB]?.name : 'Slot B'}
                </div>
                <span className="font-display text-lg font-bold text-[var(--sf-muted)]">→</span>
                <div
                  className={`flex h-11 min-w-[140px] items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-extrabold ${
                    resultEl
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)] text-[var(--sf-muted)]'
                  }`}
                >
                  {resultEl ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      {resultEl.name} ({resultEl.symbol})
                    </>
                  ) : (
                    'Reaction Result'
                  )}
                </div>
              </div>

              {curStep.slotA && curStep.slotB && (
                <button
                  type="button"
                  onClick={handleClearWorkbench}
                  className="rounded-xl bg-[var(--sf-surface-2)] px-3 py-1.5 text-[11px] font-bold text-[var(--sf-muted)] hover:text-[var(--sf-text)] cursor-pointer"
                >
                  Mix Again
                </button>
              )}
            </div>

            <div className="mt-2.5 text-xs font-bold text-[var(--sf-text)]">{curStep.message}</div>
            {resultEl && (
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--sf-muted)]">
                <strong className="text-[var(--sf-text)]">Science Fact:</strong> {resultEl.desc}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* COMBINATION LIST / DISCOVERY CODEX MODAL */}
      {showCodex && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="studio-card animate-pop flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--sf-text)]">
                  Science Combination List &amp; Discovery Codex
                </h2>
                <p className="text-xs text-[var(--sf-muted)]">
                  {discovered.length} of {ALCHEMY_ELEMENTS.length} elements unlocked across{' '}
                  {CLEAN_ALCHEMY_RECIPES.length} verified Science combinations.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Codex"
                onClick={() => setShowCodex(false)}
                className="rounded-full p-1.5 text-[var(--sf-muted)] hover:bg-[var(--sf-surface)] hover:text-[var(--sf-text)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sf-border)] px-6 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'chemistry', 'biology', 'physics', 'earth'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCodexFilter(c)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      codexFilter === c
                        ? 'bg-blue-600 text-white'
                        : 'bg-[var(--sf-surface-2)] text-[var(--sf-muted)]'
                    }`}
                  >
                    {c === 'all' ? 'All Disciplines' : CAT_META[c].label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--sf-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={codexShowLocked}
                    onChange={(e) => setCodexShowLocked(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Show Locked Hints
                </label>
                <input
                  type="text"
                  value={codexSearch}
                  onChange={(e) => setCodexSearch(e.target.value)}
                  placeholder="Filter recipes..."
                  className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--sf-text)] focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {codexRecipes.map((r, i) => {
                  const resEl = ALCHEMY_ELEMENT_MAP[r.result];
                  const aEl = ALCHEMY_ELEMENT_MAP[r.a];
                  const bEl = ALCHEMY_ELEMENT_MAP[r.b];
                  const unlocked = discoveredSet.has(r.result);
                  const canCraftNow = discoveredSet.has(r.a) && discoveredSet.has(r.b);
                  return (
                    <div
                      key={`${r.result}-${i}`}
                      className={`rounded-2xl border p-3 text-xs ${
                        unlocked
                          ? 'border-emerald-500/35 bg-emerald-500/8'
                          : 'border-[var(--sf-border)] bg-[var(--sf-surface-2)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[var(--sf-text)]">
                          {unlocked ? `${resEl.name} (${resEl.symbol})` : `??? (${CAT_META[resEl.category].label})`}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${CAT_META[resEl.category].badge}`}
                        >
                          {CAT_META[resEl.category].label}
                        </span>
                      </div>

                      <div className="mt-1 font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        {unlocked
                          ? `${aEl?.name} + ${bEl?.name} = ${resEl.name}`
                          : canCraftNow
                            ? `Craftable Now! ${aEl?.name} + ???`
                            : `Requires discovering earlier elements`}
                      </div>

                      {unlocked && (
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--sf-muted)]">
                          {resEl.desc}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Experiment Progress */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="studio-card animate-pop w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-[var(--sf-text)]">
              Reset Science Alchemy Progress?
            </h3>
            <p className="mt-1.5 text-xs text-[var(--sf-muted)]">
              This returns your Alchemy Lab to the 6 foundational starter elements. Your Quiz XP,
              Coins, and Study History stay untouched.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-4 py-2 text-xs font-bold text-[var(--sf-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetProgress}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Yes, Reset Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
