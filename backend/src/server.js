import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/authRoutes.js";
import shareRoutes from "./routes/shareRoutes.js";
import "./db/database.js";
import { optionalAuth } from "./middleware/auth.js";
import { startCleanupJob } from "./services/cleanupJob.js";

const app = express();
const port = Number.parseInt(process.env.PORT || "4000", 10);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
  })
);
app.use(helmet());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "linkvault-backend" });
});

app.use("/api/auth", authRoutes);
app.use("/api/shares", shareRoutes);

app.get("/api/me", optionalAuth, (req, res) => {
  res.json({ user: req.user || null });
});

app.use((_req, res) => {
  res.status(404).json({ message: "Not found." });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
});

app.listen(port, () => {
  startCleanupJob();
  console.log(`LinkVault backend running on http://localhost:${port}`);
});
