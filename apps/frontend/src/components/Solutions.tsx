import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { problems, type Service, services, steps } from "../solutions";
import { Friend, Tool } from "./Garden";
import { Orbit } from "./Orbit";

type Action =
  | "solutions_service_open"
  | "solutions_service_contact"
  | "solutions_problem_open"
  | "solutions_contact_click";

function track(action: Action, id = "") {
  if (
    !import.meta.env.VITE_UMAMI_WEBSITE_ID ||
    navigator.doNotTrack === "1" ||
    ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)
  )
    return;
  void fetch("/solutions/events", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "X-Solution": action, "X-Choice": id },
  }).catch(() => {});
}

function playStep(button: HTMLButtonElement) {
  if (button.disabled) return;
  button.dataset.played = "true";
  if (button.parentElement?.matches(":first-child")) {
    const img = button.querySelector("img");
    if (img) img.src = "/mascottes/PicoPoix-Eclosion.webp";
  } else {
    button.classList.add("playing");
  }
}

export function Solutions({ paused }: { paused: boolean }) {
  const method = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = method.current;
    const section = list?.closest(".method");
    if (!list || !section) return;
    const buttons = list.querySelectorAll<HTMLButtonElement>(".step-art");
    const first = buttons[0];
    if (!first) return;
    if (paused) {
      for (const button of buttons) button.classList.remove("playing");
      const img = first.querySelector("img");
      if (first.dataset.played && img && steps[0]) img.src = steps[0].image;
      return;
    }
    if (!("IntersectionObserver" in window)) return;
    const threshold = 0.4;
    const observer = new IntersectionObserver(
      (entries) => {
        // Sur écran tactile ou très court, chaque dessin démarre à son propre passage.
        const individual =
          window.matchMedia("(hover: none)").matches ||
          section.getBoundingClientRect().height * threshold > window.innerHeight;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === list) {
            list.classList.add("arrived");
            observer.unobserve(list);
            continue;
          }
          if (entry.intersectionRatio < threshold) continue;
          if (individual ? entry.target === section : entry.target !== section) continue;
          const button = entry.target === section ? first : entry.target;
          if (button instanceof HTMLButtonElement && !button.dataset.played) playStep(button);
          observer.unobserve(entry.target);
        }
      },
      { threshold: [0, threshold] },
    );
    observer.observe(list);
    observer.observe(section);
    for (const button of buttons) observer.observe(button);
    return () => observer.disconnect();
  }, [paused]);

  return (
    <>
      <section className="overview">
        <div>
          <div className="overview-title">
            <p className="overline">Les solutions PicoPoix</p>
            <h1>
              L’informatique qui <em>grandit avec vous.</em>
            </h1>
          </div>
          <p>
            Du choix de vos équipements à la création de vos outils numériques, nous vous
            accompagnons dans l’évolution de votre informatique, selon vos besoins et votre budget.
          </p>
          <div className="choices">
            <Link
              className="cta"
              to="/contact"
              search={{}}
              onClick={() => track("solutions_contact_click")}
            >
              Parlons de vos besoins ↗
            </Link>
            <a href="#prestations">Découvrir nos solutions ↓</a>
          </div>
        </div>
        <Orbit paused={paused} />
      </section>
      <Offers paused={paused} />
      <Questions />
      <section className="method">
        <h2>
          Un accompagnement <em>à chaque étape.</em>
        </h2>
        <ol ref={method}>
          {steps.map(({ title, body, image }, i) => (
            <li key={title}>
              <button
                type="button"
                className="step-art"
                style={{ "--step": i } as React.CSSProperties}
                disabled={paused}
                aria-label={`Animer la mascotte — ${title}`}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") playStep(event.currentTarget);
                }}
                onClick={(event) => playStep(event.currentTarget)}
                onAnimationEnd={(event) => {
                  if (event.animationName !== "bloom" && event.animationName !== "beat")
                    event.currentTarget.classList.remove("playing");
                }}
              >
                <img src={image} alt="" width={512} height={512} loading="lazy" />
              </button>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <Closing paused={paused} />
    </>
  );
}

function Closing({ paused }: { paused: boolean }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"idle" | "loading" | "playing" | "failed">("idle");
  const art = useRef<HTMLDivElement>(null);

  function start(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (phase === "idle") track("solutions_contact_click");
    if (paused) return;
    event.preventDefault();
    if (phase !== "idle") return;
    art.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    setPhase("loading");
  }

  useEffect(() => {
    if (phase === "idle") return;
    const contact = () => void navigate({ to: "/contact", search: {} });
    if (paused || phase === "failed") return contact();
    // Les 137 images de PicoPoix-transparent.gif durent 5,17 s. Limiter aussi l'attente réseau.
    const timer = window.setTimeout(contact, phase === "playing" ? 5170 : 8000);
    return () => window.clearTimeout(timer);
  }, [phase, paused, navigate]);

  return (
    <section className="closing">
      <div>
        <h2>
          Faisons germer <em>votre projet.</em>
        </h2>
        <p>
          Une difficulté informatique, une idée ou simplement besoin d’un avis ? Échangeons sur vos
          besoins.
        </p>
        <Link
          className="cta"
          to="/contact"
          search={{}}
          onClick={start}
          aria-busy={phase !== "idle"}
        >
          Parlons de votre projet ↗
        </Link>
      </div>
      <div ref={art} className="project-soil" aria-hidden="true">
        <img
          width="560"
          height="320"
          alt=""
          src="/mascottes/terre.gif"
          hidden={phase === "playing"}
        />
        {phase !== "idle" && !paused && (
          <img
            width="560"
            height="320"
            alt=""
            src="/mascottes/PicoPoix-transparent.gif"
            onLoad={() => setPhase("playing")}
            onError={() => setPhase("failed")}
          />
        )}
      </div>
    </section>
  );
}

function Offers({ paused }: { paused: boolean }) {
  const hash = useLocation({ select: (l) => l.hash });
  const initialHash = useRef(hash);
  const navigate = useNavigate();
  const [desktop, setDesktop] = useState(false);
  const [selected, setSelected] = useState<Service>();
  useEffect(() => {
    const media = window.matchMedia("(min-width: 53rem)");
    const sync = () => setDesktop(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    setSelected(services.find((s) => s.id === hash));
  }, [hash]);
  useEffect(() => {
    if (!selected) return;
    const trigger = document.getElementById(selected.id);
    const detail = document.getElementById(`detail-${selected.id}`);
    trigger?.focus({ preventScroll: true });
    // Sur ordinateur, seul un lien direct doit faire défiler la page jusqu’à la fiche.
    const direct = initialHash.current === selected.id;
    initialHash.current = "";
    if (desktop) {
      if (!direct || !detail) return;
      const frame = requestAnimationFrame(() => detail.scrollIntoView({ block: "start" }));
      return () => cancelAnimationFrame(frame);
    }
    if (trigger && detail) {
      // Attendre que le navigateur restaure la position lors d’un retour dans l’historique.
      const frame = requestAnimationFrame(() => {
        const top = trigger.getBoundingClientRect().top;
        const bottom = detail.getBoundingClientRect().bottom;
        const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        // Si la fiche est trop haute, garder la commande de fermeture en vue.
        const limit = top - Math.max(0, header) - 8;
        const delta = Math.min(limit, Math.max(0, bottom - window.innerHeight + 8));
        if (delta) window.scrollBy({ top: delta, behavior: paused ? "instant" : "smooth" });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [selected, desktop, paused]);

  function close() {
    if (selected) document.getElementById(selected.id)?.focus({ preventScroll: true });
    toggle("");
  }
  function handleEscape(event: React.KeyboardEvent) {
    if (selected && event.key === "Escape") close();
  }
  function toggle(id: Service["id"] | "") {
    if (id) track("solutions_service_open", id);
    void navigate({ to: "/solutions", hash: id, resetScroll: false, hashScrollIntoView: false });
  }
  return (
    <section className="offers">
      <h2 id="prestations" tabIndex={-1}>
        De quoi avez-vous <em>besoin ?</em>
      </h2>
      <p>
        PicoPoix accompagne les TPE, PME, indépendants et professions libérales à Montpellier et
        dans l’Hérault.
      </p>
      <div className="offer-grid">
        {services.map((service) => {
          const { id, title, headline, description, example, details } = service;
          const open = selected === service;
          const list = (
            <ul>
              {details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          );
          return (
            <Fragment key={id}>
              <article className="card offer">
                <div className="offer-art">
                  <Tool id={id} />
                </div>
                <h3>{title}</h3>
                <p id={`summary-${id}`}>{description}</p>
                <button
                  id={id}
                  type="button"
                  aria-expanded={open}
                  aria-controls={`detail-${id}`}
                  aria-label={`${open ? "Refermer" : "Afficher"} les détails — ${title}`}
                  aria-describedby={`summary-${id}`}
                  onKeyDown={handleEscape}
                  onClick={() => toggle(open ? "" : id)}
                >
                  <span aria-hidden="true">{open ? "−" : "+"}</span>
                </button>
              </article>
              <section
                className="details"
                id={`detail-${id}`}
                hidden={!open}
                aria-labelledby={`title-${id}`}
              >
                {desktop && (
                  <button
                    type="button"
                    className="close"
                    aria-label="Fermer la fiche"
                    onClick={close}
                    onKeyDown={handleEscape}
                  >
                    ×
                  </button>
                )}
                <div>
                  <p className="overline" id={`title-${id}`}>
                    {title}
                  </p>
                  <h3>{headline}</h3>
                  {desktop && <p>{description}</p>}
                  <p>{example}</p>
                </div>
                {desktop ? (
                  list
                ) : (
                  <details key={open ? "open" : "closed"}>
                    <summary>Exemples d’intervention</summary>
                    {list}
                  </details>
                )}
                <Link
                  className="cta"
                  to="/contact"
                  search={{ service: id }}
                  onKeyDown={handleEscape}
                  onClick={() => track("solutions_service_contact", id)}
                >
                  {service.contact} ↗
                </Link>
              </section>
            </Fragment>
          );
        })}
        {desktop && !selected && (
          <>
            <img
              className="offer-mascot"
              src="/mascottes/lecture.png"
              alt=""
              width="1105"
              height="1424"
              loading="lazy"
            />
            <svg aria-hidden="true" viewBox="0 0 1105 1424">
              <path
                d="M732 485 C809 515 827 629 770 685 M747 515 C783 548 797 615 771 656"
                fill="none"
                stroke="white"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </>
        )}
      </div>
    </section>
  );
}

function Questions() {
  const [current, setCurrent] = useState<(typeof problems)[number]>();
  return (
    <section className="questions">
      <div>
        <h2>
          Vous vous <em>reconnaissez ?</em>
        </h2>
        <div className="scene">
          <Friend wink={!!current} />
          <Tool key={current?.id} id={current?.service ?? "audit"} />
        </div>
      </div>
      <div>
        {problems.map((problem) => {
          const { id, question, answer, service } = problem;
          const open = problem === current;
          return (
            <div className="question" key={id}>
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={id}
                  onClick={() => {
                    if (!open) track("solutions_problem_open", id);
                    setCurrent(open ? undefined : problem);
                  }}
                >
                  {question}
                  <span aria-hidden="true">{open ? "−" : "+"}</span>
                </button>
              </h3>
              <div id={id} hidden={!open}>
                <p>{answer}</p>
                <Link
                  to="/contact"
                  search={{ service }}
                  onClick={() => track("solutions_service_contact", service)}
                >
                  {services.find((s) => s.id === service)?.contact} ↗
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
