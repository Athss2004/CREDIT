import express from "express";
import cors from "cors";
import creditRoutes from "./routes/credit.routes.js";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "256kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "micro-credit-api" });
  });

  app.use("/api/credit", creditRoutes);

  app.use((err, _req, res, _next) => {
    console.error(err);
    const status = err.statusCode || err.status || (err.type === "entity.parse.failed" ? 400 : 500);
    if (status === 400 && err.body != null) {
      return res.status(400).json({ error: "Invalid JSON body", detail: err.message });
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: status === 500 ? "Internal server error" : err.message });
  });

  return app;
}
