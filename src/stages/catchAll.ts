import { StageResult } from "../types";
import { createHash } from "crypto";

// Simulated stage — see README "What's simulated and why".
// Deterministic by domain hash so the same domain always returns the same answer.

const KNOWN_CATCH_ALL_LIKE = new Set<string>([
  "yahoo.com",
  "yahoo.co.in",
  "ymail.com",
  "rocketmail.com",
]);

function isCatchAllDomain(domain: string): boolean {
  if (KNOWN_CATCH_ALL_LIKE.has(domain)) return true;
  const h = createHash("md5").update(domain).digest("hex");
  const bucket = parseInt(h.slice(0, 2), 16);
  return bucket < 38;
}

export function checkCatchAll(email: string): StageResult {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) {
    return {
      name: "catchAll",
      passed: false,
      reason: "CATCH_ALL_DETECTED",
      simulated: true,
    };
  }

  if (isCatchAllDomain(domain)) {
    return { name: "catchAll", passed: false, reason: "CATCH_ALL_DETECTED", simulated: true };
  }
  return { name: "catchAll", passed: true, reason: "NOT_CATCH_ALL", simulated: true };
}
