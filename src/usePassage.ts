import { useEffect, useRef, useState } from "react";

/** Attach no video URL until the poster is painted, the page is loaded and the hero is visible. */
export function usePassage(active: boolean) {
  const section = useRef<HTMLElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false),
    [paused, setPaused] = useState(false);
  useEffect(() => {
    const el = video.current,
      hero = section.current;
    if (!el || !hero) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const network = (
      navigator as Navigator & {
        connection?: EventTarget & {
          saveData?: boolean;
          effectiveType?: string;
        };
      }
    ).connection;
    let visible = false,
      allowedByLoad = false,
      gone = false,
      idle = 0,
      frame = 0,
      timer = 0;
    const blocked = () =>
      motion.matches ||
      network?.saveData ||
      /^(slow-2g|2g)$/.test(network?.effectiveType || "");
    function sync() {
      if (!el || gone) return;
      if (blocked()) {
        el.pause();
        if (el.hasAttribute("src")) {
          el.removeAttribute("src");
          el.load();
        }
        setReady(false);
        return;
      }
      if (!visible || !active || document.hidden || paused || !allowedByLoad) {
        el.pause();
        return;
      }
      if (!el.hasAttribute("src"))
        el.src = innerWidth <= 700 ? "/passage-mobile.mp4" : "/passage.mp4";
      el.play().catch(() => {
        /* Autoplay may be disabled. The still remains visible. */
      });
    }
    function loaded() {
      // Give the hero's focus and type entrances their first paint before attaching media.
      const poster = hero?.querySelector<HTMLImageElement>(".ship img");
      Promise.all([
        poster?.decode().catch(() => {}),
        document.fonts.ready,
      ]).then(() => {
        if (gone) return;
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            timer = window.setTimeout(() => {
              const go = () => {
                allowedByLoad = true;
                sync();
              };
              if ("requestIdleCallback" in window)
                idle = window.requestIdleCallback(go, { timeout: 1300 });
              else go();
            }, 600);
          });
        });
      });
    }
    const onPlaying = () => setReady(true);
    const onError = () => setReady(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.04 },
    );
    observer.observe(hero);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("error", onError);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    network?.addEventListener("change", sync);
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    return () => {
      gone = true;
      el.pause();
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
      window.removeEventListener("load", loaded);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      network?.removeEventListener("change", sync);
    };
  }, [active, paused]);
  return { video, section, ready, paused, toggle: () => setPaused((v) => !v) };
}
