import { useState, type FormEvent } from "react";

const earlyAccessWebhook =
  "https://melodic-agouti.pikapod.net/webhook-test/0403d729-8332-4bba-a8bb-205924e46f22";
type EventName =
  | "hero_cta_click"
  | "workflow_view"
  | "demo_interact"
  | "form_start"
  | "form_error";
export function track(name: EventName) {
  window.dispatchEvent(
    new CustomEvent("surveylens:analytics", { detail: { event: name } }),
  );
}

export function Arrow({ direction = "up-right" }: { direction?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={"arrow " + direction}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M3 12h17M12 4l8 8-8 8" />
    </svg>
  );
}
export function Brand() {
  return (
    <a href="#top" className="brand" aria-label="SurveyLens AI home">
      <img src="/favicon.svg" width="44" height="40" alt="" />
      <span>
        SurveyLens <b>AI</b>
      </span>
    </a>
  );
}
export function EarlyAccess() {
  const [message, setMessage] = useState(""),
    [started, setStarted] = useState(false);
  const [sending, setSending] = useState(false);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    if (fields.get("website")) {
      setMessage("This submission was blocked.");
      return;
    }
    const body = new URLSearchParams();
    for (const [key, value] of fields) {
      if (key !== "website") body.set(key, String(value).trim());
    }
    body.set("consent", String(fields.has("consent")));

    setSending(true);
    setMessage("Sending your test response…");
    try {
      const response = await fetch(earlyAccessWebhook, {
        method: "POST",
        body,
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error("Webhook rejected the request");
      form.reset();
      setMessage("Your test response was received.");
    } catch {
      track("form_error");
      setMessage("We couldn’t confirm receipt. Your answers are still here. Check that the test workflow is listening before trying again.");
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="early section" id="early-access">
      <div className="early-copy">
        <h2>
          Help build the reporting tool you actually need<span>.</span>
        </h2>
        <p>
          We’re developing SurveyLens with marine surveyors in mind. What would
          make the biggest difference to your next report?
        </p>
      </div>
      <form
        onChange={() => setMessage("")}
        onFocus={() => {
          if (!started) {
            track("form_start");
            setStarted(true);
          }
        }}
        onInvalid={() => track("form_error")}
        onSubmit={submitRequest}
      >
        <h3>Early access</h3>
        <p className="form-intro">
          Test the early-access form with sample details. Your answers go to
          the SurveyLens team’s n8n workflow for email processing.
        </p>
        <fieldset className="form-fields" disabled={sending} aria-label="Early-access response">
          <div className="form-grid">
            <label>
              Full name *
              <input
                name="name"
                pattern=".*\S.*"
                autoComplete="name"
                required
                maxLength={100}
                placeholder="Alex Morgan"
              />
            </label>
            <label>
              Professional email *
              <input
                name="email"
                autoComplete="email"
                type="email"
                required
                maxLength={254}
                placeholder="alex@yourcompany.com"
              />
            </label>
            <label>
              Your role *
              <select name="role" required defaultValue="">
                <option value="" disabled>
                  Select your role
                </option>
                {[
                  "Independent surveyor",
                  "Firm owner / manager",
                  "Employed surveyor",
                  "Maritime officer",
                  "Other",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Survey type *
              <select name="surveyType" required defaultValue="">
                <option value="" disabled>
                  Select survey type
                </option>
                {[
                  "Cargo hold condition / pre-loading",
                  "Hatch / bilge",
                  "Cargo damage",
                  "Other commercial marine survey",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Report preparation time *
              <select name="reportTime" required defaultValue="">
                <option value="" disabled>
                  Time per report
                </option>
                {[
                  "Less than 2 hours",
                  "2–4 hours",
                  "4–8 hours",
                  "More than 8 hours",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Reports per month *
              <input
                name="reports"
                type="number"
                min="0"
                max="10000"
                required
                placeholder="e.g. 12"
              />
            </label>
            <label className="full">
              Your biggest reporting pain point *
              <textarea
                name="pain"
                required
                maxLength={500}
                rows={2}
                placeholder="What takes time away from your next survey?"
              />
            </label>
          </div>
          <details className="optional">
            <summary>
              A little more about you <span>Optional +</span>
            </summary>
            <div className="form-grid">
              <label>
                Company
                <input name="company" maxLength={150} />
              </label>
              <label>
                Country
                <input name="country" maxLength={100} />
              </label>
              <label>
                Preferred device
                <select name="device">
                  <option>No preference</option>
                  <option>Existing camera</option>
                  <option>Phone</option>
                  <option>Future wearable</option>
                </select>
              </label>
              <label>
                Payment preference
                <select name="payment">
                  <option>No preference</option>
                  <option>Per report</option>
                  <option>Monthly subscription</option>
                  <option>Company license</option>
                </select>
              </label>
              <label>
                Interested in a pilot?
                <select name="pilot">
                  <option>Maybe</option>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </label>
            </div>
          </details>
          <label className="consent">
            <input type="checkbox" name="consent" /> I’d like to be contacted
            about a future pilot (optional).
          </label>
          <input
            className="honeypot"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
        </fieldset>
        <button className="btn dark form-submit" type="submit" disabled={sending}>
          {sending ? "Sending…" : "Send test response"} <Arrow />
        </button>
        <p className="privacy-note">
          Please leave out vessel names, client details and confidential information.
        </p>
        <p className="form-message" role="status">
          {message}
        </p>
      </form>
    </section>
  );
}
