import { cp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "site");
const output = join(root, "dist");

function env(...names) {
  return names.map(name => process.env[name]?.trim()).find(Boolean) ?? "";
}

function isPublicKey(key) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;

  const segments = key.split(".");
  if (segments.length !== 3 || !segments.every(segment => /^[\w-]+$/.test(segment))) return false;
  try {
    return JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8")).role === "anon";
  } catch {
    return false;
  }
}

const supabaseUrl = env("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
const supabasePublishableKey = env(
  "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY",
);

if (Boolean(supabaseUrl) !== Boolean(supabasePublishableKey)) {
  throw new Error("Isi SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY di environment Vercel yang sama.");
}
if (supabaseUrl) {
  const url = URL.canParse(supabaseUrl) && new URL(supabaseUrl);
  if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("SUPABASE_URL harus berisi Project URL Supabase.");
  }
  if (!isPublicKey(supabasePublishableKey)) {
    throw new Error("Gunakan publishable key atau legacy anon key untuk konfigurasi browser.");
  }
}

// dist hanya berisi hasil build. Salin ulang supaya file lama tidak ikut terbit.
await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true });

if (supabaseUrl) {
  const config = JSON.stringify({ supabaseUrl, supabasePublishableKey }, null, 2);
  await writeFile(join(output, "config.js"), `window.kangOcitConfig = ${config};\n`);
  console.log("Konfigurasi publik Supabase dibuat dari environment build.");
} else {
  console.warn("Environment Supabase belum disetel. Build memakai konfigurasi lokal.");
}
