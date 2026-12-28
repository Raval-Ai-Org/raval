# Model review, 27 December 2026

Report only: no model was changed. Prices were read from the OpenRouter and
Vercel public model lists and kie.ai on 2026-12-27; quality is Artificial
Analysis (blind votes for pictures and video, Intelligence Index for text) and
secondary reviews where said. None of it was tested on Mellox's own briefs.

## Worth updating, after a small test

| Job                          | Now                                | Newer               | Price                                   | Quality                         |
| ---------------------------- | ---------------------------------- | ------------------- | --------------------------------------- | ------------------------------- |
| Pictures with words          | GPT Image 2.5 Flare                | GPT Image 2.6 Flare | same at high                            | 1229 against 1214 (both at max) |
| Long take video              | Wan 3.0, $0.08/s at 720p on KIE    | Muse Video 2        | $0.03/s on KIE                          | 1185 against 1107               |
| Cinematic video              | MiniMax H3, $0.10/s at 768p on KIE | Muse Video 2        | $0.03/s on KIE                          | MiniMax H3 not compared         |
| Analyst work                 | GPT-6.1 Sol                        | GPT-6.2 Sol         | same per token, about 20% less per task | 57 against 55                   |
| Director, chat, scripts      | Sonnet 5.5                         | Sonnet 5.6          | same per token                          | 59 against 52                   |
| Internal labelling and ideas | DeepSeek V4.1 Flash 1017           | 1214                | Vercel $0.25/$1.00 against $0.30/$1.20  | 41 against 32                   |

## What to watch

- **GPT Image 2.6 uses about 3.3 times the tokens at medium** (about $0.044 for
  1024x1024). High is about unchanged ($0.053; $0.041 at 1024x1536). Keep
  wordless pictures, which run at medium, on 2.5. Wordless pictures could try
  Muse Image 2 ($0.01, 1186).
- **Muse Video 2** is 720p only and has no exact first-frame field: a picture goes
  in as a reference. Don't use it for chained clips or a photo brought to life
  until a test shows it really opens on the picture. No maker's terms for
  commercial use were read. KIE's price is under Meta's own ($0.08/s), so it could rise.
- **Sonnet 5.6** can't turn thinking off, defaults to `medium` effort, and refuses
  edited history that carries reasoning. Some office-writing scores fell slightly.
- **GPT-6.2 Sol on KIE** is listed at about $0.60/$3.00; two KIE pages disagree.
- **DeepSeek 1214 costs more on OpenRouter** ($0.15/$0.60 against $0.04/$0.30).
- **Opus 5.6** costs the same as Gemini 4 Carbon ($4/$20) and scores 65 against 55,
  but needs 30-day data retention. Mellox sends `data_collection: "deny"`, so
  check it is served at all before choosing it for premium work.

## Leave as they are

Haiku 5.5, Gemini 3.8 Flash and GLM-5.3 Flash (no better successor at the price
was found); Standard video (Grok Imagine 1.5, $0.0225/s, is still the cheapest;
Muse is a third more and better rated); Premium video (Gemini Omni Flash 1.2,
which gives 1080p). Kling 4.5 leads video at $0.059 to $0.221/s: too dear.
Nano Banana 3 ($0.034) is a candidate spare for pictures, but its text drawing is
unproven.

## How to test

`tests/live/creative-blind.live.ts` compares picture models blind (paid: quote and
get a yes first). Text routes can be switched one at a time with
`AI_MODEL_<ROUTE_KEY>`, which is also the way back.
