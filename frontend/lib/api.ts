import { createBrowserClient } from "@supabase/ssr";
export function auth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error("Workspace authentication is not configured.");
  return createBrowserClient(url, key);
}
export async function api(path: string, method = "GET", body?: unknown) {
  const {
    data: { session },
  } = await auth().auth.getSession();
  if (!session) throw Error("Sign in required.");
  const multipart = body instanceof FormData;
  const res = await fetch(
    (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1") +
      path,
    {
      method,
      headers: {
        Authorization: "Bearer " + session.access_token,
        ...(body && !multipart ? { "Content-Type": "application/json" } : {}),
      },
      body: body
        ? multipart
          ? (body as FormData)
          : JSON.stringify(body)
        : undefined,
      cache: "no-store",
    },
  );
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw Error(
      typeof e.detail === "string"
        ? e.detail
        : "Request failed (" + res.status + ").",
    );
  }
  return res.json();
}
export const roles = {
  analyst: "Trade operations analyst",
  operations_manager: "Operations manager",
  administrator: "Administrator",
};
export function workspacePath(profile: {status: string; role: string | null}) {
  return profile.status === "APPROVED" && profile.role === "administrator"
    ? "/admin"
    : "/workspace";
}
