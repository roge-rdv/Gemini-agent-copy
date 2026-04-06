import type { Channel } from "./types.js";

type BuildArgs = {
  analysisSummary: string;
  goal: string;
  audience: string;
  cta: string;
  hashtags: string[];
  tone: string;
  systemPrompt?: string;
  channelTone?: string;
};

const channelRules: Record<Channel, string> = {
  x: "Return one final copy for X with max 280 characters, provocative but human and clear.",
  previews: "Return one final copy for previews channel with 2 short paragraphs and a clear hook.",
  bot: "Return one final copy for bot message in concise markdown style with title + body + CTA line."
};

export const buildPromptForChannel = (channel: Channel, args: BuildArgs): string => {
  const lines: string[] = [];

  //if (args.systemPrompt) {
  //  lines.push(args.systemPrompt);
  //}

  return [
    `Language and base tone: ${args.tone}.`,
    `Channel tone profile: ${args.channelTone || "follow platform best practices"}.`,
    "Create copy from media analysis and context.",
    `Media analysis: ${args.analysisSummary}`,
    `Campaign goal: ${args.goal}`,
    `Audience: ${args.audience}`,
    `CTA: ${args.cta}`,
    `Hashtags: ${args.hashtags.join(" ")}`,
    channelRules[channel],
    "Do not output explanations.",
    "Output only the final copy text."
  ].join("\n");
};
