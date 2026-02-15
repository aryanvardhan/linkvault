import jwt from "jsonwebtoken";
import db from "../db/database.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export const optionalAuth = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }

  try {
    const token = header.replace("Bearer ", "").trim();
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare("SELECT id, email, created_at FROM users WHERE id = ?")
      .get(payload.userId);
    req.user = user || null;
  } catch {
    req.user = null;
  }

  return next();
};

export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required." });
  }
  return next();
};

export const signAuthToken = (userId) =>
  jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
