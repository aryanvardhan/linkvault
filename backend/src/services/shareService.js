import fs from "fs";
import bcrypt from "bcryptjs";
import db from "../db/database.js";
import { generateToken } from "../utils/crypto.js";
import { computeExpiryIso, isExpired } from "../utils/time.js";

const defaultExpiryMinutes = Number.parseInt(process.env.DEFAULT_EXPIRY_MINUTES || "10", 10);

const findByTokenStatement = db.prepare("SELECT * FROM shares WHERE token = ? LIMIT 1");

const updateCountsStatement = db.prepare(`
  UPDATE shares
  SET view_count = @viewCount,
      download_count = @downloadCount,
      updated_at = @updatedAt
  WHERE id = @id
`);

export const createShare = async ({
  textContent,
  file,
  expiresAt,
  password,
  oneTimeView,
  maxViews,
  maxDownloads,
  ownerId,
  ownerOnly
}) => {
  const expiryIso = computeExpiryIso(expiresAt, defaultExpiryMinutes);
  if (!expiryIso) {
    return { error: "Invalid expiry date/time." };
  }

  if (new Date(expiryIso).getTime() <= Date.now()) {
    return { error: "Expiry must be in the future." };
  }

  const nowIso = new Date().toISOString();
  const token = generateToken(24);
  const deleteToken = generateToken(24);
  const passwordHash = password ? await bcrypt.hash(password, 10) : null;

  const type = file ? "file" : "text";

  const effectiveMaxViews = oneTimeView ? 1 : maxViews;

  const stmt = db.prepare(`
    INSERT INTO shares (
      token,
      delete_token,
      type,
      text_content,
      file_name,
      file_path,
      mime_type,
      file_size,
      password_hash,
      expires_at,
      one_time_view,
      max_views,
      max_downloads,
      owner_id,
      owner_only,
      created_at,
      updated_at
    )
    VALUES (
      @token,
      @deleteToken,
      @type,
      @textContent,
      @fileName,
      @filePath,
      @mimeType,
      @fileSize,
      @passwordHash,
      @expiresAt,
      @oneTimeView,
      @maxViews,
      @maxDownloads,
      @ownerId,
      @ownerOnly,
      @createdAt,
      @updatedAt
    )
  `);

  stmt.run({
    token,
    deleteToken,
    type,
    textContent: textContent || null,
    fileName: file?.originalname || null,
    filePath: file?.path || null,
    mimeType: file?.mimetype || null,
    fileSize: file?.size || null,
    passwordHash,
    expiresAt: expiryIso,
    oneTimeView: oneTimeView ? 1 : 0,
    maxViews: effectiveMaxViews,
    maxDownloads,
    ownerId: ownerId || null,
    ownerOnly: ownerOnly ? 1 : 0,
    createdAt: nowIso,
    updatedAt: nowIso
  });

  const share = findByTokenStatement.get(token);
  return { share };
};

export const getShareByToken = (token) => findByTokenStatement.get(token);

export const softDeleteShare = (shareId) => {
  const nowIso = new Date().toISOString();
  db.prepare("UPDATE shares SET is_deleted = 1, updated_at = ? WHERE id = ?").run(nowIso, shareId);
};

const removeFileIfPresent = (filePath) => {
  if (!filePath) return;
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

export const hardDeleteShare = (share) => {
  removeFileIfPresent(share.file_path);
  db.prepare("DELETE FROM shares WHERE id = ?").run(share.id);
};

export const canAccessShare = async ({ share, password, user }) => {
  if (!share || share.is_deleted) {
    return { ok: false, status: 403, message: "Invalid link." };
  }

  if (isExpired(share.expires_at)) {
    return { ok: false, status: 403, message: "Link expired." };
  }

  if (share.owner_only && (!user || user.id !== share.owner_id)) {
    return { ok: false, status: 403, message: "Owner-only link." };
  }

  if (share.password_hash) {
    if (!password) {
      return { ok: false, status: 401, message: "Password required." };
    }
    const valid = await bcrypt.compare(password, share.password_hash);
    if (!valid) {
      return { ok: false, status: 401, message: "Incorrect password." };
    }
  }

  return { ok: true };
};

export const enforceViewLimit = (share) => {
  if (share.max_views && share.view_count >= share.max_views) {
    return { ok: false, status: 403, message: "View limit reached." };
  }
  return { ok: true };
};

export const enforceDownloadLimit = (share) => {
  if (share.max_downloads && share.download_count >= share.max_downloads) {
    return { ok: false, status: 403, message: "Download limit reached." };
  }
  return { ok: true };
};

export const incrementViews = (share) => {
  const updated = {
    id: share.id,
    viewCount: share.view_count + 1,
    downloadCount: share.download_count,
    updatedAt: new Date().toISOString()
  };
  updateCountsStatement.run(updated);
};

export const incrementDownloads = (share) => {
  const updated = {
    id: share.id,
    viewCount: share.view_count,
    downloadCount: share.download_count + 1,
    updatedAt: new Date().toISOString()
  };
  updateCountsStatement.run(updated);
};

export const cleanupExpiredShares = () => {
  const nowIso = new Date().toISOString();
  const expired = db
    .prepare("SELECT * FROM shares WHERE expires_at <= ? OR is_deleted = 1")
    .all(nowIso);

  for (const share of expired) {
    hardDeleteShare(share);
  }

  return expired.length;
};
