import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsConsent } from "../components/AnalyticsConsent";
import { isHealthy } from "../lib/health";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main>
      <section aria-labelledby="brand">
        <img src="/pico.svg" alt="" width="216" height="180" />
        <h1 id="brand">
          Pico<span>Poix</span>
        </h1>
        <p className="tagline">Prestations informatiques</p>
        <p className="notice">Notre site est en préparation.</p>
      </section>
      <footer>
        <ApiStatus />
        <AnalyticsConsent />
      </footer>
    </main>
  );
}

function ApiStatus() {
  const { isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["api", "health"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/health", { signal });
      if (!response.ok || !isHealthy(await response.json())) {
        throw new Error("API indisponible");
      }
      return true;
    },
    retry: false,
    refetchInterval: 30000,
  });

  const state = isPending ? "pending" : isError ? "offline" : "online";
  const labels = {
    pending: "Vérification de l’API…",
    offline: "API indisponible",
    online: "API en ligne",
  };
  return (
    <div className="api-status">
      <span role="status" data-state={state}>
        {labels[state]}
      </span>
      <button
        type="button"
        aria-label="Vérifier l’état de l’API"
        title="Vérifier l’état de l’API"
        disabled={isFetching}
        onClick={() => refetch()}
      >
        <svg
          aria-hidden="true"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4" />
        </svg>
      </button>
    </div>
  );
}
