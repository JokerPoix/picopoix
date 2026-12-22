import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import start from "./dist/server/server.js";

const app = new Hono();
app.use("*", serveStatic({ root: "./dist/client" }));
app.all("*", (context) => start.fetch(context.req.raw));

const server = serve({ fetch: app.fetch, hostname: "0.0.0.0", port: 3000 });
process.once("SIGTERM", () => server.close());
