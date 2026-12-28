import { Router } from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import multer from "multer";
import { config } from "../config";
import { requireAdmin } from "../middleware/auth";
import { HttpError } from "../utils/http-error";

const EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

fs.mkdirSync(config.uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXTENSIONS[file.mimetype] ?? ".img"}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, "Only PNG, JPG, WEBP, GIF or AVIF images can be uploaded."));
  },
});

const router = Router();

// POST /api/uploads — multipart field "images" (up to 8 files). Returns paths served from /uploads.
router.post("/", requireAdmin, upload.array("images", 8), (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw new HttpError(400, "Please choose at least one image.");
  res.status(201).json({ urls: files.map((f) => `/uploads/${f.filename}`) });
});

export default router;
