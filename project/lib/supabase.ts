import dns from "node:dns";
import net from "node:net";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type StorageMode = "supabase" | "local";

let cachedClient: { url: string; key: string; client: SupabaseClient } | null = null;
let ipv4Configured = false;

function ensureIpv4First(): void {
  if (ipv4Configured) return;
  ipv4Configured = true;
  // Avoid Node/undici connect timeouts when DNS returns NAT64 IPv6 alongside IPv4.
  dns.setDefaultResultOrder?.("ipv4first");
  net.setDefaultAutoSelectFamily?.(false);
}

function readSupabaseConfig(): { url: string; key: string } | null {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !key) return null;
  return { url, key };
}

/** Returns true when server-only Supabase URL and secret/service key are configured. */
export function isSupabaseConfigured(): boolean {
  return readSupabaseConfig() !== null;
}

export function getStorageMode(): StorageMode {
  return isSupabaseConfigured() ? "supabase" : "local";
}

/** Returns a cached server-only Supabase admin client, or null when unconfigured. */
export function getSupabaseAdmin(): SupabaseClient | null {
  const config = readSupabaseConfig();
  if (!config) return null;

  if (
    cachedClient &&
    cachedClient.url === config.url &&
    cachedClient.key === config.key
  ) {
    return cachedClient.client;
  }

  ensureIpv4First();
  const client = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  cachedClient = { url: config.url, key: config.key, client };
  return client;
}
