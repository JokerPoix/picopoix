import { createFileRoute } from "@tanstack/react-router";
import { Site, introduction } from "../components/Site";
import { welcomeScript } from "../components/Welcome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PicoPoix — Vos solutions digitales" },
      { name: "description", content: introduction },
    ],
  }),
  scripts: () => [{ children: welcomeScript }],
  component: () => <Site />,
});
