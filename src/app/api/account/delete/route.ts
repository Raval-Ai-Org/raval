import { z } from "zod";
import { defineRoute } from "@/server/route";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** What deleting the account would remove. Reads only. */
export const GET = defineRoute({
  name: "account.delete.preview",
  auth: "user",
  rateLimit: "billing-read",
  handler: async ({ userId }) => {
    const { previewAccountDeletion } = await import("@/server/account/delete.server");
    return previewAccountDeletion(userId);
  },
});

export const POST = defineRoute({
  name: "account.delete",
  auth: "user",
  rateLimit: "account-delete",
  body: z.object({
    confirmation: z.string().max(20),
    /** Apple's one-time code, sent by the iPhone app for an account made with Apple. */
    appleCode: z.string().max(2000).optional(),
  }),
  handler: async ({ userId, body }) => {
    const { deleteAccount } = await import("@/server/account/delete.server");
    return deleteAccount({ userId, confirmation: body.confirmation, appleCode: body.appleCode });
  },
});
