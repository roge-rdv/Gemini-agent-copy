import { dirname } from "node:path";
import { mkdir } from "node:fs/promises";
import { JSONFilePreset } from "lowdb/node";
import { config } from "./config.js";
import type { DatabaseShape } from "./types.js";

const defaultData: DatabaseShape = {
  generations: []
};

export const createDb = async () => {
  const filePath = config.dataFilePath.endsWith(".json")
    ? config.dataFilePath
    : "./data/gemini-copy.json";

  await mkdir(dirname(filePath), { recursive: true });
  return JSONFilePreset<DatabaseShape>(filePath, defaultData);
};
