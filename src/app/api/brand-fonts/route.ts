// /api/brand-fonts?workspaceId= — the brand's uploaded fonts (Round 10).
// GET lists them with signed links for the font picker's preview.
// POST (multipart "file", "family", "licensed=yes") keeps one WOFF2, WOFF,
// TTF or OTF file (2 MB at most) under the workspace's own fonts folder; the
// browser then adds the returned entry to the look's `typography.uploads`.
import { z } from "zod";
import { FONT_UPLOAD_MAX_BYTES } from "@/lib/brand-look/font-uploads";
import { HttpError } from "@/server/http-error";
import { defineRoute } from "@/server/route";
import { listFontUploads, storeFontUpload } from "@/server/fonts/uploads.server";

export const dynamic = "force-dynamic";

const query = z.object({ workspaceId: z.string().uuid() });

export const GET = defineRoute({
  name: "brand-fonts:list",
  auth: "workspace",
  query,
  workspaceId: ({ query }) => query.workspaceId,
  handler: async ({ workspaceId }) => ({ fonts: await listFontUploads(workspaceId) }),
});

export const POST = defineRoute({
  name: "brand-fonts:upload",
  auth: "workspace",
  minRole: "editor",
  query,
  workspaceId: ({ query }) => query.workspaceId,
  rateLimit: "upload",
  handler: async ({ request, workspaceId }) => {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > FONT_UPLOAD_MAX_BYTES + 64 * 1024)
      throw new HttpError(413, "Font files must be 2 MB or smaller.");
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new HttpError(400, "Send the font as multipart form data.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "No font file was attached.");
    const family = form.get("family");
    return {
      font: await storeFontUpload({
        workspaceId,
        file,
        family: typeof family === "string" ? family : null,
        licensed: form.get("licensed") === "yes",
      }),
    };
  },
});
