import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Boxes,
  Check,
  Coins,
  Footprints,
  MoveHorizontal,
  Play,
  Shield,
  Swords,
  Wind,
} from 'lucide-react';
import type { HeroSkinId, PlayerProgress } from '../types';
import { HERO_SKINS, HERO_SKIN_MAP } from '../config/skins';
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
  type AnimatedActor,
  type ModelName,
} from '../three/assetLoader';

interface VaultViewProps {
  progress: PlayerProgress;
  onUnlockOrEquip: (skinId: HeroSkinId) => { unlockedNow: boolean; error?: string };
  embedded?: boolean;
}

type GalleryItem = {
  id: string;
  name: string;
  tool: string;
  desc: string;
  model: ModelName;
  isAnimated: boolean;
  clips?: string[];
  targetHeight: number;
};

const MODEL_GALLERY: GalleryItem[] = [
  { id: 'enemy_dragon', name: 'Dragon Boss', tool: 'Sculta + BoneDry', desc: 'Two-segment flapping bat-wings & roaring jaw.', model: 'enemy_dragon', isAnimated: true, clips: ['fly'], targetHeight: 1.25 },
  { id: 'boss_colossus', name: 'Relic Colossus', tool: 'Sculta + BoneDry', desc: 'Crowned giant subject boss with brass furnace core.', model: 'boss_colossus', isAnimated: true, clips: ['idle', 'walk', 'attack', 'hit'], targetHeight: 2.35 },
  { id: 'enemy_orc', name: 'Orc Warbrute', tool: 'Sculta + BoneDry', desc: 'Spiked pauldrons & double-headed crescent axe.', model: 'enemy_orc', isAnimated: true, clips: ['walk', 'attack', 'hit'], targetHeight: 2.1 },
  { id: 'enemy_knight', name: 'Dread Knight', tool: 'Sculta + BoneDry', desc: 'Swept-horn greathelm, golden tower shield & halberd.', model: 'enemy_knight', isAnimated: true, clips: ['walk', 'attack', 'hit'], targetHeight: 2.1 },
  { id: 'castle_keep', name: 'Citadel Keep', tool: 'Sculta 3D', desc: 'Boolean-cut Gothic windows, portcullis & battlements.', model: 'castle_keep', isAnimated: false, targetHeight: 2.45 },
  { id: 'tower_archer', name: 'Archer Keep', tool: 'Sculta 3D', desc: 'Buttressed octagonal masonry & mounted ballista.', model: 'tower_archer', isAnimated: false, targetHeight: 2.4 },
  { id: 'tower_ice', name: 'Frost Obelisk', tool: 'Sculta 3D', desc: 'Hexagonal glacier altar & orbiting cryo rings.', model: 'tower_ice', isAnimated: false, targetHeight: 2.4 },
  { id: 'tower_cannon', name: 'Cannon Bastion', tool: 'Sculta 3D', desc: 'Fortified drum, iron collar & siege mortar.', model: 'tower_cannon', isAnimated: false, targetHeight: 2.25 },
  { id: 'tower_lightning', name: 'Storm Spire', tool: 'Sculta 3D', desc: 'Obsidian spire with copper induction coils & plasma orb.', model: 'tower_lightning', isAnimated: false, targetHeight: 2.4 },
  { id: 'vault_briefcase', name: 'Cyber Briefcase', tool: 'Sculta 3D', desc: 'Hinged metallic CS defusal case with recessed module bays.', model: 'vault_briefcase', isAnimated: false, targetHeight: 1.85 },
  { id: 'golf_cannon', name: 'Optics Cannon', tool: 'Sculta 3D', desc: 'Involute brass gear turret & focused laser optics lens.', model: 'golf_cannon', isAnimated: false, targetHeight: 2.1 },
  { id: 'alchemy_desk', name: 'Alchemy Desk', tool: 'Sculta 3D', desc: 'Oak workbench with cast-iron cauldron, glowing flasks & tome.', model: 'alchemy_desk', isAnimated: false, targetHeight: 2.1 },
];

const HERO_ANIM_BUTTONS: { id: 'idle' | 'run' | 'jump' | 'attack'; label: string; icon: typeof Play }[] = [
  { id: 'idle', label: 'Idle', icon: Play },
  { id: 'run', label: 'Run', icon: Footprints },
  { id: 'jump', label: 'Jump', icon: Wind },
  { id: 'attack', label: 'Attack', icon: Swords },
];

export function VaultView({ progress, onUnlockOrEquip, embedded = false }: VaultViewProps) {
  const [tab, setTab] = useState<'heroes' | 'gallery'>('heroes');
  const [previewSkin, setPreviewSkin] = useState<HeroSkinId>(progress.equippedSkin);
  const [previewGalleryId, setPreviewGalleryId] = useState<string>(MODEL_GALLERY[0].id);
  const [activeClip, setActiveClip] = useState<string>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorRef = useRef<AnimatedActor | null>(null);

  const skinSpec = HERO_SKIN_MAP[previewSkin];
  const gallerySpec = MODEL_GALLERY.find((g) => g.id === previewGalleryId) ?? MODEL_GALLERY[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();

    // Bright sunlit pastel daylight sky (Matches Reference Image 2!)
    setupSunlitLighting(scene, {
      skyTop: '#CBE6FF',
      skyMid: '#E6F3FF',
      skyBottom: '#FFFFFF',
      sunPos: [8, 16, 14],
      shadowBounds: 10,
    });
    const studioFill = new THREE.DirectionalLight(0xfffaf0, 0.7);
    studioFill.position.set(-6, 6, 12);
    scene.add(studioFill);

    const camera = new THREE.PerspectiveCamera(38, 16 / 10, 0.1, 60);
    const isWideDragon = tab === 'gallery' && gallerySpec.id === 'enemy_dragon';
    camera.position.set(0, isWideDragon ? 2.5 : 2.05, isWideDragon ? 7.2 : 5.4);
    camera.lookAt(0, isWideDragon ? 1.45 : 1.15, 0);

    // Sculpted light-stone octagonal pedestal dais (Matches Reference Image 2!)
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.25, 0.42, 8),
      flatMat(0xd6cfc2, { roughness: 0.85 })
    );
    pedBase.position.y = -0.21;
    pedBase.receiveShadow = true;
    scene.add(pedBase);

    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.56, 1.66, 0.14, 8),
      flatMat(0xe8e2d5, { roughness: 0.78 })
    );
    pedTop.position.y = 0.06;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.045, 8, 24),
      flatMat(0xd4a442, { metalness: 0.55, roughness: 0.35 })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.12;
    scene.add(pedRing);

    // Puffy white clouds in background
    const clouds: THREE.Group[] = [];
    for (const [cx, cy, cz, cs] of [
      [-4.2, 3.0, -6.5, 0.72],
      [4.5, 3.3, -7.2, 0.85],
      [2.8, 1.8, -5.8, 0.45],
    ] as [number, number, number, number][]) {
      const cl = createCloudMesh(cs);
      cl.position.set(cx, cy, cz);
      scene.add(cl);
      clouds.push(cl);
    }

    const turntable = new THREE.Group();
    turntable.position.y = 0.14;
    scene.add(turntable);

    let currentActor: AnimatedActor | null = null;

    void (async () => {
      if (tab === 'heroes') {
        const actor = await instantiateHeroActor(previewSkin, 2.25);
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
          gallerySpec.model as 'enemy_orc' | 'enemy_knight' | 'enemy_dragon' | 'boss_colossus',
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
        const box = new THREE.Box3().setFromObject(actor.group);
        const sz = box.getSize(new THREE.Vector3());
        const maxSpan = Math.max(sz.x, sz.z, 0.01);
        if (maxSpan > 3.1) actor.group.scale.multiplyScalar(3.1 / maxSpan);
        if (gallerySpec.id === 'enemy_dragon') actor.group.position.y = 0.65;
        turntable.add(actor.group);
        setActiveClip(defaultClip);
      } else {
        const model = await instantiateStaticModel(gallerySpec.model, gallerySpec.targetHeight);
        if (disposed || !model) return;
        turntable.add(model);
      }
    })();

    // Start front-facing (+Z straight toward camera!)
    let rotY = 0;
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
      // Gentle showcase sway when not dragging (keeps hero facing front clearly!)
      turntable.rotation.y = dragging ? rotY : rotY + Math.sin(t * 0.6) * 0.22;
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
  }, [gallerySpec, previewSkin, tab]);

  const handlePlayClip = (clip: string) => {
    setActiveClip(clip);
    const a = actorRef.current;
    if (!a) return;
    if (clip === 'jump' || clip === 'attack' || clip === 'hit') {
      a.playOneShot(clip, 0.65, 0.08);
    } else {
      a.play(clip, 0.12);
    }
  };

  const handleSkinAction = (skinId: HeroSkinId) => {
    const res = onUnlockOrEquip(skinId);
    if (res.error) setNotice(res.error);
    else if (res.unlockedNow) setNotice(`Unlocked & equipped ${HERO_SKIN_MAP[skinId].name}!`);
    else setNotice(`Equipped ${HERO_SKIN_MAP[skinId].name}!`);
  };

  return (
    <div className={`${embedded ? 'h-full' : 'h-[calc(100vh-54px)]'} w-full overflow-hidden bg-[var(--sf-bg)] p-4 sm:p-5`}>
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: SUNLIT 3D TURNTABLE STAGE (Matches Reference Image 2!) */}
        <div className="studio-card relative flex min-h-[380px] flex-col overflow-hidden rounded-3xl lg:col-span-8">
          <canvas
            ref={canvasRef}
            className="block h-full w-full flex-1 cursor-grab active:cursor-grabbing touch-none"
          />

          {/* Top-Left Switcher: Hero Skins vs 3D Model Gallery */}
          <div className="hud-light absolute top-4 left-4 flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => setTab('heroes')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                tab === 'heroes' ? 'bg-amber-400 text-slate-900' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Hero Skins
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                tab === 'gallery' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Boxes className="h-3.5 w-3.5" />
              3D Gallery
            </button>
          </div>

          {/* Bottom-Center Controls: Drag Hint + 4 Tactile Animation Pills */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-2.5">
            <span className="hud-light inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold">
              <MoveHorizontal className="h-3.5 w-3.5 text-slate-400" />
              Drag to rotate 360°
            </span>

            {tab === 'heroes' ? (
              <div className="pointer-events-auto flex items-center gap-2">
                {HERO_ANIM_BUTTONS.map((btn) => {
                  const Icon = btn.icon;
                  const active = activeClip === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handlePlayClip(btn.id)}
                      className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-4 py-2 text-xs font-bold shadow-sm transition cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-amber-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-500' : 'text-slate-400'}`} />
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              gallerySpec.isAnimated &&
              gallerySpec.clips && (
                <div className="pointer-events-auto flex items-center gap-2">
                  {gallerySpec.clips.map((clip) => (
                    <button
                      key={clip}
                      type="button"
                      onClick={() => handlePlayClip(clip)}
                      className={`btn-tactile rounded-xl border-2 border-b-4 px-4 py-2 text-xs font-bold capitalize cursor-pointer ${
                        activeClip === clip
                          ? 'border-blue-500 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {clip}
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        {/* RIGHT: CLEAN WHITE HERO VAULT / MODEL DRAWER (Matches Reference Image 2!) */}
        <div className="studio-card flex flex-col overflow-hidden rounded-3xl p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {tab === 'heroes' ? 'Hero Vault' : '3D Craft Gallery'}
              </h1>
              <p className="text-xs font-semibold text-slate-500">
                {tab === 'heroes'
                  ? `${progress.unlockedSkins.length}/6 Unlocked`
                  : `${MODEL_GALLERY.length} Sculta & BoneDry Assets`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 tabular-nums text-xs font-extrabold text-amber-800">
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              {progress.coins}
            </span>
          </div>

          {notice && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
              {notice}
            </div>
          )}

          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
            {tab === 'heroes'
              ? HERO_SKINS.map((sk) => {
                  const owned = progress.unlockedSkins.includes(sk.id);
                  const equipped = progress.equippedSkin === sk.id;
                  const selected = previewSkin === sk.id;
                  const swatch = `#${sk.armorHex.toString(16).padStart(6, '0')}`;
                  return (
                    <div
                      key={sk.id}
                      onClick={() => {
                        setPreviewSkin(sk.id);
                        setNotice(null);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setPreviewSkin(sk.id);
                      }}
                      className={`rounded-2xl border-2 p-3.5 transition cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-50/35 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                            style={{ backgroundColor: swatch }}
                          >
                            <Shield className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-display text-sm font-bold text-slate-900">
                              {sk.name}
                            </div>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {sk.rarity}
                            </span>
                          </div>
                        </div>

                        {equipped ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            <Check className="h-3 w-3 stroke-[3]" />
                            Equipped
                          </span>
                        ) : owned ? (
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                            Owned
                          </span>
                        ) : (
                          <span className="tabular-nums text-xs font-extrabold text-slate-700">
                            {sk.price} Coins
                          </span>
                        )}
                      </div>

                      {selected && (
                        <div className="mt-3 border-t border-slate-200/70 pt-3">
                          <p className="text-xs leading-relaxed text-slate-600">{skinSpec.description}</p>
                          {!equipped && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSkinAction(sk.id);
                              }}
                              className={`btn-tactile mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer ${
                                owned
                                  ? 'btn-primary-emerald'
                                  : progress.coins >= sk.price
                                    ? 'btn-primary-gold'
                                    : 'border border-slate-200 bg-slate-100 text-slate-400'
                              }`}
                            >
                              {owned ? (
                                'Equip Skin'
                              ) : (
                                <>
                                  <Coins className="h-3.5 w-3.5" />
                                  Unlock · {sk.price} Coins
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              : MODEL_GALLERY.map((item) => {
                  const selected = previewGalleryId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreviewGalleryId(item.id)}
                      className={`w-full rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-slate-900">
                          {item.name}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {item.tool}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                    </button>
                  );
                })}
          </div>
        </div>
      </div>
    </div>
  );
}
