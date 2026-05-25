import express, { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { validateEmail, validateEmails } from "./pipeline";
import { config } from "./config";

export const app = express();
app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "rate_limit_exceeded" },
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", uptimeSeconds: Math.floor(process.uptime()) });
});

app.post("/validate", limiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string") {
      return res.status(400).json({ error: "email must be a string" });
    }
    const result = await validateEmail(email);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.post("/validate/bulk", limiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { emails } = req.body ?? {};
    if (!Array.isArray(emails)) {
      return res.status(400).json({ error: "emails must be an array of strings" });
    }
    if (emails.length === 0) {
      return res.status(400).json({ error: "emails must be a non-empty array" });
    }
    if (emails.length > config.bulk.maxEmailsPerRequest) {
      return res.status(400).json({
        error: `too many emails — max ${config.bulk.maxEmailsPerRequest} per request`,
      });
    }
    const results = await validateEmails(emails);
    res.json({ count: results.length, results });
  } catch (err) {
    next(err);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[error]", err);
  res.status(500).json({ error: "internal_server_error" });
});

const PORT = Number(process.env.PORT ?? 3000);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Email Validation Engine listening on :${PORT}`);
  });
}
