import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Boxes, Check, Coins, Lock, Move3d, Play, Shield, Sparkles } from 'lucide-react';
import type { HeroSkinId, PlayerProgress } from '../types';
import { HERO_SKINS, HERO_SKIN_MAP } from '../config/skins';
import {
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';
import {
  instantiateHeroActor,
  instantiateMonsterActor,
  instantiateStaticModel,
  type AnimatedActor,
  type ModelName,
} from '../three/assetLoader';

interface VaultViewProps {
  progress: PlayerProgress;
  onUnlockOrEquip: (skinId: HeroSkinId) => { unlockedNow: boolean; error?: string };
}

type GalleryItem = {
  id: string;
  name: string;
  tool: 'Sculta + BoneDry' | 'Sculta 3D';
  category: string;
  desc: string;
  model: ModelName;
  isAnimated: boolean;
  clips?: string[];
  targetHeight: number;
};

const ARMORY_GALLERY: GalleryItem[] = [
  {
    id: 'enemy_dragon',
    name: 'Dragon Warlord Boss',
    tool: 'Sculta + BoneDry',
    category: 'TD Boss',
    desc: 'Multi-part lofted Sculta dragon rigged in BoneDry with synchronized flapping bat-wings & sweeping tail.',
    model: 'enemy_dragon',
    isAnimated: true,
    clips: ['fly'],
    targetHeight: 1.25,
  },
  {
    id: 'boss_colossus',
    name: 'Relic Colossus Boss',
    tool: 'Sculta + BoneDry',
    category: 'Boss Raid',
    desc: 'Giant armored guardian with crowned war-helm, glowing furnace core, greatsword & 5 packed BoneDry clips.',
    model: 'boss_colossus',
    isAnimated: true,
    clips: ['idle', 'walk', 'attack', 'hit', 'fall'],
    targetHeight: 2.4,
  },
  {
    id: 'enemy_orc',
    name: 'Orc Warbrute',
    tool: 'Sculta + BoneDry',
    category: 'Enemy Rig',
    desc: 'Broad-shouldered spiked armor brute wielding a double-headed battle axe, animated in BoneDry.',
    model: 'enemy_orc',
    isAnimated: true,
    clips: ['walk', 'attack', 'hit'],
    targetHeight: 2.2,
  },
  {
    id: 'enemy_knight',
    name: 'Dread Iron Knight',
    tool: 'Sculta + BoneDry',
    category: 'Enemy Rig',
    desc: 'Horned greathelm raider carrying a golden tower shield and halberd.',
    model: 'enemy_knight',
    isAnimated: true,
    clips: ['walk', 'attack', 'hit'],
    targetHeight: 2.2,
  },
  {
    id: 'enemy_goblin',
    name: 'Goblin Scout',
    tool: 'Sculta + BoneDry',
    category: 'Enemy Rig',
    desc: 'Fast, pointy-eared raider with curved blade and wooden buckler.',
    model: 'enemy_goblin',
    isAnimated: true,
    clips: ['run', 'walk', 'hit'],
    targetHeight: 1.9,
  },
  {
    id: 'castle_keep',
    name: 'Citadel Stronghold',
    tool: 'Sculta 3D',
    category: 'Architecture',
    desc: 'Crenellated curtain wall, arched gatehouse, 4 conical watchtowers & curved sheet royal banner.',
    model: 'castle_keep',
    isAnimated: false,
    targetHeight: 2.5,
  },
  {
    id: 'tower_archer',
    name: 'Archer Watchtower',
    tool: 'Sculta 3D',
    category: 'TD Tower',
    desc: 'Buttressed octagonal masonry with cut doorway, timber balcony brackets & mounted ballista.',
    model: 'tower_archer',
    isAnimated: false,
    targetHeight: 2.5,
  },
  {
    id: 'tower_cannon',
    name: 'Cannon Bastion',
    tool: 'Sculta 3D',
    category: 'TD Tower',
    desc: 'Crenellated stone drum, iron collar, wheeled timber carriage, cannonballs & flared bronze mortar.',
    model: 'tower_cannon',
    isAnimated: false,
    targetHeight: 2.3,
  },
  {
    id: 'tower_ice',
    name: 'Frost Obelisk',
    tool: 'Sculta 3D',
    category: 'TD Tower',
    desc: 'Hexagonal glacier sanctuary cradling a glowing crystal spire & twin tilted frost rings.',
    model: 'tower_ice',
    isAnimated: false,
    targetHeight: 2.5,
  },
  {
    id: 'tower_lightning',
    name: 'Storm Spire',
    tool: 'Sculta 3D',
    category: 'TD Tower',
    desc: 'Stepped obsidian citadel with curved brass arc pylons, triple induction coils & plasma orb.',
    model: 'tower_lightning',
    isAnimated: false,
    targetHeight: 2.5,
  },
];

const HERO_CLIPS = ['idle', 'run', 'jump', 'attack', 'hit', 'fall'] as const;

export function VaultView({ progress, onUnlockOrEquip }: VaultViewProps) {
  const [tab, setTab] = useState<'heroes' | 'gallery'>('heroes');
  const [previewSkin, setPreviewSkin] = useState<HeroSkinId>(progress.equippedSkin);
  const [previewGalleryId, setPreviewGalleryId] = useState<string>(ARMORY_GALLERY[0].id);
  const [activeClip, setActiveClip] = useState<string>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorRef = useRef<AnimatedActor | null>(null);

  const skinSpec = HERO_SKIN_MAP[previewSkin];
  const gallerySpec = ARMORY_GALLERY.find((g) => g.id === previewGalleryId) ?? ARMORY_GALLERY[0];
  const isUnlocked = progress.unlockedSkins.includes(previewSkin);
  const isEquipped = progress.equippedSkin === previewSkin;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#164E63',
      skyMid: '#3190BF',
      skyBottom: '#FDE6B1',
      sunPos: [9, 15, 11],
      shadowBounds: 10,
    });

    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
    const isWideDragon = tab === 'gallery' && gallerySpec.id === 'enemy_dragon';
    camera.position.set(0, isWideDragon ? 2.75 : 2.35, isWideDragon ? 7.2 : 5.6);
    camera.lookAt(0, isWideDragon ? 1.55 : 1.25, 0);

    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 2.2, 0.55, 10),
      flatMat(0x525d66, { roughness: 0.85 })
    );
    pedBase.position.y = -0.28;
    pedBase.receiveShadow = true;
    scene.add(pedBase);

    const trimColor = tab === 'heroes' ? skinSpec.trimHex : 0xf5b731;
    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.62, 0.16, 10),
      flatMat(trimColor, { metalness: 0.5, roughness: 0.32 })
    );
    pedTop.position.y = 0.04;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    const turntable = new THREE.Group();
    turntable.position.y = 0.12;
    scene.add(turntable);

    let currentActor: AnimatedActor | null = null;

    void (async () => {
      if (tab === 'heroes') {
        const actor = await instantiateHeroActor(previewSkin, 2.2);
        if (disposed) {
          actor.dispose();
          return;
        }
        currentActor = actor;
        actorRef.current = actor;
        actor.play('idle', 0.01);
        turntable.add(actor.group);
        setActiveClip('idle');
      } else if (gallerySpec.isAnimated) {
        const defaultClip = gallerySpec.clips?.[0] ?? 'idle';
        const actor = await instantiateMonsterActor(
          gallerySpec.model as
            | 'enemy_goblin'
            | 'enemy_orc'
            | 'enemy_knight'
            | 'enemy_dragon'
            | 'boss_colossus',
          'orc',
          {
            targetHeight: gallerySpec.targetHeight,
            defaultClip,
            keepOriginalMaterials: true,
          }
        );
        if (disposed) {
          actor.dispose();
          return;
        }
        currentActor = actor;
        actorRef.current = actor;
        actor.play(defaultClip, 0.01);
        // Auto-fit wide winged models cleanly above the turntable pedestal
        const box = new THREE.Box3().setFromObject(actor.group);
        const sz = box.getSize(new THREE.Vector3());
        const maxSpan = Math.max(sz.x, sz.z, 0.01);
        if (maxSpan > 3.1) {
          actor.group.scale.multiplyScalar(3.1 / maxSpan);
        }
        if (gallerySpec.id === 'enemy_dragon') {
          actor.group.position.y = 0.72;
        }
        turntable.add(actor.group);
        setActiveClip(defaultClip);
      } else {
        const model = await instantiateStaticModel(gallerySpec.model, gallerySpec.targetHeight);
        if (disposed || !model) return;
        turntable.add(model);
      }
    })();

    let rotY = -0.35;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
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
    let t = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      if (!dragging) rotY += dt * 0.45;
      turntable.rotation.y = rotY;
      currentActor?.update(dt, t, 0.35, 0);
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
      currentActor?.dispose();
      actorRef.current = null;
      disposeScene(scene, renderer);
    };
  }, [gallerySpec, previewSkin, skinSpec.trimHex, tab]);

  const handlePlayClip = (clip: string) => {
    setActiveClip(clip);
    const a = actorRef.current;
    if (!a) return;
    if (clip === 'jump' || clip === 'attack' || clip === 'hit' || clip === 'fall') {
      a.playOneShot(clip, clip === 'fall' ? 1.2 : 0.65, 0.08);
    } else {
      a.play(clip, 0.12);
    }
  };

  const handleSkinAction = () => {
    const res = onUnlockOrEquip(previewSkin);
    if (res.error) setNotice(res.error);
    else if (res.unlockedNow) setNotice(`Unlocked & equipped ${skinSpec.name}!`);
    else setNotice(`Equipped ${skinSpec.name} across all 3D worlds!`);
  };

  const availableClips =
    tab === 'heroes' ? [...HERO_CLIPS] : gallerySpec.isAnimated ? (gallerySpec.clips ?? []) : [];

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Left Floating Info & BoneDry Animation Controller */}
      <div className="pointer-events-none absolute top-4 left-4 flex max-w-sm flex-col gap-2.5">
        {/* Mode Switcher: Hero Skins vs Sculta/BoneDry Armory Gallery */}
        <div className="pointer-events-auto hud-panel inline-flex w-fit gap-1 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab('heroes')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              tab === 'heroes'
                ? 'bg-[#F5B731] text-[#1A1204]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            6 Hero Skins
          </button>
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              tab === 'gallery'
                ? 'bg-[#38BDF8] text-[#071D2B]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            3D Model Gallery
          </button>
        </div>

        <div className="pointer-events-auto hud-panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                tab === 'heroes'
                  ? skinSpec.rarityBadge
                  : 'border-sky-400/45 bg-sky-500/20 text-sky-200'
              }`}
            >
              {tab === 'heroes' ? skinSpec.rarity : `${gallerySpec.tool} · ${gallerySpec.category}`}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-200">
              <Move3d className="h-3.5 w-3.5" />
              Drag 360°
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            {tab === 'heroes' ? skinSpec.name : gallerySpec.name}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {tab === 'heroes' ? skinSpec.description : gallerySpec.desc}
          </p>

          {availableClips.length > 0 && (
            <div className="mt-3">
              <div className="mb-1.5 font-mono text-[10px] font-extrabold uppercase text-slate-400">
                BoneDry Animation Clips
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availableClips.map((clip) => (
                  <button
                    key={clip}
                    type="button"
                    onClick={() => handlePlayClip(clip)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition cursor-pointer ${
                      activeClip === clip
                        ? 'bg-[#38BDF8] text-[#071D2B]'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    {clip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'heroes' && (
            <>
              <button
                type="button"
                onClick={handleSkinAction}
                disabled={isEquipped}
                className={`btn-game mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-sm font-bold cursor-pointer ${
                  isEquipped
                    ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300 cursor-default'
                    : isUnlocked
                      ? 'bg-[#22C55E] text-[#072011] shadow-[0_4px_0_#15803D]'
                      : progress.coins >= skinSpec.price
                        ? 'bg-[#F5B731] text-[#1A1204] shadow-[0_4px_0_#9A5F0C]'
                        : 'border border-white/15 bg-white/8 text-slate-400'
                }`}
              >
                {isEquipped ? (
                  <>
                    <Check className="h-4 w-4" />
                    Currently Equipped
                  </>
                ) : isUnlocked ? (
                  <>
                    <Shield className="h-4 w-4" />
                    Equip 3D Hero
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Unlock for {skinSpec.price} Study Coins
                  </>
                )}
              </button>

              {notice && (
                <div className="mt-2.5 rounded-xl bg-[#F5B731]/15 px-3 py-1.5 text-[11px] font-bold text-[#FFD97D]">
                  {notice}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right Floating Catalog Drawer */}
      <div className="pointer-events-auto absolute top-4 right-4 bottom-4 flex w-80 flex-col gap-2 overflow-y-auto pr-1">
        <div className="hud-panel flex items-center justify-between rounded-2xl px-4 py-2.5">
          <span className="font-display text-sm font-bold text-white">
            {tab === 'heroes'
              ? `Hero Skins (${progress.unlockedSkins.length}/6)`
              : `Crafted 3D Models (${ARMORY_GALLERY.length})`}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-[#FFD97D]">
            <Coins className="h-3.5 w-3.5 text-[#F5B731]" />
            {progress.coins}
          </span>
        </div>

        {tab === 'heroes'
          ? HERO_SKINS.map((sk) => {
              const owned = progress.unlockedSkins.includes(sk.id);
              const active = progress.equippedSkin === sk.id;
              const selected = previewSkin === sk.id;
              const swatch = `#${sk.armorHex.toString(16).padStart(6, '0')}`;
              const trim = `#${sk.trimHex.toString(16).padStart(6, '0')}`;

              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => {
                    setPreviewSkin(sk.id);
                    setNotice(null);
                  }}
                  className={`hud-panel flex items-center justify-between gap-3 rounded-2xl p-3 text-left transition cursor-pointer ${
                    selected ? 'border-[#F5B731] ring-2 ring-[#F5B731]/30' : 'hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-9 w-9 shrink-0 rounded-xl border-2"
                      style={{ backgroundColor: swatch, borderColor: trim }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-bold text-white">
                        {sk.name}
                      </div>
                      <span
                        className={`inline-block rounded border px-1.5 py-0.2 text-[9px] font-extrabold ${sk.rarityBadge}`}
                      >
                        {sk.rarity}
                      </span>
                    </div>
                  </div>
                  {active ? (
                    <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                      ON
                    </span>
                  ) : owned ? (
                    <span className="text-[11px] font-bold text-slate-400">Owned</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-[#FFD97D]">
                      <Lock className="h-3 w-3 text-slate-400" />
                      {sk.price}
                    </span>
                  )}
                </button>
              );
            })
          : ARMORY_GALLERY.map((item) => {
              const selected = previewGalleryId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreviewGalleryId(item.id)}
                  className={`hud-panel flex items-center justify-between gap-2 rounded-2xl p-3 text-left transition cursor-pointer ${
                    selected ? 'border-[#38BDF8] ring-2 ring-[#38BDF8]/30' : 'hover:border-white/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-white">
                      {item.name}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {item.tool} · {item.category}
                    </div>
                  </div>
                  <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                    3D
                  </span>
                </button>
              );
            })}
      </div>
    </div>
  );
}
