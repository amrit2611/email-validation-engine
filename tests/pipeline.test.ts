import { validateEmail, validateEmails } from "../src/pipeline";
import { resultCache, mxCache } from "../src/cache";

// Mock DNS to keep tests deterministic and offline.
jest.mock("dns", () => {
  const actual = jest.requireActual("dns");
  return {
    ...actual,
    promises: {
      resolveMx: jest.fn(async (domain: string) => {
        if (domain === "no-mx-domain.test") {
          const err: any = new Error("ENOTFOUND");
          err.code = "ENOTFOUND";
          throw err;
        }
        if (domain === "timeout.test") {
          return new Promise(() => {});
        }
        return [{ exchange: `mx.${domain}`, priority: 10 }];
      }),
    },
  };
});

beforeEach(() => {
  resultCache.clear();
  mxCache.clear();
});

describe("pipeline", () => {
  it("returns INVALID on bad syntax and short-circuits", async () => {
    const result = await validateEmail("not-an-email");
    expect(result.status).toBe("invalid");
    expect(result.stages).toHaveLength(1);
    expect(result.stages[0].name).toBe("syntax");
  });

  it("returns INVALID when domain has no MX", async () => {
    const result = await validateEmail("user@no-mx-domain.test");
    expect(result.status).toBe("invalid");
    expect(result.reasons).toContain("DOMAIN_NO_MX");
  });

  it("runs all 5 stages on a clean email", async () => {
    const result = await validateEmail("amrit@gmail.com");
    expect(result.stages.map((s) => s.name)).toEqual([
      "syntax",
      "domain",
      "disposable",
      "catchAll",
      "smtp",
    ]);
  });

  it("flags risky for a disposable domain", async () => {
    const result = await validateEmail("user@mailinator.com");
    expect(["risky", "invalid"]).toContain(result.status);
    expect(result.reasons).toContain("DISPOSABLE_DOMAIN");
  });

  it("returns cached result on second call", async () => {
    const a = await validateEmail("amrit@gmail.com");
    const b = await validateEmail("amrit@gmail.com");
    expect(a.cached).toBe(false);
    expect(b.cached).toBe(true);
  });

  it("handles bulk validation", async () => {
    const results = await validateEmails([
      "amrit@gmail.com",
      "not-an-email",
      "user@mailinator.com",
    ]);
    expect(results).toHaveLength(3);
    expect(results[1].status).toBe("invalid");
  });

  it("includes machine-readable reason codes", async () => {
    const result = await validateEmail("amrit@gmail.com");
    expect(result.reasons.length).toBeGreaterThan(0);
    result.reasons.forEach((r) => expect(typeof r).toBe("string"));
  });
});
