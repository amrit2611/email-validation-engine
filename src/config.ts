function envNum(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config = {
  weights: {
    syntax: envNum("WEIGHT_SYNTAX", 100),
    domain: envNum("WEIGHT_DOMAIN", 60),
    disposable: envNum("WEIGHT_DISPOSABLE", 25),
    catchAll: envNum("WEIGHT_CATCHALL", 20),
    smtp: envNum("WEIGHT_SMTP", 30),
    smtpUnknown: envNum("WEIGHT_SMTP_UNKNOWN", 15),
  },

  thresholds: {
    validMinConfidence: envNum("THRESHOLD_VALID", 75),
    riskyMinConfidence: envNum("THRESHOLD_RISKY", 40),
  },

  network: {
    dnsTimeoutMs: envNum("DNS_TIMEOUT_MS", 3000),
    dnsMaxRetries: envNum("DNS_MAX_RETRIES", 2),
    dnsBackoffBaseMs: envNum("DNS_BACKOFF_BASE_MS", 200),
  },

  cache: {
    mxTtlMs: envNum("CACHE_MX_TTL_MS", 60 * 60 * 1000),
    resultTtlMs: envNum("CACHE_RESULT_TTL_MS", 15 * 60 * 1000),
    maxEntries: envNum("CACHE_MAX_ENTRIES", 1000),
  },

  rateLimit: {
    windowMs: envNum("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
    max: envNum("RATE_LIMIT_MAX", 100),
  },

  bulk: {
    maxEmailsPerRequest: envNum("BULK_MAX_EMAILS", 100),
  },
};

export { envNum };
