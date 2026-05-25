import { config } from "./config";
import { StageResult, Status } from "./types";

export function score(stages: StageResult[]): { status: Status; confidence: number } {
  const byName = new Map(stages.map((s) => [s.name, s]));

  const syntax = byName.get("syntax");
  const domain = byName.get("domain");
  const disposable = byName.get("disposable");
  const catchAll = byName.get("catchAll");
  const smtp = byName.get("smtp");

  if (syntax && !syntax.passed) return { status: "invalid", confidence: 0 };
  if (domain && domain.reason === "DOMAIN_NO_MX") return { status: "invalid", confidence: 0 };
  if (domain && domain.reason === "DOMAIN_DNS_TIMEOUT") {
    return { status: "unknown", confidence: 30 };
  }

  let confidence = 100;
  if (disposable && !disposable.passed) confidence -= config.weights.disposable;
  if (catchAll && !catchAll.passed) confidence -= config.weights.catchAll;

  if (smtp) {
    if (smtp.reason === "SMTP_REJECTED") confidence -= config.weights.smtp;
    else if (smtp.reason === "SMTP_UNKNOWN") confidence -= config.weights.smtpUnknown;
  }

  confidence = Math.max(0, Math.min(100, confidence));

  let status: Status;
  if (confidence >= config.thresholds.validMinConfidence) status = "valid";
  else if (confidence >= config.thresholds.riskyMinConfidence) status = "risky";
  else status = "invalid";

  if (
    smtp &&
    smtp.reason === "SMTP_UNKNOWN" &&
    (disposable?.passed ?? true) &&
    (catchAll?.passed ?? true)
  ) {
    status = "unknown";
  }

  return { status, confidence };
}
