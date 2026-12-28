import { useEffect, useState } from "react";
import { JellyLink } from "./JellyLink";
import { usePassage } from "./usePassage";
import { Arrow, Brand } from "./Shared";

const pictures = [
  ["ship", "An orange bulk carrier cutting through charcoal waves"],
  ["survey", "A marine surveyor recording a vessel inspection"],
  ["steel", "Coating loss on a steel frame in the hold"],
];
export function Header() {
  const [menu, setMenu] = useState(false);
  const [solid, setSolid] = useState(window.scrollY > 36);
  useEffect(() => {
    function scroll() {
      setSolid(scrollY > 36);
    }
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <header
      className={[menu && "expanded", solid && "solid"]
        .filter(Boolean)
        .join(" ")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setMenu(false);
          document.querySelector<HTMLButtonElement>(".toggle")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
      }}
    >
      <nav
        className="wrap"
        aria-label="Main"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setMenu(false);
        }}
      >
        <Brand />
        <button
          type="button"
          className="toggle"
          aria-label="Toggle navigation"
          aria-expanded={menu}
          aria-controls="nav-links"
          onClick={() => setMenu(!menu)}
        >
          <i />
          <i />
        </button>
        <div id="nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#who-its-for">Who it’s for</a>
          <a href="#early-access">Early access</a>
          <a href="#faq">FAQ</a>
        </div>
        <JellyLink nav />
      </nav>
    </header>
  );
}
export function Hero({ start }: { start: () => void }) {
  const [current, setCurrent] = useState(0);
  const [seen, setSeen] = useState([0]);
  const passage = usePassage(current === 0);
  function change(delta: number) {
    const next = (current + delta + pictures.length) % pictures.length;
    if (!seen.includes(next)) setSeen([...seen, next]);
    setCurrent(next);
  }
  return (
    <section ref={passage.section} className="hero" aria-label="SurveyLens">
      <div className="scenes" aria-live="polite">
        {seen.map((i) => (
          <div
            key={i}
            className={
              "scene " + pictures[i][0] + (i === current ? " current" : "")
            }
            aria-hidden={i !== current}
          >
            <img
              src={"/" + pictures[i][0] + ".webp"}
              alt={pictures[i][1]}
              fetchPriority={i === 0 ? "high" : "auto"}
            />
            {i === 0 && (
              <video
                ref={passage.video}
                className={passage.ready ? "passage playing-frame" : "passage"}
                aria-hidden="true"
                muted
                loop
                playsInline
                preload="none"
                poster="/ship.webp"
                disablePictureInPicture
              />
            )}
          </div>
        ))}
      </div>
      <div className="hero-inner wrap">
        <div className="intro">
          <div className="hero-kicker">Marine survey reporting <span aria-hidden="true">·</span> In development</div>
          <h1>
            <span>The survey is done.</span> <span>Your report</span>{" "}
            <span>
              should be <em>too.</em>
            </span>
          </h1>
          <p>
            Turn inspection photos and voice notes into an editable Word report
            in your company’s format. Capture offline, then review every
            finding yourself before sending the report.
          </p>
          <div className="hero-actions">
            <JellyLink />
            <a className="play" href="#how-it-works" onClick={start}>
              <span>
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M7 4.8Q7 3 8.6 4L21 11Q22.5 12 21 13L8.6 20Q7 21 7 19.2Z" />
                </svg>
              </span>
              See the workflow
            </a>
          </div>
        </div>
        <div className="hero-foot">
          <a href="#benefits" className="explore">
            <Arrow direction="down" />
            Scroll to explore
          </a>
          <div className="gallery" role="group" aria-label="Maritime scenes">
            {current === 0 && passage.available && (
              <button
                className="motion-switch"
                aria-label={
                  passage.paused
                    ? "Play ship animation"
                    : "Pause ship animation"
                }
                onClick={passage.toggle}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="currentColor"
                >
                  {passage.paused ? (
                    <path d="m7 4 13 8-13 8z" />
                  ) : (
                    <path d="M5 4h5v16H5zm9 0h5v16h-5z" />
                  )}
                </svg>
              </button>
            )}
            <div className="index" aria-hidden="true">
              0{current + 1}
              <div>
                <i
                  style={{ transform: "translateX(" + current * 100 + "%)" }}
                />
              </div>
              <span>03</span>
            </div>
            <button aria-label="Previous scene" onClick={() => change(-1)}>
              <Arrow direction="left" />
            </button>
            <button aria-label="Next scene" onClick={() => change(1)}>
              <Arrow direction="right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
