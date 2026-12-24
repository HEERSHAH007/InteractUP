"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uDark;
  uniform float uScroll;

  const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

  float hash21(vec2 p) {
    vec2 px = fract(p * vec2(123.34, 456.21));
    float d = dot(px, px + 45.32);
    return fract((px.x + d) * (px.y + d));
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = ROT * p * 2.04 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  float fbm5(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = ROT * p * 2.04 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  float fbm6(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 6; i++) {
      v += a * noise(p);
      p = ROT * p * 2.04 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  float stardust(vec2 uv, float aspect, float t) {
    vec2 g1 = uv * vec2(145.0 * aspect, 145.0);
    vec2 id1 = floor(g1);
    vec2 f1 = fract(g1) - 0.5;
    float rnd1 = hash21(id1);
    float s1 = 0.0;
    if (rnd1 > 0.991) {
      vec2 jitter = vec2(hash21(id1 + 3.1), hash21(id1 + 9.7)) - 0.5;
      float d = length(f1 - jitter * 0.6);
      float twinkle = 0.62 + 0.38 * sin(t * 18.0 + rnd1 * 90.0);
      s1 = smoothstep(0.11, 0.0, d) * twinkle * 0.55;
    }

    vec2 g2 = uv * vec2(72.0 * aspect, 72.0);
    vec2 id2 = floor(g2);
    vec2 f2 = fract(g2) - 0.5;
    float rnd2 = hash21(id2 + 41.2);
    float s2 = 0.0;
    if (rnd2 > 0.9945) {
      vec2 jitter = vec2(hash21(id2 + 12.4), hash21(id2 + 27.9)) - 0.5;
      float d = length(f2 - jitter * 0.55);
      float twinkle = 0.68 + 0.32 * sin(t * 12.0 + rnd2 * 120.0);
      s2 = smoothstep(0.10, 0.0, d) * twinkle * 0.65;
    }
    return s1 + s2;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    // Gentle scroll parallax so wisps subtly drift past as you scroll down the whole page
    vec2 scrollShift = vec2(uScroll * 0.00004, -uScroll * 0.00022);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Ultra-slow minimum-speed cosmic drift
    float t = uTime;
    vec2 np = p * 2.05 + scrollShift;

    // Two-stage rotated domain-warped fBM producing delicate curling wisps
    vec2 q = vec2(
      fbm5(np + vec2(t * 0.72, -t * 0.30)),
      fbm5(np + vec2(5.2, 1.3) + vec2(-t * 0.40, t * 0.52))
    );
    vec2 r = vec2(
      fbm5(np + 3.4 * q + vec2(1.7, 9.2) + vec2(t * 0.34, t * 0.22)),
      fbm5(np + 3.4 * q + vec2(8.3, 2.8) + vec2(-t * 0.26, t * 0.32))
    );
    float f = fbm6(np + 3.8 * r);

    // Sparse macro coverage across the ENTIRE viewport (~50% wispy clouds, ~50% calm space)
    float macroMask = fbm4(p * 1.25 + scrollShift * 0.65 + vec2(1.8, -1.2) + vec2(t * 0.22, -t * 0.16));
    float sparse = smoothstep(0.30, 0.72, macroMask);

    // Delicate smoky filament ridges (never a solid neon wall)
    float ridgeA = pow(max(0.0, 1.0 - abs(r.x * 2.0 - 1.0)), 2.4);
    float ridgeB = pow(max(0.0, 1.0 - abs(r.y * 2.0 - 1.0)), 2.9);
    float ridgeF = pow(max(0.0, 1.0 - abs(f * 2.0 - 1.0)), 2.2);

    float smoke = pow(clamp(f * 1.15 - 0.14, 0.0, 1.0), 1.45);
    float wisp = clamp((smoke * 0.52 + ridgeA * 0.58 + ridgeB * 0.42 + ridgeF * 0.34) * (0.28 + 0.72 * sparse), 0.0, 1.0);
    float edge = pow(clamp((ridgeA * 0.68 + ridgeF * 0.52) * (0.22 + 0.78 * sparse), 0.0, 1.0), 2.0);

    // Organic color variation between muted teal/cyan and dusty violet across the whole viewport
    float violetMix = smoothstep(0.38, 0.72, q.y);
    float tealEnv = (1.0 - violetMix * 0.72) * sparse;
    float violetEnv = violetMix * sparse;

    // Gentle calming ease behind top-left headline area near scroll=0
    vec2 tlDelta = (uv - vec2(0.20, 0.68)) / vec2(0.32, 0.32);
    float topLeftEase = exp(-dot(tlDelta, tlDelta) * 1.2) * smoothstep(420.0, 0.0, uScroll);
    float calmFactor = 1.0 - topLeftEase * 0.18;

    // --- DARK MODE: Deep obsidian #040814 + medium-dull teal/cyan/violet wisps (~40% softer) ---
    vec3 dBase       = vec3(0.016, 0.031, 0.078); // #040814
    vec3 dDeepTeal   = vec3(0.045, 0.240, 0.320);
    vec3 dTeal       = vec3(0.060, 0.430, 0.460);
    vec3 dCyan       = vec3(0.080, 0.540, 0.650);
    vec3 dDeepViolet = vec3(0.180, 0.110, 0.360);
    vec3 dViolet     = vec3(0.420, 0.240, 0.780);

    vec3 darkCol = dBase;
    darkCol += dDeepTeal * (tealEnv * smoke) * 0.46 * calmFactor;
    darkCol += dDeepViolet * (violetEnv * smoke) * 0.44 * calmFactor;
    darkCol += mix(dTeal, dCyan, 0.35) * (tealEnv * wisp) * 0.34 * calmFactor;
    darkCol += dViolet * (violetEnv * wisp) * 0.32 * calmFactor;
    darkCol += mix(dCyan, vec3(0.75, 0.90, 0.96), 0.25) * (tealEnv * edge) * 0.22 * calmFactor;
    darkCol += mix(dViolet, vec3(0.85, 0.78, 0.96), 0.30) * (violetEnv * edge) * 0.17 * calmFactor;

    // Very subtle stardust drifting gently in deep space pockets
    float stars = stardust(uv + vec2(0.0, -uScroll * 0.00005), aspect, t);
    darkCol += vec3(0.76, 0.90, 0.98) * stars * (1.0 - wisp * 0.35) * 0.68;

    // --- LIGHT MODE: Clean soft cool-slate canvas with subtle medium-dull ambient wisps ---
    // Solid bright Electric Blue (#1D4ED8) & Royal Violet (#6D28D9) text stays sharp and high-contrast
    vec3 lBase   = vec3(0.902, 0.925, 0.957); // soft cool slate canvas
    vec3 lSlate  = vec3(0.520, 0.585, 0.685);
    vec3 lCyan   = vec3(0.360, 0.615, 0.695);
    vec3 lViolet = vec3(0.545, 0.495, 0.725);

    vec3 lightGas = mix(mix(lCyan, lSlate, 0.42), mix(lViolet, lSlate, 0.38), violetMix);
    vec3 lightCol = lBase;
    lightCol = mix(lightCol, lightGas, clamp((wisp * sparse) * 0.48 * calmFactor, 0.0, 0.40));
    lightCol = mix(lightCol, lightGas, clamp((edge * sparse) * 0.26 * calmFactor, 0.0, 0.22));

    vec3 finalCol = mix(lightCol, darkCol, uDark);
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

/**
 * Global, fixed fullscreen WebGL / GLSL wispy cosmic gas atmosphere.
 * - Medium-dull, sparse flowing wisps drifting across the entire scrollable site.
 * - Zero CSS filter: blur() blobs and zero grid pattern.
 * - Ultra-slow minimum-speed drift (uTime = elapsed * 0.036) with gentle scroll parallax.
 * - Strictly pointer-events-none at z-0 so buttons, scrolling, and 3D interactions stay untouched.
 */
export function HeroAtmosphere() {
  const { resolvedTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const darkTargetRef = useRef<number>(1);
  const scrollTargetRef = useRef<number>(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const syncDom = () => {
      darkTargetRef.current = document.documentElement.classList.contains("dark") ? 1 : 0;
    };
    const onScroll = () => {
      scrollTargetRef.current = window.scrollY || 0;
    };
    syncDom();
    onScroll();

    const obs = new MutationObserver(syncDom);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (resolvedTheme) {
      darkTargetRef.current = resolvedTheme !== "light" ? 1 : 0;
    }
  }, [mounted, resolvedTheme]);

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
        depth: false,
        stencil: false,
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTime: { value: 4.5 },
      uDark: { value: darkTargetRef.current },
      uScroll: { value: scrollTargetRef.current },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    const resize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };
    resize();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId: number | null = null;
    const startMs = performance.now();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    window.addEventListener("resize", resize);

    const render = (nowMs: number) => {
      const elapsedSec = (nowMs - startMs) / 1000;
      if (!reducedMotion) {
        // Minimum calm cosmic drift speed
        uniforms.uTime.value = 4.5 + elapsedSec * 0.036;
      }
      // Smooth theme transition
      const darkDiff = darkTargetRef.current - uniforms.uDark.value;
      if (Math.abs(darkDiff) > 0.002) {
        uniforms.uDark.value += darkDiff * 0.14;
      } else {
        uniforms.uDark.value = darkTargetRef.current;
      }
      // Smooth scroll parallax
      const scrollDiff = scrollTargetRef.current - uniforms.uScroll.value;
      if (Math.abs(scrollDiff) > 0.5) {
        uniforms.uScroll.value += scrollDiff * 0.12;
      } else {
        uniforms.uScroll.value = scrollTargetRef.current;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [mounted]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full select-none"
    />
  );
}
