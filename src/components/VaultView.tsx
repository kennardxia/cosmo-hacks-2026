import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, Coins, Lock, Move3d, Play, Shield, Sparkles } from 'lucide-react';
import type { HeroSkinId, PlayerProgress } from '../types';
import { HERO_SKINS, HERO_SKIN_MAP } from '../config/skins';
import {
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';
import { instantiateHeroActor, type AnimatedActor } from '../three/assetLoader';

interface VaultViewProps {
  progress: PlayerProgress;
  onUnlockOrEquip: (skinId: HeroSkinId) => { unlockedNow: boolean; error?: string };
}

const PREVIEW_CLIPS = [
  { id: 'idle', label: 'Idle' },
  { id: 'run', label: 'Run' },
  { id: 'jump', label: 'Jump' },
  { id: 'attack', label: 'Attack' },
] as const;

export function VaultView({ progress, onUnlockOrEquip }: VaultViewProps) {
  const [previewId, setPreviewId] = useState<HeroSkinId>(progress.equippedSkin);
  const [activeClip, setActiveClip] = useState<string>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actorRef = useRef<AnimatedActor | null>(null);

  const previewSpec = HERO_SKIN_MAP[previewId];
  const isUnlocked = progress.unlockedSkins.includes(previewId);
  const isEquipped = progress.equippedSkin === previewId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#164E63',
      skyMid: '#2D8BBA',
      skyBottom: '#FDE6B1',
      sunPos: [8, 14, 10],
      shadowBounds: 9,
    });

    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 60);
    camera.position.set(0, 2.25, 5.2);
    camera.lookAt(0, 1.15, 0);

    // Sculpted Stone Hero Pedestal
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.15, 0.55, 8),
      flatMat(0x525d66, { roughness: 0.85 })
    );
    pedBase.position.y = -0.28;
    pedBase.receiveShadow = true;
    scene.add(pedBase);

    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.58, 0.16, 8),
      flatMat(previewSpec.trimHex, { metalness: 0.45, roughness: 0.35 })
    );
    pedTop.position.y = 0.04;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    // Orbiting Spark Crystals
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        flatMat(previewSpec.trimHex, { emissive: previewSpec.trimHex, emissiveIntensity: 0.65 })
      );
      scene.add(m);
      orbs.push(m);
    }

    let heroActor: AnimatedActor | null = null;
    void instantiateHeroActor(previewId, 2.1).then((actor) => {
      if (disposed) {
        actor.dispose();
        return;
      }
      heroActor = actor;
      actorRef.current = actor;
      actor.group.position.y = 0.12;
      actor.play('idle', 0.01);
      scene.add(actor.group);
    });

    let rotY = 0.35;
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
      if (heroActor) {
        heroActor.group.rotation.y = rotY;
        heroActor.update(dt, t, 0.35, 0);
      }

      orbs.forEach((orb, idx) => {
        const a = t * 1.1 + (idx * Math.PI * 2) / orbs.length;
        orb.position.set(
          Math.cos(a) * 1.9,
          0.95 + Math.sin(t * 2.2 + idx) * 0.42,
          Math.sin(a) * 1.9
        );
        orb.rotation.y = t * 2;
      });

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
      heroActor?.dispose();
      actorRef.current = null;
      disposeScene(scene, renderer);
    };
  }, [previewId, previewSpec.trimHex]);

  const handlePlayClip = (clip: string) => {
    setActiveClip(clip);
    actorRef.current?.play(clip, 0.12);
    if (clip === 'jump' || clip === 'attack') {
      window.setTimeout(() => {
        actorRef.current?.play('idle', 0.2);
        setActiveClip('idle');
      }, 900);
    }
  };

  const handleAction = () => {
    const res = onUnlockOrEquip(previewId);
    if (res.error) setNotice(res.error);
    else if (res.unlockedNow) setNotice(`Unlocked & equipped ${previewSpec.name}!`);
    else setNotice(`Equipped ${previewSpec.name} across all 3D worlds!`);
  };

  return (
    <div className="relative h-[calc(100vh-46px)] w-full overflow-hidden">
      {/* FULL-HEIGHT LIVE 3D HERO TURNTABLE */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Left Floating Hero Info & BoneDry Animation Tester */}
      <div className="pointer-events-none absolute top-4 left-4 flex max-w-sm flex-col gap-2.5">
        <div className="pointer-events-auto hud-panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${previewSpec.rarityBadge}`}
            >
              {previewSpec.rarity}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-200">
              <Move3d className="h-3.5 w-3.5" />
              Drag 360°
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold text-white">{previewSpec.name}</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{previewSpec.description}</p>

          {/* Rigged BoneDry Animation Trigger Bar */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PREVIEW_CLIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handlePlayClip(c.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  activeClip === c.id
                    ? 'bg-[#38BDF8] text-[#071D2B]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                {c.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAction}
            disabled={isEquipped}
            className={`btn-game mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-sm font-bold cursor-pointer ${
              isEquipped
                ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300 cursor-default'
                : isUnlocked
                  ? 'bg-[#22C55E] text-[#072011] shadow-[0_4px_0_#15803D]'
                  : progress.coins >= previewSpec.price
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
                Unlock for {previewSpec.price} Study Coins
              </>
            )}
          </button>

          {notice && (
            <div className="mt-2.5 rounded-xl bg-[#F5B731]/15 px-3 py-1.5 text-[11px] font-bold text-[#FFD97D]">
              {notice}
            </div>
          )}
        </div>
      </div>

      {/* Right Floating Skin Catalog Drawer */}
      <div className="pointer-events-auto absolute top-4 right-4 bottom-4 flex w-80 flex-col gap-2.5 overflow-y-auto pr-1">
        <div className="hud-panel flex items-center justify-between rounded-2xl px-4 py-2.5">
          <span className="font-display text-sm font-bold text-white">
            3D Hero Vault ({progress.unlockedSkins.length}/6)
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-[#FFD97D]">
            <Coins className="h-3.5 w-3.5 text-[#F5B731]" />
            {progress.coins}
          </span>
        </div>

        {HERO_SKINS.map((sk) => {
          const owned = progress.unlockedSkins.includes(sk.id);
          const active = progress.equippedSkin === sk.id;
          const selected = previewId === sk.id;
          const swatch = `#${sk.armorHex.toString(16).padStart(6, '0')}`;
          const trim = `#${sk.trimHex.toString(16).padStart(6, '0')}`;

          return (
            <button
              key={sk.id}
              type="button"
              onClick={() => {
                setPreviewId(sk.id);
                setActiveClip('idle');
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
                  <div className="truncate font-display text-sm font-bold text-white">{sk.name}</div>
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
        })}
      </div>
    </div>
  );
}
