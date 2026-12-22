// The one place the console asks for a fresh code: the change is sent once more
// only after a code was accepted, and never by itself.

import { beforeEach, describe, expect, it, vi } from "vitest";

const authedFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/authed-fetch", () => ({ authedFetch }));

import { adminApi } from "./api";
import { answerStepUp, onSessionEnded, registerStepUpHost } from "./step-up";

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const needsCode = () => reply(403, { error: "Confirm it's you.", code: "reauth_required" });
const change = () => adminApi("/api/admin/users/suspend", { method: "POST", body: { id: "u1" } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("a change that needs a fresh code", () => {
  beforeEach(() => authedFetch.mockReset());

  it("is sent once more, unchanged, after the code is accepted", async () => {
    const leave = registerStepUpHost();
    authedFetch.mockResolvedValueOnce(needsCode()).mockResolvedValueOnce(reply(200, { ok: true }));
    const result = change();
    await settle();
    expect(authedFetch).toHaveBeenCalledTimes(1);
    answerStepUp(true);
    await expect(result).resolves.toEqual({ ok: true });
    expect(authedFetch).toHaveBeenCalledTimes(2);
    expect(authedFetch.mock.calls[1]).toEqual(authedFetch.mock.calls[0]);
    leave();
  });

  it("is not sent again when the box is closed", async () => {
    const leave = registerStepUpHost();
    authedFetch.mockResolvedValueOnce(needsCode());
    const result = change();
    const failed = expect(result).rejects.toMatchObject({ code: "reauth_closed" });
    await settle();
    answerStepUp(false);
    await failed;
    expect(authedFetch).toHaveBeenCalledTimes(1);
    leave();
  });

  it("asks once per change, even if the server refuses again", async () => {
    const leave = registerStepUpHost();
    authedFetch.mockResolvedValueOnce(needsCode()).mockResolvedValueOnce(needsCode());
    const failed = expect(change()).rejects.toMatchObject({ code: "reauth_required" });
    await settle();
    answerStepUp(true);
    await failed;
    expect(authedFetch).toHaveBeenCalledTimes(2);
    leave();
  });

  it("fails plainly when nothing on the page can show the box", async () => {
    authedFetch.mockResolvedValueOnce(needsCode());
    await expect(change()).rejects.toMatchObject({ code: "reauth_closed" });
    expect(authedFetch).toHaveBeenCalledTimes(1);
  });

  it("never asks for a code when the role simply isn't allowed", async () => {
    const leave = registerStepUpHost();
    authedFetch.mockResolvedValueOnce(reply(403, { error: "No.", code: "forbidden" }));
    await expect(change()).rejects.toMatchObject({ code: "forbidden" });
    expect(authedFetch).toHaveBeenCalledTimes(1);
    leave();
  });

  it("tells the shell to lock when the admin session is over", async () => {
    const ended = vi.fn();
    const stop = onSessionEnded(ended);
    authedFetch.mockResolvedValueOnce(reply(403, { error: "Code.", code: "mfa_required" }));
    await expect(change()).rejects.toMatchObject({ code: "mfa_required" });
    expect(ended).toHaveBeenCalledTimes(1);
    stop();
  });
});
