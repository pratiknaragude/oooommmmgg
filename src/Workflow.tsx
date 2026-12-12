import { useEffect, useRef, useState } from "react";
import { Arrow, track } from "./Shared";
const steps = [
  [
    "Capture offline",
    "Take photos and record voice notes on your camera or phone, even deep inside a hold without a signal.",
  ],
  [
    "Import the survey",
    "Back on shore, bring in your evidence from compatible local files, a memory card or USB.",
  ],
  [
    "Draft with AI",
    "Once online, SurveyLens would transcribe your notes, pair them with the photos and draft findings in your company’s format.",
  ],
  [
    "Review and export",
    "Edit the wording and choose the severity yourself. You approve every finding before export to Word or PDF. Both formats are planned.",
  ],
];
const note =
  "Hold two, starboard side. Localized coating deterioration on the frame. No visible deformation.";
const draft =
  "Localized coating deterioration was observed on the starboard frame in Cargo Hold 2. No deformation was visible.";
function Wave() {
  return (
    <div aria-hidden="true" className="wave">
      {[
        6, 13, 18, 11, 23, 32, 12, 8, 15, 6, 19, 26, 32, 24, 9, 13, 20, 10, 7,
        23, 31, 14, 19, 11, 5, 8, 17, 26, 13, 6, 9, 11, 22, 10, 6,
      ].map((h, i) => (
        <i style={{ height: h, animationDelay: i * 28 + "ms" }} key={i} />
      ))}
    </div>
  );
}
function Example({ step }: { step: number }) {
  if (step <= 1)
    return (
      <div className="field media-step">
        <img
          loading="lazy"
          src={step === 0 ? "/capture.webp" : "/import.webp"}
          alt={
            step === 0
              ? "A surveyor framing a steel hold on a handheld camera"
              : "A memory card being inserted into a laptop after the survey"
          }
        />
      </div>
    );
  const review = step === 3;
  return (
    <div className={"sheet " + (review ? "review-stage" : "draft-stage")}>
      <article className="document">
        <div className="doc-folio">
          <span>SurveyLens</span>
          <span>Fictional sample</span>
        </div>
        <h3>Cargo hold condition report</h3>
        <div className="doc-meta">
          <div>
            <b>Inspection</b>Pre-loading
          </div>
          <div>
            <b>Location</b>Hold 2 · Starboard
          </div>
        </div>
        {review ? (
          <>
            <h4>04. Finding for review</h4>
            <p>{draft}</p>
            <div className="review-fields">
              <div>
                <span>Photo references</span>
                <b>IMG_0247–0248</b>
              </div>
              <div>
                <span>Severity</span>
                <b>Surveyor to assign</b>
              </div>
              <div>
                <span>Sign-off</span>
                <b>Pending</b>
              </div>
            </div>
            <strong>Ready for your review</strong>
          </>
        ) : (
          <>
            <figure>
              <img
                loading="lazy"
                src="/hold-overview.webp"
                alt="Overview of the starboard side frames and hopper slopes"
              />
              <figcaption>Photo 0247 · Starboard side, looking aft</figcaption>
            </figure>
            <h4>04. Coating condition</h4>
            <p>{draft}</p>
          </>
        )}
      </article>
    </div>
  );
}
export function Workflow({ run }: { run: number }) {
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (run) {
      setStep(0);
      setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
  }, [run]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step < 3) setStep(step + 1);
      else setPlaying(false);
    }, 5800);
    return () => clearTimeout(timer);
  }, [playing, step, run]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          track("workflow_view");
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={section} id="how-it-works" className="workflow block">
      <div className="wrap">
        <div className="section-title">
          <h2>
            How it works<span>.</span>
          </h2>
          <button
            className="playback"
            onClick={() => {
              if (!playing && step === 3) setStep(0);
              setPlaying(!playing);
            }}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing
              ? "Pause walkthrough"
              : step === 3
                ? "Replay walkthrough"
                : "Play walkthrough"}
          </button>
        </div>
        <div className="stages">
          <div className="step-list">
            {steps.map(([title, copy], i) => (
              <div
                className={"step " + (i === step ? "active" : "")}
                key={title}
              >
                <h3>
                  <button
                    aria-expanded={i === step}
                    aria-controls={"copy" + i}
                    onClick={() => {
                      setPlaying(false);
                      setStep(i);
                    }}
                  >
                    <span>0{i + 1}</span>
                    {title}
                    <Arrow direction={i === step ? "right" : "down"} />
                  </button>
                </h3>
                <div
                  id={"copy" + i}
                  className="step-copy"
                  aria-hidden={i !== step}
                >
                  <div>
                    <p>{copy}</p>
                  </div>
                </div>
                {i === step && playing && <i className="elapsed" key={run} />}
              </div>
            ))}
          </div>
          <div className="visual" key={step}>
            <Example step={step} />
          </div>
        </div>
      </div>
    </section>
  );
}
export function Demo() {
  const [severity, setSeverity] = useState("Moderate"),
    [approved, setApproved] = useState(false),
    [text, setText] = useState(draft);
  function change() {
    setApproved(false);
    track("demo_interact");
  }
  return (
    <section className="demo wrap block" id="demo">
      <div className="demo-header">
        <h2>
          Try a finding<span>.</span>
        </h2>
        <p>
          This fictional inspection stays in your browser. Edit the draft, set
          the severity and approve it to see the report.
        </p>
      </div>
      <div className="demo-content">
        <div className="evidence">
          <img
            loading="lazy"
            src="/frame-detail.webp"
            alt="IMG_0248 showing localized coating loss on a steel frame"
          />
          <div className="recording">
            <Wave />
            <strong>IMG_0248 · Voice note</strong>
          </div>
          <blockquote>“{note}”</blockquote>
        </div>
        <div className="demo-paper">
          <h3>{approved ? "Hold condition report" : "Draft finding"}</h3>
          {approved ? (
            <div className="approved">
              <h4>Cargo Hold 2 · Starboard frame</h4>
              <p>{text}</p>
              <p>Photo reference · IMG_0248</p>
            </div>
          ) : (
            <label>
              Proposed wording
              <textarea
                name="finding"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setApproved(false);
                }}
                onBlur={() => track("demo_interact")}
                maxLength={700}
                rows={4}
              />
            </label>
          )}
          <div className="review">
            <label htmlFor="severity">Severity</label>
            <select
              value={severity}
              id="severity"
              onChange={(e) => {
                setSeverity(e.target.value);
                change();
              }}
            >
              <option>Minor</option>
              <option>Moderate</option>
              <option>Significant</option>
            </select>
          </div>
          <div className="decision">
            <button
              className="btn dark"
              disabled={!text.trim()}
              onClick={() => {
                setApproved(!approved);
                track("demo_interact");
              }}
            >
              {approved ? "Reopen finding" : "Approve finding"}{" "}
              <Arrow direction="right" />
            </button>
            <span role="status" className="approval">
              {approved ? "Finding approved by you" : "Awaiting your review"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
