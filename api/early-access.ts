import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isIP } from "node:net";

const allowedFields = new Set([
  "name", "email", "role", "surveyType", "reportTime", "reports", "pain",
  "company", "country", "device", "payment", "pilot", "consent",
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Allow", "POST");

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!req.headers["content-type"]?.startsWith("application/json")) {
    return res.status(415).json({ error: "Unsupported media type" });
  }

  const origin = req.headers.origin;
  const siteOrigin = process.env.SITE_ORIGIN;
  if (!origin || (siteOrigin ? origin !== siteOrigin : !origin.startsWith("https://"))) {
    return res.status(403).json({ error: "Forbidden" });
  }
  try {
    if (new URL(origin).origin !== origin || isIP(new URL(origin).hostname)) {
      return res.status(403).json({ error: "Forbidden" });
    }
  } catch {
    return res.status(403).json({ error: "Forbidden" });
  }

  const webhook = process.env.N8N_WEBHOOK_URL;
  if (!webhook) return res.status(503).json({ error: "Form is not configured" });

  const fields = req.body;
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
    return res.status(400).json({ error: "Invalid submission" });
  }
  if (typeof fields.website === "string" && fields.website.trim()) {
    return res.status(202).json({ ok: true });
  }

  const submitted = Object.fromEntries(
    Object.entries(fields).filter(([key]) => allowedFields.has(key)),
  );
  if (Object.entries(submitted).some(([, value]) => typeof value !== "string" || value.length > 2000)) {
    return res.status(400).json({ error: "Please check your form details" });
  }
  for (const key of ["name", "email", "role", "surveyType", "reportTime", "reports", "pain"]) {
    if (typeof submitted[key] !== "string" || !submitted[key].trim()) {
      return res.status(400).json({ error: "Please complete all required fields" });
    }
  }
  if (String(submitted.name).length > 100 ||
      String(submitted.email).length > 254 ||
      String(submitted.pain).length > 500 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(submitted.email))) {
    return res.status(400).json({ error: "Please check your form details" });
  }
  if (!/^\d{1,5}$/.test(String(submitted.reports))) {
    return res.status(400).json({ error: "Please check the reports per month value" });
  }

  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...submitted, source: "surveylens-early-access" }),
      signal: AbortSignal.timeout(12000),
      redirect: "error",
    });
    if (!upstream.ok) return res.status(502).json({ error: "Could not deliver your submission" });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: "Could not deliver your submission" });
  }
}
