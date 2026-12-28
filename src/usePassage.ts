import { useEffect, useRef, useState } from "react";

/** Keep the poster visible until the clip plays. Respect data and motion preferences. */
export function usePassage(active: boolean) {
  const section = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null);
  const manuallyPaused = useRef(false);
  const toggleAction = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const el = video.current, hero = section.current;
    if (!el || !hero) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = matchMedia("(max-width: 700px)");
    const network = (navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
    }).connection;
    let visible = false, loaded = false, gone = false, frame = 0;
    const blocked = () => motion.matches || network?.saveData ||
      /^(slow-2g|2g)$/.test(network?.effectiveType || "");
    el.defaultMuted = true;
    el.muted = true;
    el.playsInline = true;

    function sync(userGesture = false) {
      if (gone || !el) return;
      const allowed = !blocked();
      setAvailable(allowed);
      if (!allowed) {
        el.pause();
        if (el.hasAttribute("src")) {
          el.removeAttribute("src");
          el.load();
        }
        setReady(false);
        return;
      }
      if (!active || !visible || document.hidden || manuallyPaused.current || (!loaded && !userGesture)) {
        el.pause();
        return;
      }
      const src = mobile.matches ? "/passage-mobile.mp4" : "/passage.mp4";
      if (el.getAttribute("src") !== src || el.error) {
        setReady(false);
        el.src = src;
        if (el.error) el.load();
      }
      // A mobile browser may reject autoplay in low-power mode. The explicit
      // Play action retries synchronously with a genuine user gesture.
      const attempt = el.play();
      attempt?.catch((error: DOMException) => {
        if (gone || error.name === "AbortError") return;
        setReady(false);
        manuallyPaused.current = true;
        setPaused(true);
      });
    }
    function afterLoad() {
      // Attach after a paint, not after fonts or a long idle timeout.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          loaded = true;
          sync();
        });
      });
    }
    function refresh() { sync(); }
    function onPlaying() { setReady(true); }
    function onError() {
      setReady(false);
      manuallyPaused.current = true;
      setPaused(true);
    }
    toggleAction.current = () => {
      if (!el || blocked()) return;
      manuallyPaused.current = !manuallyPaused.current;
      setPaused(manuallyPaused.current);
      sync(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.04 });
    observer.observe(hero);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("error", onError);
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener("change", refresh);
    mobile.addEventListener("change", refresh);
    network?.addEventListener("change", refresh);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return () => {
      gone = true;
      el.pause();
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("load", afterLoad);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
      mobile.removeEventListener("change", refresh);
      network?.removeEventListener("change", refresh);
    };
  }, [active]);
  return { video, section, ready, available, paused, toggle: () => toggleAction.current() };
}
