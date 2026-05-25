export const config = {
  weights: {
    syntax: 100,
    domain: 60,
    disposable: 25,
    catchAll: 20,
    smtp: 30,
    smtpUnknown: 15,
  },

  thresholds: {
    validMinConfidence: 75,
    riskyMinConfidence: 40,
  },

  network: {
    dnsTimeoutMs: 3000,
  },

  cache: {
    mxTtlMs: 60 * 60 * 1000,
    resultTtlMs: 15 * 60 * 1000,
    maxEntries: 1000,
  },

  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 100,
  },

  bulk: {
    maxEmailsPerRequest: 100,
  },
};
