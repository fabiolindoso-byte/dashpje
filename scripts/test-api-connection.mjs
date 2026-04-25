import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local manually (Node --env-file flag is used via npm script, but this fallback handles direct execution)
function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), ".env.local");
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim();
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // .env.local not found — rely on environment variables already set
  }
}

loadEnv();

const url = process.env.NEW_API_URL;
const key = process.env.NEW_API_KEY;
const method = (process.env.NEW_API_METHOD || "GET").toUpperCase();
const rawBody = process.env.NEW_API_BODY;

if (!url) {
  console.error("Erro: NEW_API_URL não definida no .env.local");
  process.exit(1);
}

const headers = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

if (key) headers["Authorization"] = key;

const requestOptions = { method, headers };
if (rawBody && method !== "GET") {
  try {
    JSON.parse(rawBody);
    requestOptions.body = rawBody;
  } catch {
    console.error("Erro: NEW_API_BODY não é um JSON válido.");
    process.exit(1);
  }
}

console.log("=".repeat(60));
console.log("TESTE DE CONEXÃO COM NOVA API");
console.log("=".repeat(60));
console.log(`URL:    ${url}`);
console.log(`Método: ${method}`);
console.log(`Auth:   ${key ? "Chave presente (NEW_API_KEY)" : "Sem autenticação"}`);
if (rawBody) console.log(`Body:   ${rawBody}`);
console.log("-".repeat(60));

const start = Date.now();

try {
  const response = await fetch(url, requestOptions);
  const elapsed = Date.now() - start;

  console.log(`Status: ${response.status} ${response.statusText}`);
  console.log(`Tempo:  ${elapsed}ms`);
  console.log("-".repeat(60));

  const contentType = response.headers.get("content-type") || "";
  const relevantHeaders = ["content-type", "x-ratelimit-limit", "x-ratelimit-remaining", "x-total-count"];
  for (const h of relevantHeaders) {
    const val = response.headers.get(h);
    if (val) console.log(`Header: ${h}: ${val}`);
  }

  console.log("=".repeat(60));
  console.log("RESPOSTA COMPLETA (JSON):");
  console.log("=".repeat(60));

  let data;
  if (contentType.includes("application/json")) {
    data = await response.json();
    console.log(JSON.stringify(data, null, 2));
  } else {
    const text = await response.text();
    console.log(text);
    console.log("\n[Resposta não é JSON — exibida como texto]");
    process.exit(0);
  }

  console.log("=".repeat(60));
  console.log("ESTRUTURA DE PRIMEIRO NÍVEL:");
  console.log("=".repeat(60));

  if (typeof data === "object" && data !== null && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) {
      const type = Array.isArray(v) ? `Array[${v.length}]` : typeof v;
      const preview = type === "string" ? `"${String(v).slice(0, 60)}${v.length > 60 ? "..." : ""}"` : "";
      console.log(`  ${k}: ${type} ${preview}`);
    }
  } else if (Array.isArray(data)) {
    console.log(`  Array com ${data.length} item(s)`);
    if (data.length > 0 && typeof data[0] === "object") {
      console.log("  Chaves do primeiro item:");
      for (const [k, v] of Object.entries(data[0])) {
        const type = Array.isArray(v) ? `Array[${v.length}]` : typeof v;
        console.log(`    ${k}: ${type}`);
      }
    }
  } else {
    console.log(`  Tipo: ${typeof data}`);
  }

  console.log("=".repeat(60));
} catch (err) {
  const elapsed = Date.now() - start;
  console.error(`Erro após ${elapsed}ms: ${err.message}`);
  process.exit(1);
}
