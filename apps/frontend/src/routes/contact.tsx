import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ContactForm, type Envelope } from "../components/ContactForm";
import { Site } from "../components/Site";
import { WinkingHead } from "../components/WinkingHead";
import stylesheet from "../contact.css?url";
import { type Service, services } from "../solutions";

type Search = { service?: Service["id"] | "autre" };
export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const service =
      search.service === "autre" ? "autre" : services.find(({ id }) => id === search.service)?.id;
    return { service };
  },
  head: () => ({
    meta: [
      { title: "Contact | PicoPoix à Montpellier" },
      {
        name: "description",
        content:
          "Parlons de votre projet informatique à Montpellier ou à distance. Contactez PicoPoix pour vos équipements, votre site ou vos automatisations.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://picopoix.fr/contact" },
      { rel: "stylesheet", href: stylesheet },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [envelope, setEnvelope] = useState<Envelope | null>(null);
  const { service = "" } = Route.useSearch();
  return (
    <Site>
      {(paused, privacy) => (
        <div className="contact">
          <div className="contact-lead">
            <div>
              <p className="tag">Contact</p>
              <h1>
                Parlons de
                <br />
                <em>votre projet.</em>
              </h1>
              <p>
                Un ordinateur qui fatigue, une tâche à automatiser ou une idée de site ?
                Racontez-nous ce qui vous amène.
              </p>
              <a href="mailto:contact@picopoix.fr">
                <svg
                  width="22"
                  height="22"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <rect x="2" y="5" width="20" height="14" rx="3" />
                  <path d="M3 6l9 7 9-7" />
                </svg>
                contact@picopoix.fr
              </a>
            </div>
            <div className="contact-scene">
              <svg className="contact-art" viewBox="0 0 420 268" aria-hidden="true">
                <defs>
                  <pattern id="contact-dots" width="9" height="9" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1" fill="#ffedd5" opacity=".45" />
                  </pattern>
                  <path id="contact-star" d="M0 -12Q1 -1 12 0Q1 1 0 12Q-1 1 -12 0Q-1 -1 0 -12" />
                </defs>
                <path d="M7 67h73v40H7zM327 194h73v40h-73z" fill="url(#contact-dots)" />
                <ellipse
                  cx="204"
                  cy="149"
                  rx="199"
                  ry="56"
                  transform="rotate(-16 204 149)"
                  fill="none"
                  stroke="#ffedd5"
                  opacity=".65"
                />
                <path
                  d="M16 170C46 279 325 14 390 121"
                  fill="none"
                  stroke="#ffedd5"
                  strokeDasharray="2 6"
                  opacity=".6"
                />
                <g fill="#ffbf14">
                  <use href="#contact-star" x="85" y="48" />
                  <use href="#contact-star" x="355" y="157" />
                  <circle cx="58" cy="163" r="6" />
                </g>
                <use href="#contact-star" x="322" y="38" fill="#ffedd5" />
                {envelope && !paused ? (
                  <g transform="translate(204 149) rotate(-16)" className="mail-flight">
                    <g className="mail-orbit">
                      <g className="mail-launch">
                        <image
                          href={envelope.url}
                          className={envelope.opening ? "mail-opening" : undefined}
                          x="-128"
                          y="-147"
                          width="256"
                          height="270"
                          transform="rotate(16)"
                        />
                      </g>
                    </g>
                  </g>
                ) : (
                  <g
                    transform="rotate(-7 200 160)"
                    stroke="#0e0e0f"
                    strokeLinejoin="round"
                    strokeWidth="4"
                  >
                    <path d="M96 131L190 61Q202 51 214 61L305 131V237H96Z" fill="#ffbf14" />
                    <path d="M108 137L201 74 296 137 210 210Z" fill="#d88b06" />
                    <g transform="rotate(13 200 110) translate(199 103)">
                      <WinkingHead paused={paused} />
                    </g>
                    <path
                      d="M96 131L200 198 305 131V231Q305 241 293 241H108Q96 241 96 231Z"
                      fill="#ffbf14"
                    />
                    <path d="M97 236L187 177Q200 168 213 177L304 236" fill="#ffcb39" />
                    <path
                      d="M199 215Q177 201 187 193Q194 188 199 196Q207 186 213 194Q220 202 199 215Z"
                      fill="#0e0e0f"
                      stroke="none"
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>
          <ContactForm
            key={service}
            service={service}
            privacy={privacy}
            fly={paused ? undefined : setEnvelope}
          />
        </div>
      )}
    </Site>
  );
}
