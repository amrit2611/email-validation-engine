import { promises as dns } from "dns";
import { config } from "../config";
import { mxCache } from "../cache";
import { StageResult } from "../types";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("DNS_TIMEOUT")), ms);
    promise
      .then((v) => {
        clearTimeout(t);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(t);
        reject(e);
      });
  });
}

function isPermanentDnsError(err: any): boolean {
  return (
    err?.code === "ENOTFOUND" ||
    err?.code === "ENODATA" ||
    err?.code === "NXDOMAIN"
  );
}

export async function resolveMxWithRetry(
  domain: string
): Promise<{ exchange: string; priority: number }[]> {
  const maxAttempts = config.network.dnsMaxRetries + 1;
  let lastError: any;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await withTimeout(dns.resolveMx(domain), config.network.dnsTimeoutMs);
    } catch (err: any) {
      lastError = err;
      if (isPermanentDnsError(err)) throw err;
      if (attempt < maxAttempts - 1) {
        await sleep(config.network.dnsBackoffBaseMs * Math.pow(2, attempt));
      }
    }
  }
  throw lastError;
}

export async function checkDomain(email: string): Promise<StageResult> {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) {
    return { name: "domain", passed: false, reason: "DOMAIN_NO_MX" };
  }

  const cached = mxCache.get(domain);
  if (cached !== undefined) {
    return {
      name: "domain",
      passed: cached.length > 0,
      reason: cached.length > 0 ? "DOMAIN_MX_OK" : "DOMAIN_NO_MX",
      details: { mxCount: cached.length, cached: true },
    };
  }

  try {
    const records = await resolveMxWithRetry(domain);
    const exchanges = records.map((r) => r.exchange);
    mxCache.set(domain, exchanges, config.cache.mxTtlMs);

    if (exchanges.length === 0) {
      return { name: "domain", passed: false, reason: "DOMAIN_NO_MX" };
    }
    return {
      name: "domain",
      passed: true,
      reason: "DOMAIN_MX_OK",
      details: { mxCount: exchanges.length },
    };
  } catch (err: any) {
    if (isPermanentDnsError(err)) {
      mxCache.set(domain, [], config.cache.mxTtlMs);
      return { name: "domain", passed: false, reason: "DOMAIN_NO_MX" };
    }
    return { name: "domain", passed: false, reason: "DOMAIN_DNS_TIMEOUT" };
  }
}
