export type Channel = "x" | "previews" | "bot";

export type GenerationRecord = {
  id: string;
  createdAt: string;
  mediaFileName: string;
  mediaMimeType: string;
  context: {
    goal: string;
    audience: string;
    cta: string;
    hashtags: string[];
    tone: string;
  };
  outputs: {
    x: string;
    previews: string;
    bot: string;
  };
  analysisSummary: string;
  metrics: {
    clicks: number;
    engagement: number;
  };
};

export type DatabaseShape = {
  generations: GenerationRecord[];
};
