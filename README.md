# Gemini Copy Agent MVP

MVP to interpret image/video media with Gemini and generate contextual final copy for multiple channels.

## Features
- Upload image or video
- Add context: campaign goal, audience, CTA, hashtags
- Generate final copy variants for X, previews channel and bot use
- Save history and performance metrics (clicks, engagement)
- Configurable system prompt and per-channel tone profile
- Automatic fallback copy when model is blocked or temporarily unavailable

## Run
1. Copy `.env.example` to `.env`
2. Fill `GEMINI_API_KEY`
3. Install dependencies:
   - `npm install`
4. Start API:
   - `npm run dev`
5. Start web app:
   - `npm run dev:web`

## Prompt Controls
- `GEMINI_DISABLE_SYSTEM_PROMPT=true`: disables custom system prompt injection.
- `GEMINI_SYSTEM_PROMPT`: custom global instruction used when prompt is enabled.
- `GEMINI_CHANNEL_TONE_X`, `GEMINI_CHANNEL_TONE_PREVIEWS`, `GEMINI_CHANNEL_TONE_BOT`: per-channel style tuning.
