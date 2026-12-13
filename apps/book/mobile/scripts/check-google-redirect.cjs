/* global __dirname */
const fs = require("node:fs");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");

const envFile = path.join(__dirname, "..", ".env");
const env = Object.fromEntries(
  fs.readFileSync(envFile, "utf8").split(/\r?\n/)
    .filter((line) => /^EXPO_PUBLIC_[A-Z_]+=/.test(line))
    .map((line) => {
      const separator = line.indexOf("=");
      return [line.slice(0, separator), line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, "")];
    }),
);

async function main() {
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Missing public Supabase configuration in .env");
  const client = createClient(url, key, { auth: { flowType: "pkce", detectSessionInUrl: false } });
  const redirect = "uxonicbooks://auth/callback";
  const response = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirect, skipBrowserRedirect: true },
  });
  if (response.error || !response.data.url) throw response.error || new Error("Missing OAuth URL");
  const authorize = new URL(response.data.url);
  console.log(`Supabase host: ${authorize.host}`);
  console.log(`App redirect sent: ${authorize.searchParams.get("redirect_to")}`);
  if (authorize.searchParams.get("redirect_to") !== redirect) process.exitCode = 1;
}

void main().catch((error) => { console.error(error.message); process.exitCode = 1; });
