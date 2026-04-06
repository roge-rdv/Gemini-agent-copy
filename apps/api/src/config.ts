import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: "../../.env" });

dotenv.config();

const toNumber = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return fallback;
};

const loadSystemPrompt = () => {
  try {

    return fs.readFileSync(path.resolve(process.cwd(), "../../apps/memoria/GURU_MASTER_V4.xml"), "utf-8");
  } catch (error) {
    console.error("⚠️ Falha ao carregar persona Guru. Usando fallback.", error);
    return process.env.GEMINI_SYSTEM_PROMPT || "You are a senior brazilian copywriter...";
  }
};

export const config = {
  port: toNumber(process.env.PORT, 3001),
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:5173",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-1.5-flash",
  disableSystemPrompt: toBoolean(process.env.GEMINI_DISABLE_SYSTEM_PROMPT, false),
  systemPrompt: loadSystemPrompt(),
  channelToneX: process.env.GEMINI_CHANNEL_TONE_X || "provocative, concise, high impact",
  channelTonePreviews: process.env.GEMINI_CHANNEL_TONE_PREVIEWS || "humanized, scroll-stopping, narrative",
  channelToneBot: process.env.GEMINI_CHANNEL_TONE_BOT || "clear, structured, action-oriented",
  dataFilePath: process.env.DATA_FILE_PATH || process.env.SQLITE_DB_PATH || "./data/gemini-copy.json",
  maxMediaSizeMb: toNumber(process.env.MAX_MEDIA_SIZE_MB, 25)
};
