import { checkSyntax } from "../src/stages/syntax";
import { checkDisposable } from "../src/stages/disposable";
import { checkCatchAll } from "../src/stages/catchAll";
import { checkSmtp } from "../src/stages/smtp";

describe("syntax stage", () => {
  it("accepts a well-formed email", () => {
    const r = checkSyntax("amrit@gmail.com");
    expect(r.passed).toBe(true);
    expect(r.reason).toBe("SYNTAX_OK");
  });

  it("rejects email without @", () => {
    const r = checkSyntax("amritgmail.com");
    expect(r.passed).toBe(false);
    expect(r.reason).toBe("SYNTAX_INVALID");
  });

  it("rejects email with whitespace", () => {
    const r = checkSyntax("amrit @gmail.com");
    expect(r.passed).toBe(false);
  });

  it("rejects empty string", () => {
    const r = checkSyntax("");
    expect(r.passed).toBe(false);
  });

  it("rejects oversized local part", () => {
    const huge = "a".repeat(70) + "@gmail.com";
    const r = checkSyntax(huge);
    expect(r.passed).toBe(false);
  });
});

describe("disposable stage", () => {
  it("flags a known disposable domain", () => {
    const r = checkDisposable("test@mailinator.com");
    expect(r.passed).toBe(false);
    expect(r.reason).toBe("DISPOSABLE_DOMAIN");
  });

  it("accepts a non-disposable domain", () => {
    const r = checkDisposable("amrit@gmail.com");
    expect(r.passed).toBe(true);
    expect(r.reason).toBe("NOT_DISPOSABLE");
  });
});

describe("catchAll stage (simulated)", () => {
  it("flags a known catch-all-like provider", () => {
    const r = checkCatchAll("user@yahoo.com");
    expect(r.passed).toBe(false);
    expect(r.simulated).toBe(true);
  });

  it("is deterministic across calls", () => {
    const a = checkCatchAll("user@example.com");
    const b = checkCatchAll("user@example.com");
    expect(a.passed).toBe(b.passed);
    expect(a.reason).toBe(b.reason);
  });
});

describe("smtp stage (simulated)", () => {
  it("returns UNKNOWN when domain is catch-all", () => {
    const r = checkSmtp("user@example.com", { isCatchAll: true, domainPassed: true });
    expect(r.reason).toBe("SMTP_UNKNOWN");
    expect(r.simulated).toBe(true);
  });

  it("returns deterministic outcome for same email", () => {
    const hints = { isCatchAll: false, domainPassed: true };
    const a = checkSmtp("test@gmail.com", hints);
    const b = checkSmtp("test@gmail.com", hints);
    expect(a.reason).toBe(b.reason);
  });

  it("is marked as simulated in every outcome", () => {
    const r = checkSmtp("test@gmail.com", { isCatchAll: false, domainPassed: true });
    expect(r.simulated).toBe(true);
  });
});
