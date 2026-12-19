"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AreaCard, CORE_AREAS, DOOR_PATH, KEY_H, KEY_PATH, LightFlare, SHAFT_AXIS, TOOTH, useAreaPick } from "./shared";

/*
 * Variante 4 · Messing-Schlüssel in 3D mit Goldlinie: zuerst zeichnet sich
 * der Logo-Schlüssel als feine Goldlinie, dann entsteht daraus der glänzende
 * Messing-Schlüssel (WebGL, kein KI-Bild). Er dreht sich sanft und folgt der
 * Maus; der Bart gleitet zum gewählten Bereich, beim Klick dreht er im Schloss.
 */

// Drei Bart-Stellungen, so weit auseinander wie der Schaft erlaubt
const TOOTH_Y = [94, 136, 178];
// Zeitplan der Einleitung (Sekunden ab Start)
const DRAW_S = 2.0; // Goldlinie zeichnet sich ganz fertig
const REVEAL_AT = 2.35; // erst dann kommt die Messingfarbe hinein
const REVEAL_S = 1.1;
const LIVE_AT = 3.5; // ab hier dreht er sich und folgt der Maus
const LIVE_S = 1.4;
// Kamera: Abstand und Blickwinkel, daraus die Grösse der Goldlinie über dem 3D-Bild
const CAM_Z = 420;
const FOV = 34;
const FRONT_Z = 7.2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - v, 3);

function shapesFrom(d: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

function Env() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

function Key({
  toothIndex,
  turning,
  pointer,
  startAt,
}: {
  toothIndex: number;
  turning: boolean;
  pointer: React.RefObject<{ x: number; y: number }>;
  startAt: number | null;
}) {
  const group = useRef<THREE.Group>(null);
  const tooth = useRef<THREE.Mesh>(null);
  const doorMat = useRef<THREE.MeshStandardMaterial>(null);
  const turn = useRef(0);

  const { keyGeo, toothGeo, doorGeo } = useMemo(() => {
    const extrude = { depth: 12, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 1.6, bevelSegments: 4, curveSegments: 28 };
    const keyGeo = new THREE.ExtrudeGeometry(shapesFrom(KEY_PATH), extrude);
    const toothGeo = new THREE.ExtrudeGeometry(shapesFrom(`M0 0H${TOOTH.w + 1}V${TOOTH.h}H0Z`), extrude);
    const doorGeo = new THREE.ShapeGeometry(shapesFrom(DOOR_PATH));
    return { keyGeo, toothGeo, doorGeo };
  }, []);

  const keyMat = useRef<THREE.MeshStandardMaterial>(null);
  const toothMat = useRef<THREE.MeshStandardMaterial>(null);
  const brassProps = { color: "#c9a062", metalness: 1, roughness: 0.27, envMapIntensity: 1.15, transparent: true, opacity: 0 };

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const e = startAt === null ? -1 : (performance.now() - startAt) / 1000;
    const reveal = ease(clamp01((e - REVEAL_AT) / REVEAL_S));
    // live: 0 = steht frontal wie die Goldlinie, 1 = dreht sich frei
    const live = ease(clamp01((e - LIVE_AT) / LIVE_S));
    g.visible = reveal > 0;
    if (keyMat.current) keyMat.current.opacity = reveal;
    if (toothMat.current) toothMat.current.opacity = reveal;
    if (doorMat.current) doorMat.current.opacity = reveal;
    const px = (pointer.current?.x ?? 0) * live;
    const py = (pointer.current?.y ?? 0) * live;
    turn.current = THREE.MathUtils.damp(turn.current, turning ? 1 : 0, 6, dt);
    const idle = Math.sin((t - LIVE_AT) * 0.7) * 0.42 * live;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, idle + px * 0.35 + turn.current * Math.PI * 0.5, 4, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -py * 0.18, 4, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, turning ? -12 : Math.sin(t * 1.1) * 3 * live, 5, dt);
    if (tooth.current) {
      // SVG-y nach unten, Szene-y nach oben: Bart-Position spiegeln
      const target = -(TOOTH_Y[toothIndex] + TOOTH.h);
      tooth.current.position.y = THREE.MathUtils.damp(tooth.current.position.y, target, 9, dt);
    }
    if (doorMat.current) doorMat.current.emissiveIntensity = 0.7 + turn.current * 1.6 + Math.sin(t * 2) * 0.08;
  });

  // Schlüssel um seinen Schaft zentrieren, SVG-y spiegeln
  return (
    <group ref={group}>
      <group position={[-SHAFT_AXIS, KEY_H / 2, -7]}>
        <mesh geometry={keyGeo} scale={[1, -1, 1]}>
          <meshStandardMaterial ref={keyMat} {...brassProps} />
        </mesh>
        <mesh ref={tooth} geometry={toothGeo} position={[TOOTH.x - 0.5, -(TOOTH_Y[0] + TOOTH.h), 0]}>
          <meshStandardMaterial ref={toothMat} {...brassProps} />
        </mesh>
        <mesh geometry={doorGeo} scale={[1, -1, 1]} position={[0, 0, 6]}>
          <meshStandardMaterial ref={doorMat} color="#ffd99a" emissive="#ffbe5c" emissiveIntensity={0.7} side={THREE.DoubleSide} transparent opacity={0} />
        </mesh>
      </group>
    </group>
  );
}

/** Goldlinie genau über dem frontal stehenden 3D-Schlüssel. */
function GoldLine({ box, run }: { box: { w: number; h: number }; run: boolean }) {
  const visibleH = 2 * CAM_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
  const u = (box.h / visibleH) * (CAM_Z / (CAM_Z - FRONT_Z));
  const left = box.w / 2 - (SHAFT_AXIS + 2) * u;
  const top = box.h / 2 - (KEY_H / 2 + 2) * u;
  const stroke = { fill: "none", stroke: "#c39a58", strokeWidth: 1.5, strokeLinejoin: "round" as const, vectorEffect: "non-scaling-stroke" as const };
  const draw = (delay: number, dur: number) => ({
    initial: { pathLength: 0, opacity: 1 },
    animate: run ? { pathLength: 1, opacity: [1, 1, 0] } : { pathLength: 0, opacity: 1 },
    transition: { pathLength: { delay, duration: dur, ease: "easeInOut" as const }, opacity: { duration: LIVE_AT + 0.3, times: [0, 0.8, 1] } },
  });
  if (!box.h) return null;
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute overflow-visible"
      style={{ left, top, width: (114 + 4) * u, height: (KEY_H + 4) * u, filter: "drop-shadow(0 0 6px rgba(212,176,111,0.55))" }}
      viewBox={`-2 -2 ${114 + 4} ${KEY_H + 4}`}
    >
      <motion.path d={KEY_PATH} {...stroke} strokeWidth={2} {...draw(0, DRAW_S)} />
      <motion.path d={DOOR_PATH} {...stroke} {...draw(0.5, DRAW_S - 0.6)} />
      <motion.rect x={TOOTH.x} y={TOOTH_Y[0]} width={TOOTH.w} height={TOOTH.h} {...stroke} {...draw(1.3, 0.7)} />
    </svg>
  );
}

export function BrassKey3D() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const { chosen, pick } = useAreaPick(1000);
  const pointer = useRef({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const seen = useInView(stageRef, { once: true, amount: 0.55 });
  const [startAt, setStartAt] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Einleitung starten, sobald der Schlüssel im Bild ist
  useEffect(() => {
    if (!seen) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id0 = window.setTimeout(() => {
      const now = performance.now();
      setStartAt(reduced ? now - 10_000 : now);
    }, 0);
    const id = window.setTimeout(() => setReady(true), reduced ? 0 : (LIVE_AT + 0.4) * 1000);
    return () => {
      window.clearTimeout(id0);
      window.clearTimeout(id);
    };
  }, [seen]);

  useEffect(() => {
    if (!ready || hovered !== null || chosen !== null) return;
    const id = window.setInterval(() => setAuto((a) => (a + 1) % 3), 2400);
    return () => window.clearInterval(id);
  }, [ready, hovered, chosen]);

  const active = chosen ?? hovered ?? (ready ? auto : 0);
  const status = chosen !== null ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Der Bart zeigt auf Ihren Weg";
  // Bildschirmhöhe (px) eines Punkts am Schlüssel (Logo-Koordinate y), passend zur Kamera
  const visibleH = 2 * CAM_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
  const unit = box.h ? (box.h / visibleH) * (CAM_Z / (CAM_Z - FRONT_Z)) : 1.9;
  const atKey = (y: number) => (box.h || 480) / 2 + (y - KEY_H / 2) * unit;

  return (
    <div
      className="relative mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-[1fr_1fr]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      }}
      onPointerLeave={() => (pointer.current = { x: 0, y: 0 })}
    >
      <div ref={stageRef} className="relative h-[360px] sm:h-[480px]">
        <div aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(246,220,168,0.55)_0%,rgba(246,220,168,0)_70%)]" />
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 1, far: 2000 }}
          gl={{ antialias: true, alpha: true }}
          className="!absolute inset-0"
        >
          <Env />
          <ambientLight intensity={0.35} />
          <directionalLight position={[200, 260, 300]} intensity={1.6} />
          <directionalLight position={[-260, -120, 200]} intensity={0.5} color="#ffe2b0" />
          <Key toothIndex={active} turning={chosen !== null} pointer={pointer} startAt={startAt} />
        </Canvas>
        <GoldLine box={box} run={startAt !== null} />
        <LightFlare on={chosen !== null} x="50%" y="32%" delay={0.35} />
      </div>

      {/* Handy: Karten unter dem Schlüssel */}
      <div className="grid gap-2 md:hidden">
        {CORE_AREAS.map((a, i) => (
          <AreaCard key={a.id} i={i} active={active === i} onPick={pick} onHover={setHovered} />
        ))}
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" aria-live="polite">
          {status}
        </p>
      </div>

      {/* Computer: jede Karte genau auf Höhe ihrer Bart-Stellung */}
      <div className="relative hidden h-[480px] md:block">
        <div className="absolute left-0 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" style={{ top: atKey(12) }}>
          Messing, wie der Schlüssel zu Ihrem Zuhause
        </div>
        {CORE_AREAS.map((a, i) => (
          <div key={a.id} className="absolute inset-x-0 -translate-y-1/2" style={{ top: atKey(TOOTH_Y[i] + TOOTH.h / 2) }}>
            <AreaCard i={i} active={active === i} onPick={pick} onHover={setHovered} />
          </div>
        ))}
        <p className="absolute left-0 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" style={{ top: atKey(KEY_H) + 18 }} aria-live="polite">
          {status}
        </p>
      </div>
    </div>
  );
}

export default BrassKey3D;
