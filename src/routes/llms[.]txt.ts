import { createFileRoute } from "@tanstack/react-router";
import raw from "@/content/llms.txt?raw";
import { IQ_PRODUCTS } from "@/lib/iq-catalog";
import { ACCESS_OFF, llmsText } from "@/lib/access-wording";

// /llms.txt: the stored file, with the trial lines following the live access modes.
// With free score switched off the stored file is served unchanged.
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        let view = ACCESS_OFF;
        try {
          const { getAccessConfig } = await import("@/lib/hub/access.server");
          view = await getAccessConfig();
        } catch { /* stored file */ }
        const names = Object.fromEntries(IQ_PRODUCTS.map((p) => [p.key, p.name]));
        return new Response(llmsText(raw, view, names), {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" },
        });
      },
    },
  },
});
