"use client";

import {
  Environment,
  Lightformer,
  Line,
  Sparkles,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import {
  Hand,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  PartyPopper,
  Send,
  VolumeX,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { sendAssistantChat, type ChatHistoryMessage } from "@/lib/api";
import {
  useMascot,
  useOrbitShield,
  WELCOME_GREETING,
  type MascotAction,
} from "../MascotContext";
import { InteractUpBoy } from "./InteractUpBoy";

// 4 revolving orbital nodes spaced evenly at 90° (0, π/2, π, 3π/2) along ring1
const ORBIT_RX = 1.62;
const ORBIT_RZ = 1.05;
const ORBIT_PERIOD_SECONDS = 36; // Graceful, cinematic full revolution every 36s
const ORBIT_BASE_SPEED = (Math.PI * 2) / ORBIT_PERIOD_SECONDS;
const ORBIT_INITIAL_PHASE = 0.52;

const ORBITAL_NODES = [
  {
    label: "Speak",
    hint: "AI Speaker Booth",
    icon: "mic" as const,
    route: "/speak",
    phase: 0,
    color: "#22d3ee",
  },
  {
    label: "Projects",
    hint: "Paid Live Sprints",
    icon: "briefcase" as const,
    route: "/projects",
    phase: Math.PI / 2,
    color: "#38bdf8",
  },
  {
    label: "Campuses",
    hint: "Pan-India Chapters",
    icon: "campus" as const,
    route: "/campuses",
    phase: Math.PI,
    color: "#818cf8",
  },
  {
    label: "Compete",
    hint: "National Leagues",
    icon: "trophy" as const,
    route: "/compete",
    phase: (Math.PI * 3) / 2,
    color: "#6366f1",
  },
] as const;

const INDIA_HUBS = [
  { name: "Delhi NCR", lat: 28.6139, lng: 77.209 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Anand / Vadodara", lat: 22.3072, lng: 73.1812 },
] as const;

const CAMERA_PRESETS: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  "/": { pos: [0.05, 1.32, 6.25], look: [0.22, 1.0, 0] },
  "/speak": { pos: [0.32, 1.38, 6.05], look: [0.75, 1.08, -0.3] },
  "/compete": { pos: [-0.1, 1.32, 6.55], look: [0.58, 1.02, -0.4] },
  "/projects": { pos: [0.28, 1.44, 6.25], look: [0.72, 1.08, -0.25] },
  "/campuses": { pos: [0.12, 1.38, 6.4], look: [0.65, 1.06, -0.3] },
};

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function createOrbitalBadgeTexture(
  label: string,
  hint: string,
  iconType: "mic" | "trophy" | "briefcase" | "campus",
  accent: string,
  isDark: boolean,
  active: boolean
) {
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 280;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cx = 140;
  const cy = 112;
  const r = active ? 58 : 50;

  // Expanding outer glowing ring when hovered (vivid cyan in dark, deep teal in light)
  if (active) {
    ctx.save();
    ctx.shadowColor = isDark ? "#22d3ee" : "#0284c7";
    ctx.shadowBlur = isDark ? 28 : 18;
    ctx.strokeStyle = isDark ? "rgba(34, 211, 238, 0.85)" : "rgba(2, 132, 199, 0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = active
    ? isDark ? "#22d3ee" : "rgba(67, 56, 202, 0.35)"
    : isDark ? accent : "rgba(15, 23, 42, 0.22)";
  ctx.shadowBlur = isDark ? (active ? 36 : 24) : active ? 22 : 14;

  const grad = ctx.createRadialGradient(cx, cy - 12, 8, cx, cy, r);
  if (isDark) {
    grad.addColorStop(0, active ? "rgba(56, 189, 248, 0.58)" : "rgba(99, 102, 241, 0.38)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.9)");
  } else {
    grad.addColorStop(0, active ? "rgba(224, 242, 254, 0.98)" : "rgba(255, 255, 255, 0.98)");
    grad.addColorStop(1, active ? "rgba(199, 210, 254, 0.95)" : "rgba(226, 232, 240, 0.95)");
  }

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = active ? 5 : 3.5;
  ctx.strokeStyle = isDark ? (active ? "#67e8f9" : accent) : active ? "#0284c7" : "#4338ca";
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = isDark ? "#f8fafc" : "#0f172a";
  ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (iconType === "mic") {
    ctx.beginPath();
    ctx.roundRect(cx - 10, cy - 22, 20, 29, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 18, 0, Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 17);
    ctx.lineTo(cx, cy + 26);
    ctx.moveTo(cx - 10, cy + 26);
    ctx.lineTo(cx + 10, cy + 26);
    ctx.stroke();
  } else if (iconType === "trophy") {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 18);
    ctx.lineTo(cx + 16, cy - 18);
    ctx.lineTo(cx + 11, cy + 2);
    ctx.quadraticCurveTo(cx, cy + 14, cx - 11, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.lineTo(cx, cy + 20);
    ctx.moveTo(cx - 12, cy + 22);
    ctx.lineTo(cx + 12, cy + 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 17, cy - 9, 7, Math.PI * 0.5, Math.PI * 1.5, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 17, cy - 9, 7, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.stroke();
  } else if (iconType === "briefcase") {
    ctx.beginPath();
    ctx.roundRect(cx - 21, cy - 11, 42, 30, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - 9, cy - 20, 18, 12, 4);
    ctx.stroke();
    ctx.strokeStyle = isDark ? "#0f172a" : "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 19, cy + 2);
    ctx.lineTo(cx + 19, cy + 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 22, cy - 8);
    ctx.lineTo(cx - 22, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 16, cy - 4, 7, 22);
    ctx.fillRect(cx - 3.5, cy - 4, 7, 22);
    ctx.fillRect(cx + 9, cy - 4, 7, 22);
    ctx.fillRect(cx - 21, cy + 18, 42, 6);
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = isDark ? "rgba(5, 6, 15, 0.95)" : "rgba(255, 255, 255, 0.95)";
  ctx.shadowBlur = 12;
  ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = active ? (isDark ? "#67e8f9" : "#0369a1") : isDark ? "#f8fafc" : "#0f172a";
  ctx.fillText(label, cx, 206);
  ctx.restore();

  // Quick hover description pill below the label
  if (active) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 102, 226, 204, 34, 17);
    ctx.fillStyle = isDark ? "rgba(8, 12, 26, 0.92)" : "rgba(255, 255, 255, 0.98)";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = isDark ? "#22d3ee" : "#0284c7";
    ctx.stroke();
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isDark ? "#67e8f9" : "#0c4a6e";
    ctx.fillText(hint, cx, 243);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function OrbitalBadgeSprite({
  label,
  hint,
  icon,
  color,
  isDark,
  active,
  spriteRef,
  matRef,
}: {
  label: string;
  hint: string;
  icon: "mic" | "trophy" | "briefcase" | "campus";
  color: string;
  isDark: boolean;
  active: boolean;
  spriteRef: (el: THREE.Sprite | null) => void;
  matRef: (el: THREE.SpriteMaterial | null) => void;
}) {
  const texture = useMemo(
    () => createOrbitalBadgeTexture(label, hint, icon, color, isDark, active),
    [label, hint, icon, color, isDark, active]
  );

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  return (
    <sprite ref={spriteRef} scale={[0.92, 0.92, 1]} renderOrder={22}>
      <spriteMaterial
        ref={matRef}
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

// ---------------------------------------------------------------------------
// Multi-tiered glowing cyan/indigo circular neon platform beneath the mascot
// ---------------------------------------------------------------------------

function NeonPlatform({
  position,
  isDark,
}: {
  position: [number, number, number];
  isDark: boolean;
}) {
  const { shieldEventRef } = useOrbitShield();
  const outerRingMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const topRingMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const shield = shieldEventRef.current;
    const elapsedMs =
      shield.key > 0
        ? (typeof performance !== "undefined" ? performance.now() : Date.now()) - shield.triggeredAt
        : 9999;
    const pulse =
      elapsedMs >= 0 && elapsedMs < 1500
        ? Math.sin(Math.min(1, elapsedMs / 1500) * Math.PI) * (1 - elapsedMs / 1800)
        : 0;

    if (topRingMatRef.current) {
      topRingMatRef.current.emissiveIntensity =
        (isDark ? 2.1 : 1.1) + Math.sin(t * 2.2) * 0.25 + pulse * 1.45;
    }
    if (outerRingMatRef.current) {
      outerRingMatRef.current.emissiveIntensity =
        (isDark ? 1.85 : 0.95) + Math.cos(t * 1.8) * 0.2 + pulse * 1.25;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, -0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.65, 56]} />
        <meshBasicMaterial
          color={isDark ? "#22d3ee" : "#4f46e5"}
          transparent
          opacity={isDark ? 0.14 : 0.12}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -0.17, 0]} receiveShadow>
        <cylinderGeometry args={[1.18, 1.28, 0.08, 64]} />
        <meshStandardMaterial color={isDark ? "#0b1124" : "#94a3b8"} metalness={isDark ? 0.78 : 0.55} roughness={isDark ? 0.28 : 0.35} />
      </mesh>
      <mesh position={[0, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.018, 14, 72]} />
        <meshStandardMaterial ref={outerRingMatRef} color={isDark ? "#6366f1" : "#4338ca"} emissive={isDark ? "#6366f1" : "#4338ca"} emissiveIntensity={isDark ? 1.85 : 1.05} />
      </mesh>
      <mesh position={[0, -0.095, 0]} receiveShadow>
        <cylinderGeometry args={[0.96, 1.04, 0.08, 64]} />
        <meshStandardMaterial color={isDark ? "#111936" : "#cbd5e1"} metalness={isDark ? 0.72 : 0.45} roughness={isDark ? 0.24 : 0.32} />
      </mesh>
      <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.97, 0.02, 14, 64]} />
        <meshStandardMaterial color={isDark ? "#22d3ee" : "#0284c7"} emissive={isDark ? "#22d3ee" : "#0284c7"} emissiveIntensity={isDark ? 2.2 : 1.1} />
      </mesh>
      <mesh position={[0, -0.028, 0]} receiveShadow>
        <cylinderGeometry args={[0.78, 0.84, 0.056, 64]} />
        <meshStandardMaterial color={isDark ? "#0d1530" : "#e2e8f0"} metalness={isDark ? 0.85 : 0.4} roughness={isDark ? 0.16 : 0.28} />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.77, 0.016, 14, 64]} />
        <meshStandardMaterial ref={topRingMatRef} color={isDark ? "#22d3ee" : "#0d9488"} emissive={isDark ? "#22d3ee" : "#0d9488"} emissiveIntensity={isDark ? 2.1 : 1.05} />
      </mesh>
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.54, 56]} />
        <meshBasicMaterial color={isDark ? "#6366f1" : "#4338ca"} transparent opacity={isDark ? 0.72 : 0.58} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Home tilted elliptical orbital rings wrapping AROUND the mascot (NO sphere!)
// ---------------------------------------------------------------------------

function HomeOrbitalRingsScene({
  center,
  ringScale = 1,
  isDark,
  onNavigate,
}: {
  center: [number, number, number];
  ringScale?: number;
  isDark: boolean;
  onNavigate: (route: string) => void;
}) {
  const { shieldEventRef } = useOrbitShield();
  const ringsRef = useRef<THREE.Group>(null);
  const outerRingsRef = useRef<THREE.Group>(null);
  const shieldGlow1Ref = useRef<THREE.MeshStandardMaterial>(null);
  const shieldGlow2Ref = useRef<THREE.MeshStandardMaterial>(null);
  const nodeRefs = useRef<(THREE.Group | null)[]>([]);
  const spriteRefs = useRef<(THREE.Sprite | null)[]>([]);
  const matRefs = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const angleRef = useRef<number>(ORBIT_INITIAL_PHASE);
  const speedRef = useRef<number>(ORBIT_BASE_SPEED);
  const scaleRefs = useRef<number[]>([0.92, 0.92, 0.92, 0.92]);
  const liftRefs = useRef<number[]>([0, 0, 0, 0]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const hoveredRef = useRef<number | null>(null);

  // Damped spring state for opposite-tilt defensive orbit shield animation
  const springRef = useRef({
    rx: 0.14,
    ry: 0,
    rz: 0.25,
    vrx: 0,
    vry: 0,
    vrz: 0,
    oRx: 0.28,
    oRy: 0.14,
    oRz: 0.18,
    voRx: 0,
    voRy: 0,
    voRz: 0,
    cluster: 1,
    emissive: 1.0,
    lastKey: 0,
  });

  useEffect(() => {
    hoveredRef.current = hoveredIdx;
  }, [hoveredIdx]);

  const { ring1Pts, ring2Pts, ring3Pts } = useMemo(() => {
    const makeEllipse = (rx: number, rz: number, segs = 128) => {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push([Math.cos(a) * rx, 0, Math.sin(a) * rz]);
      }
      return pts;
    };
    return {
      ring1Pts: makeEllipse(ORBIT_RX, ORBIT_RZ),
      ring2Pts: makeEllipse(2.02, 1.3),
      ring3Pts: makeEllipse(2.42, 1.52),
    };
  }, []);

  useEffect(() => {
    if (hoveredIdx !== null) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hoveredIdx]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const sp = springRef.current;

    // Evaluate defensive orbit shield impulse (1.5s total protective cycle)
    const shield = shieldEventRef.current;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const elapsedSec = shield.key > 0 ? Math.max(0, (nowMs - shield.triggeredAt) / 1000) : 99;
    const shieldActive = elapsedSec < 1.55;
    const dir = shield.dir;

    // Envelope: sharp rise during first 0.42s defensive hold, smooth ease back to idle over ~1.5s
    let envelope = 0;
    if (elapsedSec < 0.42) {
      envelope = 1;
    } else if (elapsedSec < 1.55) {
      const fade = (elapsedSec - 0.42) / 1.13;
      envelope = Math.max(0, 1 - fade * fade * (3 - 2 * fade));
    }

    // Idle orientation + opposite protective shield target
    const idleRx = 0.14;
    const idleRy = 0;
    const idleRz = 0.25 + Math.sin(t * 0.35) * 0.02;

    const targetRx = THREE.MathUtils.lerp(idleRx, -0.34, envelope);
    const targetRy = THREE.MathUtils.lerp(idleRy, 0.42 * dir, envelope);
    const targetRz = THREE.MathUtils.lerp(idleRz, -0.34 * dir, envelope);

    // Secondary crossed gyroscopic shield ring tilts counter-opposite
    const targetORx = THREE.MathUtils.lerp(0.28, -0.24, envelope);
    const targetORy = THREE.MathUtils.lerp(0.14, -0.52 * dir, envelope);
    const targetORz = THREE.MathUtils.lerp(0.18, -0.24 * dir, envelope);

    // Damped spring physics (stiffness = 120, damping = 14)
    const stiffness = 120;
    const damping = 14;
    sp.vrx += ((targetRx - sp.rx) * stiffness - sp.vrx * damping) * dt;
    sp.vry += ((targetRy - sp.ry) * stiffness - sp.vry * damping) * dt;
    sp.vrz += ((targetRz - sp.rz) * stiffness - sp.vrz * damping) * dt;
    sp.rx += sp.vrx * dt;
    sp.ry += sp.vry * dt;
    sp.rz += sp.vrz * dt;

    sp.voRx += ((targetORx - sp.oRx) * stiffness - sp.voRx * damping) * dt;
    sp.voRy += ((targetORy - sp.oRy) * stiffness - sp.voRy * damping) * dt;
    sp.voRz += ((targetORz - sp.oRz) * stiffness - sp.voRz * damping) * dt;
    sp.oRx += sp.voRx * dt;
    sp.oRy += sp.voRy * dt;
    sp.oRz += sp.voRz * dt;

    const kUi = 1 - Math.exp(-8.5 * dt);
    sp.cluster = THREE.MathUtils.lerp(sp.cluster, shieldActive ? 1 - envelope * 0.075 : 1, kUi);
    const targetEmissive = THREE.MathUtils.lerp(1.0, 2.8, envelope);
    sp.emissive = THREE.MathUtils.lerp(sp.emissive, targetEmissive, kUi);

    if (ringsRef.current) {
      ringsRef.current.rotation.set(sp.rx, sp.ry, sp.rz);
      ringsRef.current.scale.setScalar(sp.cluster);
    }
    if (outerRingsRef.current) {
      outerRingsRef.current.rotation.set(sp.oRx, sp.oRy, sp.oRz);
      outerRingsRef.current.scale.setScalar(THREE.MathUtils.lerp(1, 0.94, envelope));
    }

    if (shieldGlow1Ref.current) {
      shieldGlow1Ref.current.emissiveIntensity = sp.emissive;
      shieldGlow1Ref.current.opacity = THREE.MathUtils.lerp(isDark ? 0.34 : 0.22, isDark ? 0.88 : 0.65, envelope);
    }
    if (shieldGlow2Ref.current) {
      shieldGlow2Ref.current.emissiveIntensity = sp.emissive * 0.92;
      shieldGlow2Ref.current.opacity = THREE.MathUtils.lerp(isDark ? 0.22 : 0.16, isDark ? 0.72 : 0.52, envelope);
    }

    // Gently pause on hover, or surge spin speed up to ~4.8x during defensive shield pulse
    const shieldBoost = 1 + envelope * 3.8;
    const targetSpeed = hoveredRef.current !== null ? 0 : ORBIT_BASE_SPEED * shieldBoost;
    const kSpeed = 1 - Math.exp(-5.5 * dt);
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, targetSpeed, kSpeed);
    angleRef.current = (angleRef.current + speedRef.current * dt) % (Math.PI * 2);

    ORBITAL_NODES.forEach((node, i) => {
      const ref = nodeRefs.current[i];
      const spr = spriteRefs.current[i];
      const mat = matRefs.current[i];
      if (!ref) return;

      const theta = angleRef.current + node.phase;
      // Parametric ellipse inside ringsRef (inherits exact tilt & breathing rock of ring1!)
      const x = Math.cos(theta) * ORBIT_RX;
      const z = Math.sin(theta) * ORBIT_RZ;
      const isHovered = hoveredRef.current === i;

      // Subtle vertical float + extra lift on hover
      liftRefs.current[i] = THREE.MathUtils.lerp(liftRefs.current[i], isHovered ? 0.14 : 0, kUi);
      const bob = Math.sin(t * 1.4 + i * 1.5) * 0.04;
      ref.position.set(x, bob + liftRefs.current[i], z);

      // Depth factor: 0 = farthest behind mascot, 1 = closest in front of platform
      const depthNorm = THREE.MathUtils.clamp((z + ORBIT_RZ) / (ORBIT_RZ * 2), 0, 1);
      const depthScale = THREE.MathUtils.lerp(0.76, 1.08, depthNorm);
      const targetScale = depthScale * (isHovered ? 1.18 : 1.0);
      scaleRefs.current[i] = THREE.MathUtils.lerp(scaleRefs.current[i], targetScale, kUi);

      if (spr) {
        const s = scaleRefs.current[i];
        spr.scale.set(s, s, 1);
        spr.renderOrder = isHovered ? 26 : z >= 0.32 ? 22 : 6;
      }
      if (mat) {
        const targetOpacity = isHovered ? 1.0 : THREE.MathUtils.lerp(0.78, 1.0, depthNorm);
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, kUi);
      }
    });
  });

  return (
    <group position={center} scale={ringScale}>
      <group ref={ringsRef} rotation={[0.14, 0, 0.25]} position={[0, -0.08, -0.25]}>
        <Line points={ring1Pts} color={isDark ? "#22d3ee" : "#0284c7"} lineWidth={2.5} transparent opacity={isDark ? 0.92 : 0.88} renderOrder={2} />
        <Line points={ring2Pts} color={isDark ? "#6366f1" : "#4338ca"} lineWidth={1.9} transparent opacity={isDark ? 0.8 : 0.72} renderOrder={2} />
        <Line points={ring3Pts} color={isDark ? "#38bdf8" : "#475569"} lineWidth={1.3} transparent opacity={isDark ? 0.52 : 0.45} renderOrder={2} />

        {/* Glowing elliptical energy shield rings pulsing emissiveIntensity 1.0 -> 2.8 on click */}
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[ORBIT_RX, ORBIT_RZ, 1]}>
          <torusGeometry args={[1, 0.011, 10, 96]} />
          <meshStandardMaterial
            ref={shieldGlow1Ref}
            color={isDark ? "#00F2FE" : "#0284c7"}
            emissive={isDark ? "#00F2FE" : "#0ea5e9"}
            emissiveIntensity={1.0}
            transparent
            opacity={isDark ? 0.34 : 0.22}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[2.02, 1.3, 1]}>
          <torusGeometry args={[1, 0.008, 10, 96]} />
          <meshStandardMaterial
            ref={shieldGlow2Ref}
            color={isDark ? "#6366F1" : "#4338ca"}
            emissive={isDark ? "#6366F1" : "#6366f1"}
            emissiveIntensity={1.0}
            transparent
            opacity={isDark ? 0.22 : 0.16}
            depthWrite={false}
          />
        </mesh>

        {/* Nodes live inside ringsRef so they stay locked onto the exact tilted elliptical ring */}
        {ORBITAL_NODES.map((node, i) => {
          const startTheta = ORBIT_INITIAL_PHASE + node.phase;
          return (
            <group
              key={node.route}
              ref={(el) => {
                nodeRefs.current[i] = el;
              }}
              position={[Math.cos(startTheta) * ORBIT_RX, 0, Math.sin(startTheta) * ORBIT_RZ]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredIdx(i);
              }}
              onPointerOut={() => setHoveredIdx(null)}
              onClick={(e) => {
                e.stopPropagation();
                onNavigate(node.route);
              }}
            >
              <mesh>
                <sphereGeometry args={[0.38, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <OrbitalBadgeSprite
                label={node.label}
                hint={node.hint}
                icon={node.icon}
                color={node.color}
                isDark={isDark}
                active={hoveredIdx === i}
                spriteRef={(el) => {
                  spriteRefs.current[i] = el;
                }}
                matRef={(el) => {
                  matRefs.current[i] = el;
                }}
              />
            </group>
          );
        })}
      </group>

      <group ref={outerRingsRef} rotation={[0.28, 0.14, 0.18]} position={[0, -0.1, -0.28]}>
        <Line points={ring2Pts} color={isDark ? "#818cf8" : "#334155"} lineWidth={1.2} transparent opacity={isDark ? 0.46 : 0.38} renderOrder={2} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Secondary route 3D scenes
// ---------------------------------------------------------------------------

function SpeakAudioScene({
  isDark,
  speechLevelRef,
}: {
  isDark: boolean;
  speechLevelRef: MutableRefObject<number>;
}) {
  const knotRef = useRef<THREE.Mesh>(null);
  const barRefs = useRef<(THREE.Mesh | null)[]>([]);
  const bars = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const live = speechLevelRef.current;
    const energy = live > 0.03 ? live : 0.28 + Math.abs(Math.sin(t * 2.2)) * 0.22;
    if (knotRef.current) {
      knotRef.current.rotation.x = t * 0.35;
      knotRef.current.rotation.y = t * 0.5;
      const s = 0.8 + energy * 0.2;
      knotRef.current.scale.set(s, s, s);
    }
    bars.forEach((i) => {
      const bar = barRefs.current[i];
      if (!bar) return;
      const wave = Math.abs(Math.sin(t * 4.5 + i * 0.55));
      const h = 0.18 + wave * (0.55 + energy * 1.05);
      bar.scale.y = h;
      bar.position.y = h * 0.24 - 0.5;
    });
  });

  return (
    <group position={[0.92, 1.15, -2.0]} scale={0.78}>
      <mesh ref={knotRef}>
        <torusKnotGeometry args={[0.68, 0.16, 140, 24]} />
        <meshStandardMaterial color={isDark ? "#22d3ee" : "#0ea5e9"} emissive="#6366f1" emissiveIntensity={isDark ? 0.9 : 0.4} metalness={0.8} roughness={0.18} />
      </mesh>
      {bars.map((i) => {
        const angle = (i / bars.length) * Math.PI * 2;
        const r = 1.6;
        return (
          <mesh key={i} ref={(el) => { barRefs.current[i] = el; }} position={[Math.cos(angle) * r, -0.4, Math.sin(angle) * r]}>
            <boxGeometry args={[0.08, 0.5, 0.08]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#22d3ee" : "#6366f1"} emissive={i % 2 === 0 ? "#22d3ee" : "#6366f1"} emissiveIntensity={isDark ? 1.4 : 0.75} roughness={0.25} />
          </mesh>
        );
      })}
    </group>
  );
}

function CompeteTrophyScene({ isDark }: { isDark: boolean }) {
  const trophyRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (trophyRef.current) {
      trophyRef.current.rotation.y = t * 0.55;
      trophyRef.current.position.y = 0.35 + Math.sin(t * 1.5) * 0.14;
    }
  });

  return (
    <group position={[0.78, 0.85, -2.0]} scale={0.72}>
      <mesh position={[0, -0.48, 0]}>
        <cylinderGeometry args={[1.45, 1.65, 0.14, 6]} />
        <meshStandardMaterial color={isDark ? "#0e152c" : "#cbd5e1"} emissive="#6366f1" emissiveIntensity={isDark ? 0.35 : 0.1} metalness={0.68} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.025, 12, 6]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={isDark ? 1.8 : 0.9} />
      </mesh>
      <group ref={trophyRef} position={[0, 0.35, 0]}>
        <mesh position={[0, -0.48, 0]}>
          <cylinderGeometry args={[0.36, 0.48, 0.22, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.1, 0.22, 0.45, 8]} />
          <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={0.85} metalness={0.75} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.36, 0]} scale={[1, 1.25, 1]}>
          <octahedronGeometry args={[0.52, 0]} />
          <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={isDark ? 1.2 : 0.5} metalness={0.9} roughness={0.08} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 1.15, 0]} scale={0.5}>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial color="#f8fafc" emissive="#22d3ee" emissiveIntensity={2.0} />
        </mesh>
      </group>
    </group>
  );
}

function ProjectsHypercubeScene({ isDark }: { isDark: boolean }) {
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);

  const corners = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push([x * 0.95, y * 0.95, z * 0.95]);
    return pts;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (outerRef.current) {
      outerRef.current.rotation.x = t * 0.25;
      outerRef.current.rotation.y = t * 0.36;
    }
    if (innerRef.current) {
      innerRef.current.rotation.x = -t * 0.42;
      innerRef.current.rotation.z = t * 0.3;
    }
  });

  return (
    <group position={[0.88, 1.25, -2.0]} scale={0.76}>
      <group ref={outerRef}>
        <mesh>
          <boxGeometry args={[1.9, 1.9, 1.9]} />
          <meshBasicMaterial color="#6366f1" wireframe transparent opacity={isDark ? 0.65 : 0.45} />
        </mesh>
        {corners.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={isDark ? 2.0 : 1.0} />
          </mesh>
        ))}
      </group>
      <group ref={innerRef}>
        <mesh>
          <boxGeometry args={[1.05, 1.05, 1.05]} />
          <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={isDark ? 0.85 : 0.6} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.4, 0]} />
          <meshStandardMaterial color="#6366f1" emissive="#22d3ee" emissiveIntensity={isDark ? 1.4 : 0.65} metalness={0.8} roughness={0.18} />
        </mesh>
      </group>
    </group>
  );
}

function CampusesGlobeScene({ isDark }: { isDark: boolean }) {
  const globeRef = useRef<THREE.Group>(null);
  const radius = 1.42;

  const { dotPositions, pins, arcPointsList } = useMemo(() => {
    const count = 480;
    const positions = new Float32Array(count * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      positions[i * 3] = Math.cos(theta) * r * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * r * radius;
    }
    const hubPins = INDIA_HUBS.map((hub) => ({
      ...hub,
      pos: latLngToVec3(hub.lat, hub.lng, radius + 0.04),
    }));
    const arcs: [number, number, number][][] = [];
    const delhi = hubPins[0].pos;
    for (let i = 1; i < hubPins.length; i++) {
      const end = hubPins[i].pos;
      const mid = delhi.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(radius + 0.38);
      arcs.push(new THREE.QuadraticBezierCurve3(delhi, mid, end).getPoints(28).map((p) => [p.x, p.y, p.z] as [number, number, number]));
    }
    return { dotPositions: positions, pins: hubPins, arcPointsList: arcs };
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (globeRef.current) {
      globeRef.current.rotation.y = -1.35 + Math.sin(t * 0.25) * 0.22;
      globeRef.current.rotation.x = 0.28 + Math.cos(t * 0.2) * 0.06;
    }
  });

  return (
    <group position={[0.88, 1.25, -2.0]} scale={0.78}>
      <group ref={globeRef}>
        <mesh>
          <sphereGeometry args={[radius - 0.03, 32, 32]} />
          <meshStandardMaterial color={isDark ? "#0a1026" : "#dbeafe"} transparent opacity={isDark ? 0.65 : 0.42} roughness={0.4} />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[dotPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial color={isDark ? "#6366f1" : "#4f46e5"} size={0.04} transparent opacity={isDark ? 0.85 : 0.72} />
        </points>
        {pins.map((pin) => (
          <mesh key={pin.name} position={pin.pos}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.4} />
          </mesh>
        ))}
        {arcPointsList.map((pts, idx) => (
          <Line key={idx} points={pts} color="#22d3ee" lineWidth={1.8} transparent opacity={0.85} />
        ))}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// GSAP-eased camera rig (includes close-up dolly-in during `thinking`!)
// ---------------------------------------------------------------------------

function CameraRig({
  pathname,
  action,
  stageX,
}: {
  pathname: string;
  action: MascotAction;
  stageX: number;
}) {
  const { camera, pointer, size } = useThree();
  const basePosRef = useRef({ x: 0.05, y: 1.32, z: 6.25 });
  const lookRef = useRef({ x: 0.22, y: 1.0, z: 0 });

  useEffect(() => {
    const isNarrow = size.width < 960;
    const preset = CAMERA_PRESETS[pathname] ?? CAMERA_PRESETS["/"];

    if (action === "thinking") {
      // Subtle push-in keeping the full-body thinking pose & glowing neon platform framed cleanly
      const targetPos = {
        x: isNarrow ? 0.0 : stageX - 0.14,
        y: isNarrow ? 1.44 : 1.36,
        z: isNarrow ? 7.2 : 5.95,
      };
      const targetLook = {
        x: isNarrow ? 0.0 : stageX - 0.1,
        y: isNarrow ? 1.05 : 1.04,
        z: 0,
      };
      const t1 = gsap.to(basePosRef.current, { ...targetPos, duration: 0.85, ease: "power3.out" });
      const t2 = gsap.to(lookRef.current, { ...targetLook, duration: 0.85, ease: "power3.out" });
      return () => {
        t1.kill();
        t2.kill();
      };
    }

    const t1 = gsap.to(basePosRef.current, {
      x: isNarrow ? 0 : preset.pos[0],
      y: isNarrow ? 1.5 : preset.pos[1],
      z: isNarrow ? preset.pos[2] + 1.65 : preset.pos[2],
      duration: 0.9,
      ease: "power3.out",
    });
    const t2 = gsap.to(lookRef.current, {
      x: isNarrow ? 0 : preset.look[0],
      y: preset.look[1],
      z: preset.look[2],
      duration: 0.9,
      ease: "power3.out",
    });
    return () => {
      t1.kill();
      t2.kill();
    };
  }, [pathname, action, stageX, size.width]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-5.0 * dt);
    const tx = basePosRef.current.x + pointer.x * (action === "thinking" ? 0.08 : 0.2);
    const ty = basePosRef.current.y + pointer.y * (action === "thinking" ? 0.06 : 0.12);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, k);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, k);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, basePosRef.current.z, k);
    camera.lookAt(lookRef.current.x, lookRef.current.y, lookRef.current.z);
  });

  return null;
}

// ---------------------------------------------------------------------------
// Complete 3D scene contents
// ---------------------------------------------------------------------------

function SceneContent({ onBeatChange }: { onBeatChange: (label: string | null) => void }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const pathname = usePathname();
  const router = useRouter();
  const {
    action,
    setAction,
    waveKey,
    bubbleText,
    setBubbleText,
    showBubble,
    setShowBubble,
    speechLevelRef,
    introPhase,
  } = useMascot();
  const { size } = useThree();
  const isMobile = size.width < 640;
  const isTablet = size.width >= 640 && size.width < 1024;
  const isLaptop = size.width >= 1024 && size.width < 1280;

  const stagePosition: [number, number, number] = isMobile
    ? [0.0, -1.52, -0.3]
    : isTablet
      ? [0.0, -1.24, -0.2]
      : isLaptop
        ? [1.55, -0.36, 0.0]
        : [1.86, -0.34, 0.0];
  const boyScale = isMobile ? 0.56 : isTablet ? 0.7 : isLaptop ? 0.88 : 1.0;
  const ringScale = isMobile ? 0.62 : isTablet ? 0.76 : isLaptop ? 0.88 : 1.0;

  const handleWaveComplete = useCallback(() => {
    setAction("idle");
    setShowBubble(false);
  }, [setAction, setShowBubble]);

  const handleActionComplete = useCallback(
    (completed: MascotAction) => {
      if (completed === "speaking" || completed === "thinking" || completed === "celebrate") {
        setAction("idle");
      }
    },
    [setAction]
  );

  // Clicking directly on the boy cycles fun real video reactions & makes him interactive!
  const interactIndexRef = useRef(0);
  const handleBoyClick = useCallback(() => {
    const cycle: { act: MascotAction; msg: string }[] = [
      { act: "intro_wave", msg: `${WELCOME_GREETING} 👋` },
      { act: "speaking", msg: "Ask me about hackathons, live paid projects, or the Speaker Booth!" },
      { act: "thinking", msg: "Hmm… let me think of your best competition track!" },
      { act: "celebrate", msg: "Let's build, pitch, and win together! 🎉" },
    ];
    const next = cycle[interactIndexRef.current % cycle.length];
    interactIndexRef.current += 1;
    setBubbleText(next.msg);
    setShowBubble(true);
    setAction(next.act);
  }, [setAction, setBubbleText, setShowBubble]);

  return (
    <>
      <fog attach="fog" args={[isDark ? "#05060f" : "#eef2f9", 11, 26]} />

      <Environment resolution={256} frames={1} environmentIntensity={isDark ? 0.65 : 0.85}>
        <Lightformer form="rect" intensity={2.4} position={[0, 6, 4]} rotation={[Math.PI / 2.2, 0, 0]} scale={[10, 4, 1]} color="#fff7ed" />
        <Lightformer form="rect" intensity={1.9} position={[6, 2.5, -2]} rotation={[0, -Math.PI / 2.2, 0]} scale={[6, 5, 1]} color="#22d3ee" />
        <Lightformer form="rect" intensity={1.7} position={[-6, 2.5, 2]} rotation={[0, Math.PI / 2.2, 0]} scale={[6, 5, 1]} color="#fde68a" />
      </Environment>

      <ambientLight intensity={isDark ? 0.72 : 0.92} color="#fffaf5" />
      <hemisphereLight args={[isDark ? "#f8fafc" : "#ffffff", isDark ? "#1e1b4b" : "#cbd5e1", isDark ? 0.62 : 0.75]} />
      <directionalLight
        position={[2.4, 3.8, 6.2]}
        intensity={isDark ? 2.25 : 1.95}
        color="#fff4e8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-2.2, 4.2, -3.2]} intensity={isDark ? 1.25 : 0.9} color="#ffd6b0" />
      <directionalLight position={[4.8, 2.8, -3.4]} intensity={isDark ? 1.65 : 1.0} color="#22d3ee" />
      <pointLight position={[-3.4, 2.2, 2.4]} intensity={isDark ? 1.35 : 0.75} color="#818cf8" distance={14} />

      <CameraRig pathname={pathname} action={action} stageX={stagePosition[0]} />

      <Sparkles
        count={isDark ? 85 : 42}
        scale={[14, 7, 10]}
        size={isDark ? 1.6 : 1.2}
        speed={0.28}
        color={isDark ? "#38bdf8" : "#6366f1"}
        opacity={isDark ? 0.5 : 0.3}
        position={[1.0, 1.8, -1.5]}
      />

      {/* Orbital rings cleanly framing BEHIND the boy's chest emblem & face */}
      {pathname === "/speak" ? (
        <SpeakAudioScene isDark={isDark} speechLevelRef={speechLevelRef} />
      ) : pathname === "/compete" ? (
        <CompeteTrophyScene isDark={isDark} />
      ) : pathname === "/projects" ? (
        <ProjectsHypercubeScene isDark={isDark} />
      ) : pathname === "/campuses" ? (
        <CampusesGlobeScene isDark={isDark} />
      ) : (
        <HomeOrbitalRingsScene
          center={[stagePosition[0], stagePosition[1] + 1.02 * boyScale, stagePosition[2] - 0.18]}
          ringScale={ringScale}
          isDark={isDark}
          onNavigate={(route) => router.push(route)}
        />
      )}

      <NeonPlatform position={stagePosition} isDark={isDark} />

      <InteractUpBoy
        action={action}
        waveKey={waveKey}
        bubbleText={bubbleText}
        showBubble={introPhase === "done" ? showBubble : false}
        speechLevelRef={speechLevelRef}
        onBeatChange={onBeatChange}
        onActionComplete={handleActionComplete}
        onInteractClick={handleBoyClick}
        onWaveComplete={handleWaveComplete}
        position={stagePosition}
        rotationY={isMobile || isTablet ? -0.05 : -0.1}
        scale={boyScale}
        isDark={isDark}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Floating bottom-right Mascot Action Bar + AI Voice Chat UI + Live Beat Indicator
// ---------------------------------------------------------------------------

const ACTION_BUTTONS: { label: string; action: MascotAction; icon: typeof Hand }[] = [
  { label: "Wave", action: "intro_wave", icon: Hand },
  { label: "Speak", action: "speaking", icon: Mic },
  { label: "Think", action: "thinking", icon: Lightbulb },
  { label: "Cheer", action: "celebrate", icon: PartyPopper },
];

export default function InteractUpWorld() {
  const {
    action,
    setAction,
    replayWave,
    setBubbleText,
    setShowBubble,
    speechLevelRef,
    greetingRequestKey,
  } = useMascot();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [lastProvider, setLastProvider] = useState<"gemini" | "openai" | "fallback" | null>(null);
  const [lastReply, setLastReply] = useState<string>("");
  const [beatLabel, setBeatLabel] = useState<string | null>(null);
  const actionRef = useRef<MascotAction>(action);
  useEffect(() => {
    actionRef.current = action;
  }, [action]);
  const historyRef = useRef<ChatHistoryMessage[]>([]);
  const bubbleHideTimerRef = useRef<number | null>(null);

  const scheduleBubbleHide = useCallback(
    (delayMs: number) => {
      if (bubbleHideTimerRef.current !== null) {
        window.clearTimeout(bubbleHideTimerRef.current);
      }
      bubbleHideTimerRef.current = window.setTimeout(() => {
        setShowBubble(false);
      }, delayMs);
    },
    [setShowBubble]
  );

  const handleAssistantQuery = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      setIsSending(true);
      setAction("thinking");
      setBubbleText(`Thinking about: ${text.slice(0, 38)}${text.length > 38 ? "…" : ""}`);
      setShowBubble(true);

      const { data } = await sendAssistantChat({
        message: text,
        history: historyRef.current.slice(-6),
      });

      historyRef.current = [
        ...historyRef.current.slice(-6),
        { role: "user" as const, content: text },
        { role: "assistant" as const, content: data.reply },
      ];
      setLastProvider(data.provider);
      setLastReply(data.reply);
      setBubbleText(data.reply);
      setShowBubble(true);
      setAction(data.suggested_action || "speaking");
      setIsSending(false);

      if (data.navigate_to) {
        router.push(data.navigate_to);
      }

      speakRef.current(data.reply);
      scheduleBubbleHide(12000);
    },
    [isSending, router, scheduleBubbleHide, setAction, setBubbleText, setShowBubble]
  );

  const voice = useVoiceAssistant({
    speechLevelRef,
    onFinalTranscript: (transcript) => {
      void handleAssistantQuery(transcript);
    },
    onSpeakStart: () => {
      setShowBubble(true);
    },
    onSpeakEnd: () => {
      // Only return to idle automatically if we were in `speaking` — never cut off a `Wave` early!
      if (actionRef.current === "speaking") {
        setAction("idle");
      }
      scheduleBubbleHide(8000);
    },
  });

  const speakRef = useRef(voice.speak);
  useEffect(() => {
    speakRef.current = voice.speak;
  }, [voice.speak]);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (bubbleHideTimerRef.current !== null) {
        window.clearTimeout(bubbleHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (greetingRequestKey === 0) return;
    setBubbleText(`${WELCOME_GREETING} 👋`);
    setShowBubble(true);
    voice.speak(WELCOME_GREETING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [greetingRequestKey]);

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const msg = typedInput;
    setTypedInput("");
    void handleAssistantQuery(msg);
  };

  if (!mounted) {
    return null;
  }

  return (
    <div
      className="intro-mascot-drop pointer-events-auto absolute inset-0 z-0 h-full w-full"
      aria-label="InteractUp live 3D world"
    >
      <Canvas
        shadows={false}
        dpr={[1, 1.5]}
        camera={{ position: [0.05, 1.32, 6.25], fov: 40, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
      >
        <SceneContent onBeatChange={setBeatLabel} />
      </Canvas>
    </div>
  );
}
