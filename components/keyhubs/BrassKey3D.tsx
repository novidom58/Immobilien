"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AreaCard, CORE_AREAS, DOOR_PATH, KEY_H, KEY_PATH, LightFlare, SHAFT_AXIS, TOOTH, useAreaPick } from "./shared";

/*
 * Variante 4 · Messing-Schlüssel in 3D: der Logo-Schlüssel als glänzendes
 * Messing-Objekt (WebGL, kein KI-Bild). Er dreht sich sanft und folgt der
 * Maus; der Bart gleitet zum gewählten Bereich, beim Klick dreht er im Schloss.
 */

const TOOTH_Y = [100, 138, 176];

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

function Key({ toothIndex, turning, pointer }: { toothIndex: number; turning: boolean; pointer: React.RefObject<{ x: number; y: number }> }) {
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

  const brass = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#c9a062", metalness: 1, roughness: 0.27, envMapIntensity: 1.15 }),
    [],
  );

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const px = pointer.current?.x ?? 0;
    const py = pointer.current?.y ?? 0;
    turn.current = THREE.MathUtils.damp(turn.current, turning ? 1 : 0, 6, dt);
    const idle = Math.sin(t * 0.7) * 0.42;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, idle + px * 0.35 + turn.current * Math.PI * 0.5, 4, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -py * 0.18, 4, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, turning ? -12 : Math.sin(t * 1.1) * 3, 5, dt);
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
        <mesh geometry={keyGeo} material={brass} scale={[1, -1, 1]} />
        <mesh ref={tooth} geometry={toothGeo} material={brass} position={[TOOTH.x - 0.5, -(TOOTH_Y[0] + TOOTH.h), 0]} />
        <mesh geometry={doorGeo} scale={[1, -1, 1]} position={[0, 0, 6]}>
          <meshStandardMaterial ref={doorMat} color="#ffd99a" emissive="#ffbe5c" emissiveIntensity={0.7} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

export function BrassKey3D() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const { chosen, pick } = useAreaPick(1000);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (hovered !== null || chosen !== null) return;
    const id = window.setInterval(() => setAuto((a) => (a + 1) % 3), 2400);
    return () => window.clearInterval(id);
  }, [hovered, chosen]);

  const active = chosen ?? hovered ?? auto;

  return (
    <div
      className="relative mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-[1fr_1fr]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      }}
      onPointerLeave={() => (pointer.current = { x: 0, y: 0 })}
    >
      <div className="relative h-[360px] sm:h-[480px]">
        <div aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(246,220,168,0.55)_0%,rgba(246,220,168,0)_70%)]" />
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 470], fov: 34, near: 1, far: 2000 }}
          gl={{ antialias: true, alpha: true }}
          className="!absolute inset-0"
        >
          <Env />
          <ambientLight intensity={0.35} />
          <directionalLight position={[200, 260, 300]} intensity={1.6} />
          <directionalLight position={[-260, -120, 200]} intensity={0.5} color="#ffe2b0" />
          <Key toothIndex={active} turning={chosen !== null} pointer={pointer} />
        </Canvas>
        <LightFlare on={chosen !== null} x="50%" y="32%" delay={0.35} />
      </div>

      <div className="grid gap-2 sm:gap-3">
        <div className="mb-2 hidden font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70 md:block">Messing, wie der Schlüssel zu Ihrem Zuhause</div>
        {CORE_AREAS.map((a, i) => (
          <AreaCard key={a.id} i={i} active={active === i} onPick={pick} onHover={setHovered} />
        ))}
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" aria-live="polite">
          {chosen !== null ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Der Bart zeigt auf Ihren Weg"}
        </p>
      </div>
    </div>
  );
}

export default BrassKey3D;
