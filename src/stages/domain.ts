import { promises as dns } from "dns";
import { config } from "../config";
import { mxCache } from "../cache";
import { StageResult } from "../types";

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
    const records = await withTimeout(
      dns.resolveMx(domain),
      config.network.dnsTimeoutMs
    );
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
    if (err.message === "DNS_TIMEOUT") {
      return { name: "domain", passed: false, reason: "DOMAIN_DNS_TIMEOUT" };
    }
    if (
      err.code === "ENOTFOUND" ||
      err.code === "ENODATA" ||
      err.code === "NXDOMAIN"
    ) {
      mxCache.set(domain, [], config.cache.mxTtlMs);
      return { name: "domain", passed: false, reason: "DOMAIN_NO_MX" };
    }
    return { name: "domain", passed: false, reason: "DOMAIN_DNS_TIMEOUT" };
  }
}
