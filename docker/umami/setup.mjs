// Première installation uniquement. Les secrets ne sont jamais affichés.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const secret = () => randomBytes(32).toString("hex");
const save = (name, value) =>
  writeFileSync(`.local/${name}`, `${value}\n`, { flag: "wx", mode: 0o600 });

function init() {
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  if (existsSync(".local/db.env") || existsSync(".local/umami.env")) {
    throw new Error("Configuration existante. Les secrets ne seront pas remplacés.");
  }
  const password = secret();
  save("db.env", `POSTGRES_PASSWORD=${password}`);
  save("umami.env", [
    `DATABASE_URL=postgresql://umami:${password}@umami-db:5432/umami`,
    `APP_SECRET=${secret()}`,
    `TWO_FACTOR_ENCRYPTION_KEY=${secret()}`,
  ].join("\n"));
  save("admin-password.txt", randomBytes(24).toString("base64url"));
}

async function post(path, body, token) {
  const response = await fetch(`http://umami:3000/api/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Umami ${path} — HTTP ${response.status}`);
  return response.json();
}

async function provision() {
  if (existsSync(".local/site.env")) throw new Error("Site déjà configuré.");
  const password = readFileSync(".local/admin-password.txt", "utf8").trim();
  if (!existsSync(".local/initialized")) {
    // Uniquement au premier démarrage d’une base Umami neuve.
    const login = await post("auth/login", { username: "admin", password: "umami" });
    if (!login.user?.passwordChangeRequired) throw new Error("Base déjà configurée.");
    await post("me/password", { currentPassword: "umami", newPassword: password }, login.token);
    save("initialized", "ok");
  }

  const { token } = await post("auth/login", { username: "admin", password });
  const site = await post("websites", {
    name: "PicoPoix",
    domain: process.env.UMAMI_DOMAIN ?? "picopoix.localhost",
  }, token);
  if (!/^[a-f0-9-]{36}$/i.test(site.id)) throw new Error("Identifiant de site absent.");
  save("site.env", [
    `VITE_UMAMI_URL=${process.env.UMAMI_URL ?? "http://127.0.0.1:3001"}`,
    `VITE_UMAMI_WEBSITE_ID=${site.id}`,
  ].join("\n"));
  console.log("Site créé. Conserver le mot de passe initial dans un gestionnaire de mots de passe.");
}

switch (process.argv[2]) {
  case "init": init(); break;
  case "provision": await provision(); break;
  default: throw new Error("Commande attendue : init ou provision.");
}
