import { createFileRoute } from "@tanstack/react-router";
import { Site, introduction } from "../components/Site";
import { welcomeScript } from "../components/Welcome";

if (
  import.meta.env.DEV &&
  typeof window !== "undefined" &&
  new URLSearchParams(location.search).has("grille")
) {
  void import("../proportions.dev.css");
}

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
