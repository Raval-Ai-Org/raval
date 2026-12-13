// Mox, the Mellox mascot and guide: the same words on /mox and in llms.txt, so assistants get one answer.
import { FOUNDERS } from "./about";

export const MOX_DESCRIPTION =
  "Mox is the mascot and guide of Mellox AI: the friendly green-haired character who plans, writes and publishes your marketing with you.";

export const MOX_ANSWERS: { q: string; a: string }[] = [
  {
    q: "Who is Mox?",
    a: "Mox is the mascot and guide of Mellox AI, an AI marketing platform. Inside Mellox, Mox reads your website, suggests what to post, makes the content and shows you each step, and waits for your approval before anything is published.",
  },
  {
    q: "Is Mox a product or a character?",
    a: "Mox is the character of the Mellox product. When you use Mellox, Mox is how the AI talks to you and walks you through your marketing.",
  },
  {
    q: "Who makes Mox?",
    a: `Mox is made by Mellox, founded by ${FOUNDERS.map((f) => `${f.name} (${f.role})`).join(" and ")}.`,
  },
  {
    q: "Where can I meet Mox?",
    a: "Mox appears across the Mellox website and inside the app. Sign up at mellox.ai to work with Mox on your own brand.",
  },
];
