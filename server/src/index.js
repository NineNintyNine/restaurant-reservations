import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import "dotenv/config";

import { availabilityRouter } from "./routes/availability.js";
import { reservationsRouter } from "./routes/reservations.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";

const app = express();

app.use(pinoHttp());
app.use(helmet());

app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(",") ?? ["http://localhost"],
  credentials: false
}));

app.use(express.json({ limit: "20kb" }));

app.use("/reservations", rateLimit({ windowMs: 60_000, max: 60 }));
app.use("/auth", rateLimit({ windowMs: 60_000, max: 20 }));

app.get("/health", (_, res) => res.json({ ok: true }));

app.use("/availability", availabilityRouter);
app.use("/reservations", reservationsRouter);
app.use("/auth", authRouter);
app.use("/admin", adminRouter);

app.use((err, req, res, _next) => {
  req.log?.error({ err }, "Unhandled error");
  if (err?.name === "ZodError") return res.status(400).json({ error: "Invalid input", details: err.errors });
  res.status(500).json({ error: "Internal server error" });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server running on :${port}`));
