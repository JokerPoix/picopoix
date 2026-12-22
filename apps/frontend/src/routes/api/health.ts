import { createFileRoute } from "@tanstack/react-router";
import { checkBackend } from "../../lib/health.server";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () => checkBackend(),
    },
  },
});
