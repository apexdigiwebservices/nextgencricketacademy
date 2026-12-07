// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createClient } from "@supabase/supabase-js";

function extractToken(request: Request): string | null {
  const h = request.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) return null;
  const t = h.slice(7);
  return t.split(".").length === 3 ? t : null;
}

function adminClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"]!;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

class SupabaseAuthServer {
  async getSession({ request }: { request: Request }) {
    const token = extractToken(request);
    if (!token) return null;
    const { data, error } = await adminClient().auth.getUser(token);
    if (error || !data.user) return null;
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        name: (data.user.user_metadata?.["full_name"] ??
          data.user.user_metadata?.["name"] ??
          null) as string | null,
      },
    };
  }

  accessTokenProvider(_opts: { audience: string }) {
    return {
      async get({ request }: { request: Request }) {
        return extractToken(request);
      },
    };
  }

  async getClientSession(_opts: { request: Request }) {
    return null;
  }
}

let instance: SupabaseAuthServer | null = null;

export function getAuth(): SupabaseAuthServer {
  if (!instance) instance = new SupabaseAuthServer();
  return instance;
}
