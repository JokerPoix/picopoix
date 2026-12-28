import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Site } from "../components/Site";
import stylesheet from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: stylesheet },
      { rel: "icon", href: "/pico.svg?v=2", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Root,
  component: Outlet,
  notFoundComponent: () => <Site missing />,
});

function Root({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.resolvedLocation?.pathname });
  const previous = useRef(path);
  useEffect(() => {
    if (previous.current && previous.current !== path) {
      const target = document.getElementById(window.location.hash.slice(1));
      (target ?? document.getElementById("contenu"))?.focus({ preventScroll: true });
    }
    previous.current = path;
  }, [path]);
  const [client] = useState(() => new QueryClient());
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
        <Scripts />
      </body>
    </html>
  );
}
