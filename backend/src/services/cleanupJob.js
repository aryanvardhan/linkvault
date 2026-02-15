import { cleanupExpiredShares } from "./shareService.js";

export const startCleanupJob = () => {
  const intervalSec = Number.parseInt(process.env.CLEANUP_INTERVAL_SECONDS || "60", 10);
  const intervalMs = (Number.isFinite(intervalSec) ? intervalSec : 60) * 1000;

  setInterval(() => {
    try {
      cleanupExpiredShares();
    } catch (error) {
      console.error("Cleanup job error:", error.message);
    }
  }, intervalMs);
};
