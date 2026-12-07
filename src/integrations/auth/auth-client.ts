// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";

// Separate auth-only client with native session management.
// The main supabase client (client.ts) runs in accessToken mode and cannot
// manage its own session, so this client handles OAuth flows and storage.
function createAuthOnlyClient() {
  const url = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";
  const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ?? "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

let _authClient: ReturnType<typeof createAuthOnlyClient> | undefined;
function getAuth() {
  if (_authClient === undefined) _authClient = createAuthOnlyClient();
  return _authClient;
}

type UserShape = { id: string; email?: string | null; name?: string | null };
type SessionData = { user: UserShape } | null;

function mapUser(u: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): UserShape {
  return {
    id: u.id,
    email: u.email ?? null,
    name: (u.user_metadata?.["full_name"] ??
      u.user_metadata?.["name"] ??
      null) as string | null,
  };
}

function useSession() {
  const [data, setData] = useState<SessionData | undefined>(undefined);

  useEffect(() => {
    const a = getAuth();
    if (!a) { setData(null); return; }

    a.auth.getSession().then(({ data: { session } }) => {
      setData(session ? { user: mapUser(session.user) } : null);
    });

    const { data: { subscription } } = a.auth.onAuthStateChange((_, session) => {
      setData(session ? { user: mapUser(session.user) } : null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { data };
}

export const authClient = {
  useSession,

  async getSession() {
    const a = getAuth();
    if (!a) return { data: null, error: null };
    const { data: { session }, error } = await a.auth.getSession();
    if (error || !session) return { data: null, error: error ?? null };
    return { data: { user: mapUser(session.user) }, error: null };
  },

  accessTokenProvider(_opts: { audience: string }) {
    return {
      async get() {
        const a = getAuth();
        if (!a) return null;
        const { data: { session } } = await a.auth.getSession();
        return session?.access_token ?? null;
      },
    };
  },

  async signIn({
    callbackURL,
  }: { callbackURL?: string; errorCallbackURL?: string; locale?: string } = {}) {
    const a = getAuth();
    if (!a) return { error: new Error("Supabase not configured") };
    const redirectTo =
      callbackURL && typeof window !== "undefined"
        ? `${window.location.origin}${callbackURL}`
        : undefined;
    const opts = redirectTo ? { redirectTo } : {};
    const { error } = await a.auth.signInWithOAuth({ provider: "google", options: opts });
    if (error) return { error };
    return {};
  },

  async signUp(
    opts: { callbackURL?: string; errorCallbackURL?: string; locale?: string } = {},
  ) {
    return authClient.signIn(opts);
  },

  async signOut({ callbackURL }: { callbackURL?: string } = {}) {
    const a = getAuth();
    const { error } = a ? await a.auth.signOut() : { error: null };
    if (error) return { error };
    if (callbackURL && typeof window !== "undefined")
      window.location.href = callbackURL;
    return {};
  },

  async openAccount(_opts: { locale?: string } = {}) {
    return {};
  },

  // Stub — Lovable's OIDC callback route. Not used with Supabase OAuth.
  routes() {
    const redirect = async () =>
      new Response(null, { status: 302, headers: { Location: "/" } });
    return { server: { handlers: { GET: redirect, POST: redirect } } };
  },

  async getClientSession(_opts: { request: Request }) {
    return null;
  },
};

export type AuthClient = typeof authClient;
