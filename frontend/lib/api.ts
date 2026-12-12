import { createBrowserClient } from "@supabase/ssr";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
// A free Render instance sleeps when idle and can take a minute to resume.
const REQUEST_TIMEOUT_MS = 90_000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);
// While a sleeping instance boots, Render answers 502 for a few seconds. Space
// the retries out so a cold start of roughly a minute can complete unnoticed.
const RETRY_DELAYS_MS = [3_000, 6_000, 12_000, 15_000, 15_000, 15_000];
const STARTING_MESSAGE =
  "The workspace service is waking up. Please try again in a moment.";
const timeoutMessage =
  "The workspace service is still starting. Please try again in a moment.";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function getWithRetry(url: string, init: RequestInit) {
  const deadline = Date.now() + REQUEST_TIMEOUT_MS;
  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw Error(timeoutMessage);
    let response: Response | undefined;
    try {
      response = await fetch(url, { ...init, signal: AbortSignal.timeout(remaining) });
      if (!RETRYABLE_STATUSES.has(response.status)) return response;
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError")
        throw Error(timeoutMessage);
    }
    const delay = RETRY_DELAYS_MS[attempt];
    if (delay === undefined || Date.now() + delay >= deadline) {
      if (response) return response;
      throw Error(STARTING_MESSAGE);
    }
    await sleep(delay);
  }
}
async function send(url: string, init: RequestInit) {
  try {
    return await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw Error(
      error instanceof DOMException && error.name === "TimeoutError"
        ? timeoutMessage
        : STARTING_MESSAGE,
    );
  }
}
export function auth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error("Workspace authentication is not configured.");
  return createBrowserClient(url, key, { auth: { detectSessionInUrl: false } });
}
export async function warmApi() {
  // Start waking the API before the user submits, so the cold start overlaps
  // with typing instead of blocking the sign-in button.
  try {
    await fetch(new URL("/health", API_BASE).toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // Best effort: the real request still runs and reports its own error.
  }
}
export async function api(path: string, method = "GET", body?: unknown) {
  const {
    data: { session },
  } = await auth().auth.getSession();
  if (!session) throw Error("Sign in required.");
  const multipart = body instanceof FormData;
  const init: RequestInit = {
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
  };
  // Only reads are retried: replaying a write could duplicate an approval or a
  // trade if the first attempt reached the API but its response was lost.
  const res =
    method === "GET"
      ? await getWithRetry(API_BASE + path, init)
      : await send(API_BASE + path, init);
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
export function iamQuery(
  q: string,
  offset: number,
  filters: {
    department: string;
    designation: string;
    employment: string;
    access: string;
  },
) {
  return (
    "/iam?" +
    new URLSearchParams({
      q,
      offset: String(offset),
      ...filters,
    }).toString()
  );
}

export async function publicAuth(action: "login" | "recover" | "accept-invite", body: object) {
  const response = await send(API_BASE + "/auth/" + action, {method:"POST", cache:"no-store", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
  if (response.status === 422 || response.status === 503) {
    const data = await response.json().catch(()=>({}));
    if (typeof data.detail === "string") throw Error(data.detail);
  }
  if (!response.ok) throw Error(response.status === 429 ? "Too many attempts. Wait a minute and try again." : "Unable to continue. Check your credentials and try again.");
  return response.json();
}
