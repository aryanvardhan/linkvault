import express from "express";
import bcrypt from "bcryptjs";
import db from "../db/database.js";
import { signAuthToken } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password || password.length < 6) {
    return res.status(400).json({ message: "Email and password (min 6 chars) are required." });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ message: "Email already registered." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const nowIso = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)")
    .run(email.toLowerCase(), passwordHash, nowIso);

  const token = signAuthToken(result.lastInsertRowid);
  return res.status(201).json({
    token,
    user: {
      id: result.lastInsertRowid,
      email: email.toLowerCase()
    }
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const user = db
    .prepare("SELECT id, email, password_hash FROM users WHERE email = ?")
    .get(email.toLowerCase());

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials." });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: "Invalid credentials." });
  }

  const token = signAuthToken(user.id);
  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email
    }
  });
});

export default router;
