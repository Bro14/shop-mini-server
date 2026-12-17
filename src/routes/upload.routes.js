import { Router } from "express";
import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { HttpError } from "../utils/HttpError.js";

const router = Router();
const UPLOAD_DIR = path.resolve("uploads");

const MIME_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  express.json({ limit: "5mb" }),
  async (req, res) => {
    const { filename = "image", dataUrl } = req.body || {};
    if (typeof dataUrl !== "string") {
      throw new HttpError(400, "Thiếu dữ liệu ảnh");
    }

    const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,(.+)$/i.exec(dataUrl);
    if (!match) {
      throw new HttpError(400, "Chỉ hỗ trợ ảnh JPG, PNG, WEBP hoặc GIF");
    }

    const mime = match[1].toLowerCase();
    const ext = MIME_EXT[mime] || "jpg";
    const baseName = String(filename)
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 40) || "product";

    const finalName = `${Date.now()}-${baseName}.${ext}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, finalName), Buffer.from(match[2], "base64"));

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.status(201).json({ url: `${baseUrl}/uploads/${finalName}` });
  }
);

export default router;
