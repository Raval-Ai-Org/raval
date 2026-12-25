import { beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
const mocks = vi.hoisted(() => ({ chat: vi.fn() }));
vi.mock("@/lib/ai-gateway.server", () => ({
  chatCompletion: mocks.chat,
  AiGatewayError: class extends Error {},
  PROMPT_MAX_INPUT_CHARS: 400_000,
}));
vi.mock("@/server/guardrails/events", () => ({ logGuardrailEvent: vi.fn() }));
import { runJsonPrompt, runStructuredPrompt, runTool } from "./run.server";
beforeEach(() => {
  vi.clearAllMocks();
});
it("shows the source photo to the caption model, including during a JSON repair", async () => {
  mocks.chat
    .mockResolvedValueOnce({ choices: [{ message: { content: "not json" } }] })
    .mockResolvedValueOnce({
      choices: [{ message: { content: '{"caption":"The blue product shown in the photo"}' } }],
    });
  const result = await runStructuredPrompt({
    route: "studio.upload-captions",
    system: "Describe the actual product.",
    user: "Write a caption.",
    images: [{ mediaType: "image/webp", data: "aGVsbG8=" }],
    schema: z.object({ caption: z.string() }),
  });
  expect(result.caption).toContain("blue product");
  expect(mocks.chat).toHaveBeenCalledTimes(2);
  for (const [request] of mocks.chat.mock.calls) {
    expect(request.messages[1].content).toContainEqual({
      type: "image_url",
      image_url: { url: "data:image/webp;base64,aGVsbG8=" },
    });
  }
});

it("gives code-built prompts the large input budget, not the chat one", async () => {
  mocks.chat.mockResolvedValueOnce({ choices: [{ message: { content: '{"title":"T"}' } }] });
  await runStructuredPrompt({
    route: "studio.image.brief",
    system: "S".repeat(11_000),
    user: "U".repeat(19_000),
    schema: z.object({ title: z.string() }),
  });
  // The 16k chat budget cut the schema off the end of the system prompt.
  expect(mocks.chat.mock.calls[0][0].inputChars).toBe(400_000);
});

it("never repeats a timed-out call on the same provider, and allows the spare one try", async () => {
  mocks.chat.mockResolvedValue({ choices: [{ message: { content: '{"title":"T"}' } }] });
  const base = { route: "studio.social", system: "json", user: "u" };
  await runStructuredPrompt({ ...base, schema: z.object({ title: z.string() }) });
  await runTool({ ...base, name: "t", description: "d", parameters: {} });
  expect(mocks.chat).toHaveBeenCalledTimes(2);
  for (const [request] of mocks.chat.mock.calls) {
    expect(request).toMatchObject({ retryOnTimeout: false, spareOnTimeout: true });
  }
});

it.each([
  [8000, 8000],
  [4000, 6000],
  [1200, 2400],
])("retries an answer cut off at %i tokens with %i", async (first, second) => {
  mocks.chat.mockResolvedValue({
    choices: [{ message: { content: '{"title":' } }],
    _truncated: true,
  });
  const base = { route: "studio.ideas", system: "json", user: "u", maxTokens: first };
  await expect(
    runStructuredPrompt({ ...base, schema: z.object({ title: z.string() }) }),
  ).rejects.toThrow();
  await runJsonPrompt({ ...base, fallback: {} });
  expect(mocks.chat.mock.calls.map(([request]) => request.max_tokens)).toEqual([
    first,
    second,
    first,
    second,
  ]);
});
