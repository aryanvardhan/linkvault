import fs from "fs";
import path from "path";
import multer from "multer";

const uploadsDir = path.resolve(process.cwd(), "src/uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const blockedExtensions = new Set([
  ".exe",
  ".msi",
  ".bat",
  ".cmd",
  ".sh",
  ".php",
  ".js",
  ".jar"
]);

const blockedMimeStarts = ["application/x-ms", "application/x-sh", "application/x-php"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, "");
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${safeExt}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  if (blockedExtensions.has(ext) || blockedMimeStarts.some((prefix) => mime.startsWith(prefix))) {
    return cb(new Error("File type is not allowed."));
  }

  return cb(null, true);
};

const maxSizeMb = Number.parseInt(process.env.MAX_FILE_SIZE_MB || "10", 10);

export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: (Number.isFinite(maxSizeMb) ? maxSizeMb : 10) * 1024 * 1024
  }
}).single("file");

export const uploadErrorHandler = (err, _req, res, next) => {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: `File too large. Max ${maxSizeMb}MB.` });
    }
    return res.status(400).json({ message: err.message });
  }
  return res.status(400).json({ message: err.message || "Invalid upload." });
};
