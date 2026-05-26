import { checkSyntax } from "./stages/syntax";
import { checkDomain } from "./stages/domain";
import { checkDisposable } from "./stages/disposable";
import { checkCatchAll } from "./stages/catchAll";
import { checkSmtp } from "./stages/smtp";
import { score } from "./score";
import { resultCache } from "./cache";
import { config } from "./config";
import { StageResult, ValidationResult } from "./types";

export async function validateEmail(rawEmail: string): Promise<ValidationResult> {
  const started = Date.now();
  const email = (rawEmail || "").trim().toLowerCase();

  const cacheKey = `result:${email}`;
  const cached = resultCache.get(cacheKey) as ValidationResult | undefined;
  if (cached) {
    return { ...cached, cached: true, durationMs: Date.now() - started };
  }

  const stages: StageResult[] = [];

  const syntax = checkSyntax(email);
  stages.push(syntax);
  if (!syntax.passed) return finalize(email, stages, started);

  const domain = await checkDomain(email);
  stages.push(domain);
  if (!domain.passed) return finalize(email, stages, started);

  const disposable = checkDisposable(email);
  stages.push(disposable);

  const catchAll = checkCatchAll(email);
  stages.push(catchAll);

  const smtp = checkSmtp(email, {
    isCatchAll: !catchAll.passed,
    domainPassed: domain.passed,
  });
  stages.push(smtp);

  const result = finalize(email, stages, started);
  resultCache.set(cacheKey, result, config.cache.resultTtlMs);
  return result;
}

function finalize(
  email: string,
  stages: StageResult[],
  startedMs: number
): ValidationResult {
  const { status, confidence } = score(stages);
  const reasons = stages.map((s) => s.reason);
  return {
    email,
    status,
    confidence,
    reasons,
    stages,
    cached: false,
    durationMs: Date.now() - startedMs,
  };
}

function errorResult(email: string, started: number): ValidationResult {
  return {
    email,
    status: "unknown",
    confidence: 0,
    reasons: ["PIPELINE_ERROR"],
    stages: [],
    cached: false,
    durationMs: Date.now() - started,
  };
}

export async function validateEmails(emails: string[]): Promise<ValidationResult[]> {
  const started = Date.now();
  const settled = await Promise.allSettled(emails.map((e) => validateEmail(e)));
  return settled.map((r, i) =>
    r.status === "fulfilled" ? r.value : errorResult(emails[i] ?? "", started)
  );
}
