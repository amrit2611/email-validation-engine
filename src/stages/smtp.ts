import { StageResult } from "../types";
import { createHash } from "crypto";

// Simulated stage — see README "What's simulated and why".
// Deterministic per-email. If domain is catch-all, SMTP must return UNKNOWN
// because a real probe couldn't tell you either.

export interface SmtpHints {
  isCatchAll: boolean;
  domainPassed: boolean;
}

function bucketFromEmail(email: string): number {
  const h = createHash("md5").update(email).digest("hex");
  return parseInt(h.slice(0, 2), 16);
}

export function checkSmtp(email: string, hints: SmtpHints): StageResult {
  if (!hints.domainPassed) {
    return { name: "smtp", passed: false, reason: "SMTP_REJECTED", simulated: true };
  }

  if (hints.isCatchAll) {
    return {
      name: "smtp",
      passed: false,
      reason: "SMTP_UNKNOWN",
      simulated: true,
      details: { note: "catch-all defeats SMTP signal" },
    };
  }

  const bucket = bucketFromEmail(email);
  if (bucket < 179) {
    return { name: "smtp", passed: true, reason: "SMTP_ACCEPTED", simulated: true };
  }
  if (bucket < 205) {
    return { name: "smtp", passed: false, reason: "SMTP_REJECTED", simulated: true };
  }
  return { name: "smtp", passed: false, reason: "SMTP_UNKNOWN", simulated: true };
}
