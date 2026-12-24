"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useOrbitShield } from "@/components/MascotContext";

interface RippleInstance {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface CommonEnergyProps {
  children: ReactNode;
  className?: string;
  /** Direction hint for the defensive 3D orbit tilt */
  shieldDir?: -1 | 1;
  /** Trigger the 3D mascot orbital defensive shield animation on click */
  triggerShield?: boolean;
  /** Visual variant tint for the internal energy wave */
  variant?: "primary" | "secondary";
}

export interface EnergyButtonProps
  extends CommonEnergyProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> {}

export interface EnergyLinkButtonProps extends CommonEnergyProps {
  href: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  /** Brief delay before navigation so the ripple & 3D shield snap remain visible */
  navigateDelayMs?: number;
}

function EnergyRippleLayer({
  ripples,
  variant = "primary",
}: {
  ripples: RippleInstance[];
  variant?: "primary" | "secondary";
}) {
  if (ripples.length === 0) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {ripples.map((r) => (
        <span key={r.id} className="absolute inset-0">
          {/* High-frequency internal vibrating energy background wash */}
          <span
            className={`animate-energy-vibrate absolute inset-0 ${
              variant === "primary"
                ? "bg-[radial-gradient(circle_at_center,rgba(0,242,254,0.58),rgba(99,102,241,0.52)_58%,rgba(0,242,254,0.28)_100%)] mix-blend-screen"
                : "bg-[radial-gradient(circle_at_center,rgba(0,242,254,0.28),rgba(99,102,241,0.24)_60%,transparent_100%)] dark:mix-blend-screen"
            }`}
          />

          {/* Primary radiant expanding shockwave */}
          <span
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
            }}
            className={`animate-energy-ripple absolute rounded-full ${
              variant === "primary"
                ? "bg-[radial-gradient(circle,rgba(255,255,255,0.85)_0%,rgba(0,242,254,0.72)_34%,rgba(99,102,241,0.45)_64%,transparent_100%)] mix-blend-screen"
                : "bg-[radial-gradient(circle,rgba(0,242,254,0.6)_0%,rgba(99,102,241,0.38)_48%,transparent_76%)]"
            }`}
          />

          {/* Crisp secondary electric wave ring */}
          <span
            style={{
              left: r.x,
              top: r.y,
              width: r.size * 0.72,
              height: r.size * 0.72,
            }}
            className="animate-energy-ring absolute rounded-full border-2 border-[#00F2FE]/90 shadow-[0_0_16px_rgba(0,242,254,0.8),0_0_24px_rgba(99,102,241,0.65)_inset]"
          />
        </span>
      ))}
    </span>
  );
}

function useEnergyRipples(triggerShield: boolean, shieldDir?: -1 | 1) {
  const { triggerOrbitShield } = useOrbitShield();
  const [ripples, setRipples] = useState<RippleInstance[]>([]);
  const timersRef = useRef<number[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const fire = useCallback(
    (el: HTMLElement, clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      const x = clientX ? clientX - rect.left : rect.width * 0.5;
      const y = clientY ? clientY - rect.top : rect.height * 0.5;
      const size = Math.max(rect.width, rect.height) * 0.95;

      const id = ++idRef.current;
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);

      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 480);
      timersRef.current.push(timer);

      if (triggerShield) {
        triggerOrbitShield(shieldDir);
      }
    },
    [shieldDir, triggerOrbitShield, triggerShield]
  );

  return { ripples, fire };
}

export function Button({
  children,
  className = "",
  shieldDir,
  triggerShield = true,
  variant = "primary",
  onClick,
  type = "button",
  ...rest
}: EnergyButtonProps) {
  const { ripples, fire } = useEnergyRipples(triggerShield, shieldDir);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    fire(e.currentTarget, e.clientX, e.clientY);
    onClick?.(e);
  };

  return (
    <button
      type={type}
      onClick={handleClick}
      className={`group relative overflow-hidden active:scale-[0.98] transition-transform duration-100 ${className}`}
      {...rest}
    >
      <EnergyRippleLayer ripples={ripples} variant={variant} />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

export function LinkButton({
  href,
  children,
  className = "",
  shieldDir,
  triggerShield = true,
  variant = "primary",
  onMouseEnter,
  onMouseLeave,
  navigateDelayMs = 0,
}: EnergyLinkButtonProps) {
  const router = useRouter();
  const { ripples, fire } = useEnergyRipples(triggerShield, shieldDir);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    fire(e.currentTarget, e.clientX, e.clientY);

    const isModified = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
    if (navigateDelayMs > 0 && !isModified) {
      e.preventDefault();
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
      navTimerRef.current = window.setTimeout(() => {
        router.push(href);
      }, navigateDelayMs);
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group relative overflow-hidden active:scale-[0.98] transition-transform duration-100 ${className}`}
    >
      <EnergyRippleLayer ripples={ripples} variant={variant} />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </Link>
  );
}
