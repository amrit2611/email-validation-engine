export type Status = "valid" | "invalid" | "risky" | "unknown";

export type ReasonCode =
  | "SYNTAX_OK"
  | "SYNTAX_INVALID"
  | "DOMAIN_MX_OK"
  | "DOMAIN_NO_MX"
  | "DOMAIN_DNS_TIMEOUT"
  | "NOT_DISPOSABLE"
  | "DISPOSABLE_DOMAIN"
  | "NOT_CATCH_ALL"
  | "CATCH_ALL_DETECTED"
  | "SMTP_ACCEPTED"
  | "SMTP_REJECTED"
  | "SMTP_UNKNOWN"
  | "PIPELINE_ERROR";

export type StageName = "syntax" | "domain" | "disposable" | "catchAll" | "smtp";

export interface StageResult {
  name: StageName;
  passed: boolean;
  reason: ReasonCode;
  simulated?: boolean;
  details?: Record<string, unknown>;
}

export interface ValidationResult {
  email: string;
  status: Status;
  confidence: number;
  reasons: ReasonCode[];
  stages: StageResult[];
  cached: boolean;
  durationMs: number;
}
