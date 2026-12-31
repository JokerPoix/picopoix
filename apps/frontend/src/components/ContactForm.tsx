import { type FormEvent, useEffect, useRef, useState } from "react";
import { contactReasons } from "../catalog";

const sendError =
  "Envoi non confirmé. Votre saisie est conservée. Réessayez ou écrivez à contact@picopoix.fr.";

const errors = {
  service: "Choisissez le motif de votre demande.",
  name: "Indiquez un nom de 100 caractères maximum.",
  email: "Saisissez une adresse e-mail valide, par exemple vous@entreprise.fr.",
  message: "Décrivez votre besoin en 1 à 1 000 caractères.",
};
type Field = keyof typeof errors;
const fields = Object.keys(errors) as Field[];

export type Envelope = { url: string; opening: boolean };

async function loadGif(name: string) {
  try {
    const response = await fetch(`/mascottes/${name}.gif`, { signal: AbortSignal.timeout(4000) });
    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
}

type Props = {
  service: string;
  fly?: (envelope: Envelope | null) => void;
};

export function ContactForm({ service, fly }: Props) {
  const [invalid, setInvalid] = useState<Field[]>([]);
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const focusAfterSubmit = useRef<HTMLElement | null>(null);

  // Après une erreur serveur, attendre que React réactive les champs avant de déplacer le focus.
  useEffect(() => {
    if (pending || !invalid.length) return;
    focusAfterSubmit.current?.focus();
    focusAfterSubmit.current = null;
  }, [invalid, pending]);

  useEffect(() => () => fly?.(null), [fly]);

  function attrs(field: Field) {
    return {
      id: field,
      name: field,
      "aria-invalid": invalid.includes(field) || undefined,
      "aria-describedby": field === "message" ? "message-error counter" : `${field}-error`,
    };
  }
  function error(field: Field) {
    return (
      <span className="field-error" id={`${field}-error`}>
        {invalid.includes(field) && errors[field]}
      </span>
    );
  }
  async function animate(form: HTMLFormElement, request: Promise<Response | null>) {
    if (!fly) return;
    const closing = await loadGif("enveloppe");
    if (!closing || !form.isConnected) return;
    let url = URL.createObjectURL(closing);
    try {
      fly({ url, opening: false });
      const [opening] = await Promise.all([
        loadGif("ouverture"),
        request,
        new Promise((resolve) => setTimeout(resolve, 2300)),
      ]);
      const scene = form.closest(".contact");
      const orbit = scene?.querySelector(".mail-orbit")?.getAnimations()[0];
      const launch = scene?.querySelector(".mail-launch")?.getAnimations()[0];
      if (!orbit?.effect || !launch) return;

      // Terminer le tour en cours, avec au moins deux tours de 1,5 s.
      const current = orbit.effect.getComputedTiming().currentIteration ?? 0;
      orbit.effect.updateTiming({ iterations: Math.max(2, current + 1) });
      await orbit.finished;
      launch.effect?.updateTiming({ delay: 0 });
      launch.finish();
      launch.reverse();
      await launch.finished;
      if (!opening || !form.isConnected) return;
      URL.revokeObjectURL(url);
      url = URL.createObjectURL(opening);
      fly({ url, opening: true });
      await new Promise((resolve) => setTimeout(resolve, 2170));
    } catch {
      // Une animation interrompue ne change pas le résultat de l’envoi.
    } finally {
      URL.revokeObjectURL(url);
      if (form.isConnected) fly(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const bad = fields.filter((field) => {
      const input = form.elements.namedItem(field) as
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement;
      return !input.validity.valid || (field === "message" && !input.value.trim());
    });
    function showErrors(list: Field[]) {
      setInvalid(list);
      setStatus("Vérifiez les champs signalés.");
      focusAfterSubmit.current = list[0] ? form.querySelector<HTMLElement>(`#${list[0]}`) : null;
    }
    if (bad.length) {
      showErrors(bad);
      return;
    }
    sending.current = true;
    setPending(true);
    setStatus("Envoi en cours…");
    try {
      const request = fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
        credentials: "omit",
        referrerPolicy: "strict-origin",
        signal: AbortSignal.timeout(30000),
      }).catch(() => null);
      const [response] = await Promise.all([request, animate(form, request)]);
      if (!form.isConnected) return;
      if (!response) throw new Error();
      if (response.status === 422) {
        const result = await response.json();
        showErrors(fields.filter((field) => result.fields.includes(field)));
        return;
      }
      if (response.status === 429) {
        setStatus("Trop de tentatives. Réessayez dans 15 minutes ou écrivez-nous directement.");
        return;
      }
      if (!response.ok || (await response.json()).sent !== true) throw new Error();
      form.reset();
      setCount(0);
      setInvalid([]);
      setStatus("Merci, votre message a bien été envoyé.");
    } catch {
      setStatus(sendError);
    } finally {
      sending.current = false;
      setPending(false);
    }
  }
  return (
    <form
      className="request"
      noValidate
      action="/api/contact"
      method="post"
      onSubmit={submit}
      onInput={(event) => {
        const target = event.target as HTMLInputElement;
        if (target.name === "message") setCount(target.value.length);
        if (invalid.length) setInvalid(invalid.filter((id) => id !== target.name));
        setStatus("");
      }}
    >
      <div className="request-heading">
        <h2>Votre demande</h2>
        <small>* Champs obligatoires</small>
      </div>
      <fieldset disabled={pending}>
        <legend className="trap">Votre message à PicoPoix</legend>
        <label htmlFor="service">
          Motif de votre demande *
          <select {...attrs("service")} required defaultValue={service}>
            <option value="">Choisissez un motif</option>
            {contactReasons.map(({ id, title }) => (
              <option key={id} value={id}>
                {title.replace(" & ", " et ")}
              </option>
            ))}
          </select>
        </label>
        {error("service")}
        <div className="contact-row">
          <div>
            <label htmlFor="name">
              Nom et prénom
              <input
                {...attrs("name")}
                maxLength={100}
                autoComplete="name"
                placeholder="Camille Martin"
              />
            </label>
            {error("name")}
          </div>
          <div>
            <label htmlFor="email">
              Adresse e-mail *
              <input
                {...attrs("email")}
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                pattern=".+@.+[.].+"
                placeholder="vous@entreprise.fr"
              />
            </label>
            {error("email")}
          </div>
        </div>
        <label className="trap" aria-hidden="true">
          Site web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <div>
          <small id="counter">{count} / 1 000</small>
          <label htmlFor="message">
            Message *
            <textarea
              {...attrs("message")}
              required
              maxLength={1000}
              placeholder="Décrivez votre besoin…"
            />
          </label>
          {error("message")}
        </div>
      </fieldset>
      <div className="request-bottom">
        <small>Nous utilisons vos coordonnées uniquement pour vous répondre.</small>
        <button type="submit" className="send" disabled={pending}>
          Envoyer mon message
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2 9L22 2 15 22 11 13Z M11 13L22 2" />
          </svg>
        </button>
      </div>
      <p role="status" className={status === sendError ? "send-error" : undefined}>
        {status}
      </p>
    </form>
  );
}
