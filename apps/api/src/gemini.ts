import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import type { Channel } from "./types.js";
import { config } from "./config.js";
import { buildPromptForChannel } from "./prompting.js";

type GenerateArgs = {
  apiKey: string;
  mediaBuffer: Buffer;
  mediaMimeType: string;
  goal: string;
  audience: string;
  cta: string;
  hashtags: string[];
  tone: string;
};

type GenerateResult = {
  analysisSummary: string;
  outputs: Record<Channel, string>;
};

const channelToneMap: Record<Channel, string> = {
  x: config.channelToneX,
  previews: config.channelTonePreviews,
  bot: config.channelToneBot
};

const fallbackOutput = (channel: Channel, args: Omit<GenerateArgs, "apiKey" | "mediaBuffer" | "mediaMimeType">): string => {
  if (channel === "x") {
    return `Choque de clareza para ${args.audience}: ${args.goal}. ${args.cta} ${args.hashtags.join(" ")}`.slice(0, 280);
  }

  if (channel === "previews") {
    return `Seu feed precisa sentir isso agora.\n\n${args.goal} para ${args.audience}. ${args.cta} ${args.hashtags.join(" ")}`;
  }

  return `## Mensagem\n${args.goal} para ${args.audience}.\n\nCTA: ${args.cta}\n${args.hashtags.join(" ")}`;
};

const getText = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  return "";
};

const isRecoverableModelError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return true;
  const msg = error.message.toLowerCase();
  return msg.includes("safety") || msg.includes("blocked") || msg.includes("timeout") || msg.includes("quota") || msg.includes("rate");
};

export const generateCopyWithGemini = async (args: GenerateArgs): Promise<GenerateResult> => {
  const base = {
    goal: args.goal,
    audience: args.audience,
    cta: args.cta,
    hashtags: args.hashtags,
    tone: args.tone
  };

  if (!args.apiKey) {
    return {
      analysisSummary: "Gemini API key not configured. Generated fallback copy from context.",
      outputs: {
        x: fallbackOutput("x", base),
        previews: fallbackOutput("previews", base),
        bot: fallbackOutput("bot", base)
      }
    };
  }

  const genAI = new GoogleGenerativeAI(args.apiKey);
  const model = genAI.getGenerativeModel({ 
  model: config.geminiModel,
  systemInstruction: config.disableSystemPrompt ? undefined : config.systemPrompt,
  safetySettings: [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  ]
});

  const analysisPrompt = [
    "Analyze this media and summarize strategic insights for ad copy in PT-BR.",
    "Return up to 5 bullets with visual/message angle, emotional trigger and recommendation.",
    `Campaign goal: ${args.goal}`,
    `Audience: ${args.audience}`
  ].join("\n");

  let analysisSummary = "No analysis text received from model. Continue with context-based copy.";

  try {
    const analysisResponse = await model.generateContent([
      { text: analysisPrompt },
      {
        inlineData: {
          data: args.mediaBuffer.toString("base64"),
          mimeType: args.mediaMimeType
        }
      }
    ]);

    analysisSummary = getText(analysisResponse.response.text()) || analysisSummary;
  } catch (error) {
    if (!isRecoverableModelError(error)) {
      throw error;
    }
    analysisSummary = "Media analysis unavailable due to model restriction or temporary failure. Context-only strategy applied.";
  }

  const channels: Channel[] = ["x", "previews", "bot"];
  const outputs: Record<Channel, string> = {
    x: "",
    previews: "",
    bot: ""
  };

  for (const channel of channels) {
    const prompt = buildPromptForChannel(channel, {
      analysisSummary,
      goal: args.goal,
      audience: args.audience,
      cta: args.cta,
      hashtags: args.hashtags,
      tone: args.tone,
      systemPrompt: config.disableSystemPrompt ? undefined : config.systemPrompt,
      channelTone: channelToneMap[channel]
    });

    try {
      const response = await model.generateContent(prompt);
      const text = getText(response.response.text());
      outputs[channel] = text || fallbackOutput(channel, base);
    } catch (error) {
      if (!isRecoverableModelError(error)) {
        throw error;
      }
      outputs[channel] = fallbackOutput(channel, base);
    }
  }

  if (outputs.x.length > 280) {
    outputs.x = outputs.x.slice(0, 277).trimEnd() + "...";
  }

  return {
    analysisSummary,
    outputs
  };
};
