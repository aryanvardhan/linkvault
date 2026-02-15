import crypto from "crypto";

export const generateToken = (bytes = 24) => crypto.randomBytes(bytes).toString("base64url");
