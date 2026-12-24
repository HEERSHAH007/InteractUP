"use client";

import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState } from "react";

export interface ParticleTextLine {
  text: string;
  gradient?: boolean;
}

export interface ParticleTextProps {
  lines: ParticleTextLine[];
  className?: string;
  /** Repulsion radius around the cursor in CSS pixels */
  radius?: number;
  /** Push strength when the cursor moves near particles */
  repulsionStrength?: number;
  /** Spring return factor toward original position */
  ease?: number;
  /** Velocity damping factor */
  friction?: number;
  /** Accessible / SEO label; defaults to joining lines */
  ariaLabel?: string;
}

interface Particle {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  seed: number;
  gradient: boolean;
}

const DEFAULT_FONT_CLASS =
  "text-[clamp(1.75rem,5.2vw,3.15rem)] font-extrabold uppercase leading-[1.06] tracking-tight";

/**
 * Interactive HTML5 Canvas particle headline.
 * - Keeps undisturbed letters 100% razor-sharp native typography at ALL times
 *   using a batched destination-out cutout mask only for displaced particles.
 * - Snappy hover disintegration + fast spring re-integration with ZERO visible snap/pop
 *   as each particle's cutout heals smoothly back into the antialiased glyph.
 * - Fully responsive, high-DPI aware, and auto-updates on Dark / Light theme switches.
 */
export function ParticleText({
  lines,
  className = DEFAULT_FONT_CLASS,
  radius = 88,
  repulsionStrength = 19,
  ease = 0.24,
  friction = 0.68,
  ariaLabel,
}: ParticleTextProps) {
  const { resolvedTheme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const particlesRef = useRef<Particle[]>([]);
  const stepRef = useRef<number>(2);
  const dimsRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 1 });
  const pointerRef = useRef<{ x: number; y: number; active: boolean; vx: number; vy: number }>({
    x: -9999,
    y: -9999,
    active: false,
    vx: 0,
    vy: 0,
  });
  const rafRef = useRef<number | null>(null);
  const isAnimatingRef = useRef<boolean>(false);
  const settledRef = useRef<boolean>(true);
  const reducedMotionRef = useRef<boolean>(false);
  const isDarkRef = useRef<boolean>(true);

  const [mounted, setMounted] = useState(false);
  const [domDark, setDomDark] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const syncDark = () => {
        setDomDark(document.documentElement.classList.contains("dark"));
      };
      syncDark();
      const observer = new MutationObserver(syncDark);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      return () => observer.disconnect();
    }
  }, []);

  const isDark = mounted ? (resolvedTheme ? resolvedTheme !== "light" : domDark) : true;
  isDarkRef.current = isDark;

  const drawSharpSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    const offscreen = offscreenRef.current;
    if (!canvas || !offscreen) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w, h, dpr } = dimsRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(offscreen, 0, 0, w, h);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    isAnimatingRef.current = false;
  }, []);

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const offscreen = offscreenRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!canvas || !offscreen || !maskCanvas) {
      stopLoop();
      return;
    }
    const ctx = canvas.getContext("2d");
    const mctx = maskCanvas.getContext("2d");
    if (!ctx || !mctx) {
      stopLoop();
      return;
    }

    const { w, h, dpr } = dimsRef.current;
    const particles = particlesRef.current;
    const pointer = pointerRef.current;
    const step = stepRef.current;
    const dark = isDarkRef.current;

    // Decay pointer momentum rapidly for snappy response
    pointer.vx *= 0.72;
    pointer.vy *= 0.72;

    const rSq = radius * radius;
    const baseParticleR = step * 0.62;
    // Re-integrate even faster once pointer leaves the headline
    const activeEase = pointer.active ? ease : Math.min(0.42, ease * 1.32);
    const activeFriction = pointer.active ? friction : Math.max(0.55, friction - 0.06);

    const displaced: Particle[] = [];
    const displacedDist: number[] = [];

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (pointer.active && !reducedMotionRef.current) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < rSq && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const falloff = (radius - dist) / radius;
          const force = falloff * Math.sqrt(falloff) * repulsionStrength;
          const nx = dx / dist;
          const ny = dy / dist;

          // Snappy outward burst + light swirl + pointer sweep momentum
          const swirlSign = p.seed > 0.5 ? 1 : -1;
          const swirl = falloff * 2.1 * swirlSign;
          p.vx +=
            nx * force +
            -ny * swirl +
            pointer.vx * falloff * 0.14 +
            (p.seed - 0.5) * 0.75 * falloff;
          p.vy +=
            ny * force +
            nx * swirl +
            pointer.vy * falloff * 0.14 +
            Math.cos(p.seed * 18) * 0.62 * falloff;
        }
      }

      // Fast spring return back to exact origin
      const returnX = p.ox - p.x;
      const returnY = p.oy - p.y;
      p.vx = (p.vx + returnX * activeEase) * activeFriction;
      p.vy = (p.vy + returnY * activeEase) * activeFriction;
      p.x += p.vx;
      p.y += p.vy;

      // Softly bound displaced particles inside the headline box
      const pad = 2;
      if (p.x < pad) {
        p.x = pad;
        p.vx *= -0.35;
      } else if (p.x > w - pad) {
        p.x = w - pad;
        p.vx *= -0.35;
      }
      if (p.y < pad) {
        p.y = pad;
        p.vy *= -0.35;
      } else if (p.y > h - pad) {
        p.y = h - pad;
        p.vy *= -0.35;
      }

      const disp = Math.hypot(p.ox - p.x, p.oy - p.y);
      const speed = Math.abs(p.vx) + Math.abs(p.vy);

      if (disp > 0.25 || speed > 0.08) {
        displaced.push(p);
        displacedDist.push(disp);
      } else {
        p.x = p.ox;
        p.y = p.oy;
        p.vx = 0;
        p.vy = 0;
      }
    }

    // 1. Draw full razor-sharp antialiased text onto maskCanvas
    mctx.globalCompositeOperation = "source-over";
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.clearRect(0, 0, w, h);
    mctx.drawImage(offscreen, 0, 0, w, h);

    // 2. Smoothly erase ONLY the origin spots of actively displaced particles.
    //    As each particle rushes home, its hole radius shrinks smoothly to 0,
    //    healing the real crisp glyph invisibly with ZERO pop/snap!
    if (displaced.length > 0) {
      mctx.globalCompositeOperation = "destination-out";
      mctx.fillStyle = "#000000";
      mctx.beginPath();
      const fullHoleR = step * 0.96;
      for (let i = 0; i < displaced.length; i++) {
        const disp = displacedDist[i];
        const heal = Math.min(1, disp / 6.5);
        if (heal <= 0.03) continue;
        const p = displaced[i];
        const holeR = fullHoleR * heal;
        mctx.moveTo(p.ox + holeR, p.oy);
        mctx.arc(p.ox, p.oy, holeR, 0, Math.PI * 2);
      }
      mctx.fill();
    }

    // 3. Composite the razor-sharp masked headline onto the visible canvas
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(maskCanvas, 0, 0, w, h);

    // 4. Draw swirling displaced particles above — fading smoothly down to 0
    //    within the final ~5px so they melt seamlessly into the sharp glyph!
    for (let i = 0; i < displaced.length; i++) {
      const p = displaced[i];
      const disp = displacedDist[i];
      const appear = Math.min(1, disp / 5.0);
      if (appear <= 0.04) continue;

      const norm = Math.min(1, disp / 46);
      const alpha = appear * Math.max(0.32, 1 - norm * 0.45);
      const drawR = baseParticleR * (0.65 + appear * 0.35) + norm * 0.75;

      // Subtle glow halo for displaced gradient particles
      if (norm > 0.14 && p.gradient) {
        ctx.fillStyle = dark
          ? `rgba(${p.r},${p.g},${p.b},${(alpha * 0.34).toFixed(2)})`
          : `rgba(${p.r},${p.g},${p.b},${(alpha * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, drawR * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, drawR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (displaced.length === 0 && !pointer.active) {
      settledRef.current = true;
      drawSharpSnapshot();
      stopLoop();
      return;
    }

    settledRef.current = false;
    rafRef.current = window.requestAnimationFrame(renderFrame);
  }, [drawSharpSnapshot, ease, friction, radius, repulsionStrength, stopLoop]);

  const startLoop = useCallback(() => {
    if (isAnimatingRef.current || reducedMotionRef.current) return;
    isAnimatingRef.current = true;
    rafRef.current = window.requestAnimationFrame(renderFrame);
  }, [renderFrame]);

  const buildParticles = useCallback(() => {
    const wrapper = wrapperRef.current;
    const heading = headingRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !heading || !canvas) return;

    const rect = wrapper.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(80, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    dimsRef.current = { w, h, dpr };

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    // Offscreen high-DPI canvas for crisp resting snapshot & pixel sampling
    let offscreen = offscreenRef.current;
    if (!offscreen) {
      offscreen = document.createElement("canvas");
      offscreenRef.current = offscreen;
    }
    offscreen.width = Math.floor(w * dpr);
    offscreen.height = Math.floor(h * dpr);

    // Mask canvas matching visible canvas resolution for seamless destination-out cutouts
    let maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) {
      maskCanvas = document.createElement("canvas");
      maskCanvasRef.current = maskCanvas;
    }
    maskCanvas.width = Math.floor(w * dpr);
    maskCanvas.height = Math.floor(h * dpr);

    const octx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!octx) return;

    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, w, h);

    // Match the exact computed typography of the SEO/accessibility <h1>
    const cs = window.getComputedStyle(heading);
    const fontFamily = cs.fontFamily || '"Plus Jakarta Sans", system-ui, sans-serif';
    const fontWeight = cs.fontWeight || "800";
    let fontSize = parseFloat(cs.fontSize) || 44;
    const lineHeightRaw = parseFloat(cs.lineHeight);
    const lineHeightRatio =
      !Number.isNaN(lineHeightRaw) && fontSize > 0 ? lineHeightRaw / fontSize : 1.06;

    // Fit widest line safely inside the container width so nothing clips horizontally
    octx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    let maxLineWidth = 0;
    for (const line of lines) {
      const text = line.text.toUpperCase();
      maxLineWidth = Math.max(maxLineWidth, octx.measureText(text).width);
    }
    const maxAllowedWidth = w - 6;
    if (maxLineWidth > maxAllowedWidth && maxAllowedWidth > 0) {
      fontSize = fontSize * (maxAllowedWidth / maxLineWidth);
      octx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    }

    const lineHeight = fontSize * lineHeightRatio;
    const totalTextHeight = lineHeight * lines.length;
    const startY = Math.max(0, (h - totalTextHeight) * 0.5);

    octx.textAlign = "left";
    octx.textBaseline = "top";

    const dark = isDarkRef.current;
    // Light Mode: solid vibrant Electric Blue (#1D4ED8) & Royal Violet (#6D28D9) — no text gradients.
    // Dark Mode: crisp white + purple-to-cyan gradient.
    const baseColor = dark ? "#FFFFFF" : "#1D4ED8";

    lines.forEach((line, idx) => {
      const text = line.text.toUpperCase();
      const y = startY + idx * lineHeight;
      if (line.gradient) {
        if (dark) {
          const tw = Math.max(120, octx.measureText(text).width);
          const grad = octx.createLinearGradient(0, y, tw, y);
          grad.addColorStop(0, "#6366F1");
          grad.addColorStop(0.5, "#38BDF8");
          grad.addColorStop(1, "#22D3EE");
          octx.fillStyle = grad;
        } else {
          octx.fillStyle = "#6D28D9";
        }
      } else {
        octx.fillStyle = baseColor;
      }
      octx.fillText(text, 2, y);
    });

    // Sample pixels from CSS-scaled offscreen canvas so coordinates match CSS px directly
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = w;
    sampleCanvas.height = h;
    const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    sctx.drawImage(offscreen, 0, 0, w, h);

    const imgData = sctx.getImageData(0, 0, w, h).data;
    const area = w * h;
    const step = area > 160000 ? 3 : 2;
    stepRef.current = step;

    const gradStartY = startY + Math.max(0, lines.length - 1) * lineHeight - 2;
    const particles: Particle[] = [];

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4;
        const a = imgData[idx + 3];
        if (a > 110) {
          const isGradLine = Boolean(lines[lines.length - 1]?.gradient) && y >= gradStartY;
          particles.push({
            x,
            y,
            ox: x,
            oy: y,
            vx: 0,
            vy: 0,
            r: imgData[idx],
            g: imgData[idx + 1],
            b: imgData[idx + 2],
            seed: Math.random(),
            gradient: isGradLine,
          });
        }
      }
    }

    particlesRef.current = particles;
    settledRef.current = true;
    drawSharpSnapshot();
    setCanvasReady(true);
  }, [drawSharpSnapshot, lines]);

  // Build particles on mount, font load, theme switch, and container resize
  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;

    const runBuild = () => {
      if (cancelled) return;
      stopLoop();
      buildParticles();
    };

    runBuild();

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) runBuild();
      });
    }

    const wrapper = wrapperRef.current;
    let resizeTimer: number | null = null;
    const ro = new ResizeObserver(() => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(runBuild, 120);
    });
    if (wrapper) ro.observe(wrapper);

    return () => {
      cancelled = true;
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      ro.disconnect();
      stopLoop();
    };
  }, [buildParticles, isDark, mounted, stopLoop]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const prev = pointerRef.current;
      if (prev.active) {
        prev.vx = Math.max(-34, Math.min(34, nx - prev.x));
        prev.vy = Math.max(-34, Math.min(34, ny - prev.y));
      } else {
        prev.vx = 0;
        prev.vy = 0;
      }
      prev.x = nx;
      prev.y = ny;
      prev.active = true;
      startLoop();
    },
    [startLoop]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
    pointerRef.current.x = -9999;
    pointerRef.current.y = -9999;
    pointerRef.current.vx = 0;
    pointerRef.current.vy = 0;
    if (!settledRef.current) {
      startLoop();
    }
  }, [startLoop]);

  const fullText = ariaLabel ?? lines.map((l) => l.text).join(" ");

  return (
    <div ref={wrapperRef} className="relative w-full select-none">
      {/* Real semantic <h1> kept for SEO, screen readers & exact responsive layout sizing */}
      <h1
        ref={headingRef}
        aria-label={fullText}
        className={`${className} ${
          canvasReady ? "text-transparent" : "text-[#1D4ED8] dark:text-white"
        }`}
      >
        {lines.map((line, i) => (
          <span
            key={i}
            className={`block whitespace-nowrap ${
              !canvasReady && line.gradient
                ? "text-[#6D28D9] dark:text-neon-gradient"
                : ""
            }`}
          >
            {line.text}
          </span>
        ))}
      </h1>

      {/* Interactive particle overlay sized strictly to the headline box (never blocks nearby buttons) */}
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-hidden="true"
        className={`pointer-events-auto absolute inset-0 h-full w-full cursor-crosshair transition-opacity duration-200 ${
          canvasReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
