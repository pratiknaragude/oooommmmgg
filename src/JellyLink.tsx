import { useEffect, useRef } from "react";
import { Arrow, track } from "./Shared";

/** Keep the anchor's hit area stationary while the spring moves its visible skin. */
export function JellyLink({ nav = false }: { nav?: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const a = ref.current!,
      skin = a.querySelector<HTMLElement>(".jelly-skin")!;
    const media = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    let id = 0,
      x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      tx = 0,
      ty = 0,
      pull = 0,
      stretch = 0,
      previous = 0;
    function tick(now: number) {
      const dt = Math.min(1.5, (now - previous) / 16.67 || 1);
      previous = now;
      vx = (vx + (tx - x) * 0.16 * dt) * Math.pow(0.72, dt);
      vy = (vy + (ty - y) * 0.16 * dt) * Math.pow(0.72, dt);
      x += vx * dt;
      y += vy * dt;
      stretch += (pull - stretch) * Math.min(1, 0.22 * dt);
      skin.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 + Math.abs(x) * 0.004 + stretch * 0.035},${1 + Math.abs(y) * 0.006 + stretch * 0.05}) rotate(${x * 0.055}deg)`;
      skin.style.borderRadius = `${55 + Math.max(0, -x) * 2}% ${55 + Math.max(0, x) * 2}% ${55 + Math.max(0, x) * 2}% ${55 + Math.max(0, -x) * 2}% / 95% 95% 95% 95%`;
      if (
        Math.abs(tx - x) +
          Math.abs(ty - y) +
          Math.abs(vx) +
          Math.abs(vy) +
          Math.abs(pull - stretch) >
        0.035
      )
        id = requestAnimationFrame(tick);
      else {
        id = 0;
        if (!pull) {
          skin.removeAttribute("style");
        }
      }
    }
    function schedule() {
      if (!id) {
        previous = performance.now();
        id = requestAnimationFrame(tick);
      }
    }
    function release() {
      if (!pull && !x && !y) return;
      tx = ty = pull = 0;
      schedule();
    }
    function move(e: PointerEvent) {
      if (e.pointerType === "touch" || !media.matches) return;
      const r = a.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return release();
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2;
      const d = Math.hypot(
        Math.max(0, Math.abs(dx) - r.width / 2),
        Math.max(0, Math.abs(dy) - r.height / 2),
      );
      if (d >= 58) return release();
      pull = 1 - d / 58;
      tx = Math.max(-15, Math.min(15, dx * 0.15)) * pull;
      ty = Math.max(-10, Math.min(10, dy * 0.28)) * pull;
      skin.style.setProperty(
        "--bubble-x",
        Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)) +
          "%",
      );
      skin.style.setProperty(
        "--bubble-y",
        Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)) +
          "%",
      );
      skin.style.setProperty("--bubble-opacity", String(0.48 * pull));
      schedule();
    }
    function bind() {
      window.removeEventListener("pointermove", move);
      if (media.matches)
        window.addEventListener("pointermove", move, { passive: true });
      else {
        cancelAnimationFrame(id);
        id = x = y = tx = ty = vx = vy = pull = stretch = 0;
        skin.removeAttribute("style");
      }
    }
    bind();
    media.addEventListener("change", bind);
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      media.removeEventListener("change", bind);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
      window.removeEventListener("scroll", release);
    };
  }, []);
  return (
    <a
      ref={ref}
      className={"jelly-link " + (nav ? "nav-jelly" : "hero-jelly")}
      href="#early-access"
      onClick={() => {
        if (!nav) track("hero_cta_click");
      }}
    >
      <span className={"jelly-skin btn " + (nav ? "nav-btn" : "primary")}>
        <span>Join early access</span>
        <Arrow />
      </span>
    </a>
  );
}
