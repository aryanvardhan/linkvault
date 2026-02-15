import express from "express";
import path from "path";
import fs from "fs";
import { optionalAuth } from "../middleware/auth.js";
import { uploadSingle, uploadErrorHandler } from "../middleware/upload.js";
import {
  canAccessShare,
  cleanupExpiredShares,
  createShare,
  enforceDownloadLimit,
  enforceViewLimit,
  getShareByToken,
  incrementDownloads,
  incrementViews,
  softDeleteShare
} from "../services/shareService.js";
import { parseBoolean, parseOptionalPositiveInt } from "../utils/parsers.js";

const router = express.Router();
const frontendBaseUrl = process.env.FRONTEND_URL || "http://localhost:5173";

router.post("/upload", optionalAuth, uploadSingle, uploadErrorHandler, async (req, res) => {
  const textContent = (req.body.textContent || "").trim();
  const file = req.file;

  if ((textContent && file) || (!textContent && !file)) {
    if (file?.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return res.status(400).json({ message: "Provide either text or a file, exactly one." });
  }

  const maxViews = parseOptionalPositiveInt(req.body.maxViews);
  const maxDownloads = parseOptionalPositiveInt(req.body.maxDownloads);
  const oneTimeView = parseBoolean(req.body.oneTimeView, false);
  const ownerOnly = parseBoolean(req.body.ownerOnly, false);

  if (ownerOnly && !req.user) {
    if (file?.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return res.status(401).json({ message: "Owner-only sharing requires login." });
  }

  const { share, error } = await createShare({
    textContent,
    file,
    expiresAt: req.body.expiresAt,
    password: req.body.password,
    oneTimeView,
    maxViews,
    maxDownloads,
    ownerId: req.user?.id,
    ownerOnly
  });

  if (error) {
    if (file?.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return res.status(400).json({ message: error });
  }

  return res.status(201).json({
    message: "Share created successfully.",
    share: {
      token: share.token,
      type: share.type,
      expiresAt: share.expires_at,
      requiresPassword: Boolean(share.password_hash),
      shareUrl: `${frontendBaseUrl}/share/${share.token}`,
      deleteToken: share.delete_token,
      deleteUrl: `${req.protocol}://${req.get("host")}/api/shares/${share.token}?deleteToken=${share.delete_token}`
    }
  });
});

router.get("/:token/meta", optionalAuth, async (req, res) => {
  const share = getShareByToken(req.params.token);
  const access = await canAccessShare({ share, password: req.query.password, user: req.user });

  if (!access.ok && access.message !== "Password required.") {
    return res.status(access.status).json({ message: access.message });
  }

  return res.json({
    type: share.type,
    fileName: share.file_name,
    mimeType: share.mime_type,
    size: share.file_size,
    expiresAt: share.expires_at,
    requiresPassword: Boolean(share.password_hash),
    ownerOnly: Boolean(share.owner_only),
    oneTimeView: Boolean(share.one_time_view),
    maxViews: share.max_views,
    viewCount: share.view_count,
    maxDownloads: share.max_downloads,
    downloadCount: share.download_count
  });
});

router.post("/:token/resolve", optionalAuth, async (req, res) => {
  const share = getShareByToken(req.params.token);
  const password = req.body?.password || req.query?.password;

  const access = await canAccessShare({ share, password, user: req.user });
  if (!access.ok) {
    return res.status(access.status).json({ message: access.message });
  }

  const viewLimit = enforceViewLimit(share);
  if (!viewLimit.ok) {
    return res.status(viewLimit.status).json({ message: viewLimit.message });
  }

  incrementViews(share);

  if (share.type === "text") {
    return res.json({
      type: "text",
      textContent: share.text_content,
      expiresAt: share.expires_at
    });
  }

  return res.json({
    type: "file",
    fileName: share.file_name,
    mimeType: share.mime_type,
    size: share.file_size,
    downloadPath: `/api/shares/${share.token}/download${password ? `?password=${encodeURIComponent(password)}` : ""}`,
    expiresAt: share.expires_at
  });
});

router.get("/:token/download", optionalAuth, async (req, res) => {
  const share = getShareByToken(req.params.token);
  const password = req.query?.password;

  const access = await canAccessShare({ share, password, user: req.user });
  if (!access.ok) {
    return res.status(access.status).json({ message: access.message });
  }

  if (share.type !== "file") {
    return res.status(400).json({ message: "This link does not contain a file." });
  }

  const dlLimit = enforceDownloadLimit(share);
  if (!dlLimit.ok) {
    return res.status(dlLimit.status).json({ message: dlLimit.message });
  }

  if (!share.file_path || !fs.existsSync(share.file_path)) {
    return res.status(404).json({ message: "File no longer available." });
  }

  incrementDownloads(share);

  return res.download(path.resolve(share.file_path), share.file_name || "download");
});

router.delete("/:token", optionalAuth, async (req, res) => {
  const share = getShareByToken(req.params.token);
  if (!share || share.is_deleted) {
    return res.status(403).json({ message: "Invalid link." });
  }

  const deleteToken = req.query.deleteToken || req.body?.deleteToken;
  const isOwner = req.user && share.owner_id && req.user.id === share.owner_id;
  const hasDeleteToken = deleteToken && deleteToken === share.delete_token;

  if (!isOwner && !hasDeleteToken) {
    return res.status(403).json({ message: "Not authorized to delete this share." });
  }

  softDeleteShare(share.id);
  return res.json({ message: "Share deleted." });
});

router.post("/admin/run-cleanup", (_req, res) => {
  const removedCount = cleanupExpiredShares();
  return res.json({ removedCount });
});

export default router;
