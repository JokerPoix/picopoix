import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";
import { getAnalyticsConfig } from "./lib/analytics";
import { createViewCounter, isHomeView, solutionEvent } from "./lib/views.server";

const render = createStartHandler(defaultStreamHandler);
const views = createViewCounter(
  process.env.UMAMI_DISABLED === "1"
    ? null
    : getAnalyticsConfig(import.meta.env.VITE_UMAMI_URL, import.meta.env.VITE_UMAMI_WEBSITE_ID),
);

export default createServerEntry({
  async fetch(request, options) {
    if (request.method === "POST" && new URL(request.url).pathname === "/solutions/events") {
      const event = solutionEvent(request.headers);
      if (event) views.count(event);
      return new Response(null, { status: 204 });
    }
    const response = await render(request, options);
    if (isHomeView(request, response)) views.count();
    return response;
  },
});
