import { StageResult } from "../types";

const disposableList: string[] = require("disposable-email-domains");
const disposableSet = new Set<string>(disposableList.map((d) => d.toLowerCase()));

export function checkDisposable(email: string): StageResult {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) {
    return { name: "disposable", passed: false, reason: "DISPOSABLE_DOMAIN" };
  }

  if (disposableSet.has(domain)) {
    return { name: "disposable", passed: false, reason: "DISPOSABLE_DOMAIN" };
  }
  return { name: "disposable", passed: true, reason: "NOT_DISPOSABLE" };
}
