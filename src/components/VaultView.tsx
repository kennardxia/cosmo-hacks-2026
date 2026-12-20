import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, Coins, Lock, Move3d, Shield, Sparkles } from 'lucide-react';
import type { HeroSkinId, PlayerProgress } from '../types';
import { HERO_SKINS, HERO_SKIN_MAP } from '../config/skins';
import {
  animateHeroRig,
  createHeroMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../three/sceneKit';

interface VaultViewProps {
  progress: PlayerProgress;
  onUnlockOrEquip: (skinId: HeroSkinId) => { unlockedNow: boolean; error?: string };
}

export function VaultView({ progress, onUnlockOrEquip }: VaultViewProps) {
  const [previewId, setPreviewId] = useState<HeroSkinId>(progress.equippedSkin);
  const [notice, setNotice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const previewSpec = HERO_SKIN_MAP[previewId];
  const isUnlocked = progress.unlockedSkins.includes(previewId);
  const isEquipped = progress.equippedSkin === previewId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = createStylizedRenderer(canvas);
    const scene = new THREE.Scene();
    setupSunlitLighting(scene, {
      skyTop: '#164E63',
      skyMid: '#2D8BBA',
      skyBottom: '#FDE6B1',
      sunPos: [8, 14, 10],
      shadowBounds: 8,
    });

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.set(0, 2.35, 5.2);
    camera.lookAt(0, 1.15, 0);

    // Stone Hero Pedestal
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.1, 0.55, 8),
      flatMat(0x525d66, { roughness: 0.85 })
    );
    pedBase.position.y = -0.28;
    pedBase.receiveShadow = true;
    scene.add(pedBase);

    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.16, 8),
      flatMat(previewSpec.trimHex, { metalness: 0.45, roughness: 0.35 })
    );
    pedTop.position.y = 0.04;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    // Orbiting Spark Crystals
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.12, 0),
        flatMat(previewSpec.trimHex, { emissive: previewSpec.trimHex, emissiveIntensity: 0.6 })
      );
      scene.add(m);
      orbs.push(m);
    }

    const heroRig = createHeroMesh(previewId, 1.18);
    heroRig.group.position.y = 0.12;
    scene.add(heroRig.group);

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
      if (!dragging) rotY += dt * 0.55;
      heroRig.group.rotation.y = rotY;
      animateHeroRig(heroRig, t, 0.25, 0);

      orbs.forEach((orb, idx) => {
        const a = t * 1.1 + (idx * Math.PI * 2) / orbs.length;
        orb.position.set(Math.cos(a) * 1.85, 0.9 + Math.sin(t * 2.2 + idx) * 0.45, Math.sin(a) * 1.85);
        orb.rotation.y = t * 2;
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeScene(scene, renderer);
    };
  }, [previewId, previewSpec.trimHex]);

  const handleAction = () => {
    const res = onUnlockOrEquip(previewId);
    if (res.error) {
      setNotice(res.error);
    } else if (res.unlockedNow) {
      setNotice(`Unlocked & equipped ${previewSpec.name}!`);
    } else {
      setNotice(`Equipped ${previewSpec.name} across all 3D worlds!`);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">3D Hero Vault</h1>
          <p className="text-xs text-slate-400 sm:text-sm">
            Spend Study Coins earned from Cambridge questions to unlock playable 3D heroes.
          </p>
        </div>
        <div className="hud-panel inline-flex items-center gap-2 rounded-2xl px-4 py-2 font-mono text-sm font-extrabold text-[#FFD97D]">
          <Coins className="h-4.5 w-4.5 text-[#F5B731]" />
          {progress.coins} Study Coins
        </div>
      </div>

      {notice && (
        <div className="mb-4 rounded-2xl border border-[#F5B731]/40 bg-[#F5B731]/15 px-4 py-2.5 text-xs font-bold text-[#FFD97D]">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LIVE 3D TURNTABLE */}
        <div className="hud-card flex flex-col overflow-hidden rounded-3xl lg:col-span-5">
          <div className="relative h-80 sm:h-96">
            <canvas
              ref={canvasRef}
              className="h-full w-full cursor-grab active:cursor-grabbing touch-none block"
            />
            <span className="hud-panel pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-sky-200">
              <Move3d className="h-3.5 w-3.5" />
              Drag to Spin 360°
            </span>
            <span
              className={`absolute top-3 left-3 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${previewSpec.rarityBadge}`}
            >
              {previewSpec.rarity}
            </span>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">{previewSpec.name}</h2>
              {!isUnlocked && (
                <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-[#FFD97D]">
                  <Coins className="h-4 w-4 text-[#F5B731]" />
                  {previewSpec.price}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{previewSpec.description}</p>

            <button
              type="button"
              onClick={handleAction}
              disabled={isEquipped}
              className={`btn-game mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 font-display text-sm font-bold cursor-pointer ${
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
                  Unlock for {previewSpec.price} Coins
                </>
              )}
            </button>
          </div>
        </div>

        {/* SKIN CATALOG GRID */}
        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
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
                  setNotice(null);
                }}
                className={`hud-card flex flex-col justify-between rounded-2xl p-4 text-left transition cursor-pointer ${
                  selected
                    ? 'border-[#F5B731] ring-2 ring-[#F5B731]/25'
                    : 'hover:border-white/25'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-7 w-7 rounded-lg border-2"
                        style={{ backgroundColor: swatch, borderColor: trim }}
                      />
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${sk.rarityBadge}`}>
                        {sk.rarity}
                      </span>
                    </div>
                    {active ? (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                        EQUIPPED
                      </span>
                    ) : owned ? (
                      <span className="text-[11px] font-bold text-slate-400">Owned</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-[#FFD97D]">
                        <Lock className="h-3 w-3 text-slate-400" />
                        {sk.price}
                      </span>
                    )}
                  </div>

                  <div className="font-display text-base font-bold text-white">{sk.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{sk.description}</p>
                </div>

                <div className="mt-3 text-[11px] font-bold text-sky-300">
                  {selected ? 'Previewing in 3D →' : 'Click to inspect in 3D'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
