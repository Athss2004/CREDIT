import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import creditRoutes from "./routes/credit.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "256kb" }));

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "micro-credit-api",
      mongodb: {
        connected: mongoose.connection.readyState === 1,
        state: mongoose.connection.readyState,
        name: mongoose.connection.name || null
      }
    });
  });

  app.use("/api/credit", creditRoutes);

  // Serve static files from the React app build directory
  app.use(express.static(path.join(__dirname, "../../client/dist")));

  // Catch all handler: send back React's index.html file for client-side routing
  app.get("*", (req, res) => {
    if (!req.path.startsWith("/api")) {
      res.sendFile(path.join(__dirname, "../../client/dist/index.html"));
    }
  });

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
