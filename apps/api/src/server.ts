import cors from "cors";
import express from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { config } from "./config.js";
import { createDb } from "./db.js";
import { generateCopyWithGemini } from "./gemini.js";
import type { GenerationRecord } from "./types.js";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxMediaSizeMb * 1024 * 1024 }
});

const contextSchema = z.object({
  goal: z.string().min(3),
  audience: z.string().min(3),
  cta: z.string().min(2),
  hashtags: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw) return [] as string[];
      return raw
        .split(/[\s,]+/)
        .map((tag) => tag.trim())
        .filter(Boolean)
        .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));
    }),
  tone: z.string().default("pt-br humanized provocative")
});

app.use(cors({ origin: config.webOrigin }));
app.use(express.json());

const db = await createDb();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/generations", (_req, res) => {
  const sorted = [...db.data.generations].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1
  );
  res.json(sorted);
});

app.post("/api/generate", upload.single("media"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Media file is required" });
    return;
  }

  const parsed = contextSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  try {
    const generated = await generateCopyWithGemini({
      apiKey: config.geminiApiKey,
      mediaBuffer: req.file.buffer,
      mediaMimeType: req.file.mimetype,
      goal: parsed.data.goal,
      audience: parsed.data.audience,
      cta: parsed.data.cta,
      hashtags: parsed.data.hashtags,
      tone: parsed.data.tone
    });

    const record: GenerationRecord = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      mediaFileName: req.file.originalname,
      mediaMimeType: req.file.mimetype,
      context: {
        goal: parsed.data.goal,
        audience: parsed.data.audience,
        cta: parsed.data.cta,
        hashtags: parsed.data.hashtags,
        tone: parsed.data.tone
      },
      outputs: generated.outputs,
      analysisSummary: generated.analysisSummary,
      metrics: {
        clicks: 0,
        engagement: 0
      }
    };

    db.data.generations.push(record);
    await db.write();

    res.status(201).json(record);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: message });
  }
});

const metricSchema = z.object({
  clicks: z.number().int().nonnegative(),
  engagement: z.number().nonnegative()
});

app.post("/api/generations/:id/metrics", async (req, res) => {
  const parsed = metricSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const target = db.data.generations.find((item) => item.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  target.metrics = parsed.data;
  await db.write();
  res.json(target);
});

app.get("/api/insights/top", (_req, res) => {
  const best = [...db.data.generations]
    .sort((a, b) => {
      const scoreA = a.metrics.clicks + a.metrics.engagement * 100;
      const scoreB = b.metrics.clicks + b.metrics.engagement * 100;
      return scoreB - scoreA;
    })
    .slice(0, 10);

  res.json(best);
});

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`API running on port ${config.port}`);
});
