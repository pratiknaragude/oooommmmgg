import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Header, Hero } from "./Hero";
import { Workflow, Demo } from "./Workflow";
import { EarlyAccess, Brand, Arrow } from "./Shared";
import "./style.css";
import "./enhancements.css";
const questions = [
  [
    "Can I use SurveyLens today?",
    "SurveyLens is still in development. The walkthrough illustrates the planned workflow, and the example uses fictional data. Pilot registration hasn’t opened yet.",
  ],
  [
    "Will I need internet on board?",
    "The planned workflow supports offline field capture. You’ll need a connection later for transcription and AI drafting.",
  ],
  [
    "Can I keep using my camera?",
    "Yes, that’s the plan. You’ll be able to import compatible files from your camera or phone. A hands-free wearable is a future concept and isn’t available.",
  ],
  [
    "Who decides how serious a finding is?",
    "You do. AI suggests wording. The surveyor checks the evidence, sets the severity and signs off on the report.",
  ],
  [
    "Who owns my survey data?",
    "We’ll agree on ownership, access, retention and deletion terms with pilot participants before handling any survey data. This preview accepts no evidence uploads.",
  ],
];
function Problem() {
  return (
    <section className="problem wrap block" id="problem">
      <h2>
        Your inspection shouldn’t happen twice<span>.</span>
      </h2>
      <p className="problem-highlight">
        After a survey, matching photos to notes and typing the report takes
        time. SurveyLens is being designed to do more of that preparation for
        you, without taking away your professional judgment.
      </p>
    </section>
  );
}
function Audience() {
  return (
    <>
      <section className="audience" id="who-its-for">
        <img
          src="/crew.webp"
          loading="lazy"
          alt="Two marine surveyors comparing observations on deck beside an open cargo hatch"
        />
        <div className="wrap block">
          <h2>
            Designed for marine surveyors<span>.</span>
          </h2>
          <ul>
            <li>Cargo damage, shortage and contamination surveys</li>
            <li>Discharge supervision and vessel inspections</li>
            <li>LNG and LPG vessel inspections</li>
            <li>Offshore vessels and oil rigs</li>
          </ul>
        </div>
      </section>
      <section className="wrap hardware block">
        <h2>
          Start with the gear you own<span>.</span>
        </h2>
        <div>
          <article>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M3 13h8l3-5h12l3 5h8v21H3Z" />
              <circle cx="20" cy="23" r="7" />
              <path d="M30 17h4" />
            </svg>
            <div>
              <h3>Camera or phone</h3>
              <p>
                We’re designing file import around the devices you already carry
                on board.
              </p>
            </div>
          </article>
          <article>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="m3 18 6-9h6m22 9-6-9h-6M3 18q7-2 15 0l-2 10Q6 32 4 25Zm34 0q-7-2-15 0l2 10q10 4 12-3ZM18 20h4" />
            </svg>
            <div>
              <h3>Hands-free capture</h3>
              <p>
                A wearable for recording observations is on the roadmap. It
                isn’t available yet.
              </p>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
function Outcome() {
  return (
    <section className="outcome block" id="benefits">
      <div className="wrap">
        <h2>
          Less time formatting.
          <br />
          More time surveying<span>.</span>
        </h2>
        <div>
          <p>
            We’re building SurveyLens around the way you already work. The goal
            is less typing, less sorting and more control over your report.
          </p>
          <ul className="benefits">
            <li>
              <strong>Your report format.</strong>
              <span>Start with your existing Word template, not a new one.</span>
            </li>
            <li>
              <strong>Photos and notes together.</strong>
              <span>Link each finding to the evidence it came from.</span>
            </li>
            <li>
              <strong>You stay in control.</strong>
              <span>Edit, assess severity and approve before exporting.</span>
            </li>
          </ul>
          <p className="pilot-goal">
            Pilot target: a reviewable first draft in 30–45 minutes. Not yet measured.
          </p>
        </div>
      </div>
    </section>
  );
}
function Footer() {
  return (
    <>
      <section className="wrap block faq" id="faq">
        <h2>
          Questions<span>.</span>
        </h2>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <i aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <div className="wrap">
          <Brand />
          <p>SurveyLens is in development.</p>
          <a href="#top">
            Back to top <Arrow direction="up" />
          </a>
        </div>
        <details id="privacy" className="wrap">
          <summary>Preview privacy notice</summary>
          <p>
            Sending the early-access form shares your answers and pilot contact
            preference with our n8n workflow for email processing. Use
            sample details while testing. The interactive survey demo and
            analytics events stay in your browser.
          </p>
        </details>
      </footer>
    </>
  );
}
function App() {
  const [run, setRun] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("entered");
            observer.unobserve(e.target);
          }
      },
      { threshold: 0.08 },
    );
    document
      .querySelectorAll(
        "main h2, .stages, .demo-content,.audience li,.hardware article",
      )
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <div id="top">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero start={() => setRun((n) => n + 1)} />
        <Outcome />
        <Problem />
        <Workflow run={run} />
        <Demo />
        <Audience />
        <EarlyAccess />
      </main>
      <Footer />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
