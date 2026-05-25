import { StageResult } from "../types";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const MAX_LOCAL_PART = 64;
const MAX_TOTAL = 254;

export function checkSyntax(email: string): StageResult {
  if (!email || typeof email !== "string") {
    return { name: "syntax", passed: false, reason: "SYNTAX_INVALID" };
  }

  if (email.length > MAX_TOTAL) {
    return { name: "syntax", passed: false, reason: "SYNTAX_INVALID" };
  }

  const atIndex = email.indexOf("@");
  if (atIndex === -1 || atIndex > MAX_LOCAL_PART) {
    return { name: "syntax", passed: false, reason: "SYNTAX_INVALID" };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { name: "syntax", passed: false, reason: "SYNTAX_INVALID" };
  }

  return { name: "syntax", passed: true, reason: "SYNTAX_OK" };
}
