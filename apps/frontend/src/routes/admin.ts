import { createFileRoute } from "@tanstack/react-router";
import { analyticsOrigin } from "../lib/analytics";

export const Route = createFileRoute("/admin")({
  server: {
    handlers: {
      GET: () => {
        const origin = analyticsOrigin(import.meta.env.VITE_UMAMI_URL);
        const headers = {
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Robots-Tag": "noindex, nofollow",
        };
        return origin
          ? new Response(null, { status: 302, headers: { ...headers, Location: origin } })
          : new Response("Backoffice non configuré.", { status: 503, headers });
      },
    },
  },
});
