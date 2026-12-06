/* Typed JSON calls to the Worker on the same origin. Errors carry the API's message and the field to highlight. */
import type { ApiErrorBody } from "../../../shared/api.ts";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly field?: string;
  readonly code?: string;
  constructor(status: number, message: string, field?: string, code?: string) {
    super(message);
    this.status = status;
    this.field = field;
    this.code = code;
  }
}

/** Fired when a save (anything but a read) fails, so the toast can show it wherever the form is scrolled to. */
export const API_ERROR_EVENT = "gymdesk:api-error";
/** Background calls that fail quietly: nobody pressed a button for them. */
const QUIET_PATHS = ["/auth/push/"];

/** Shows a message as an error toast, for a form that rejects its own input before anything is sent. */
export function announceError(message: string): void {
  window.dispatchEvent(new CustomEvent<string>(API_ERROR_EVENT, { detail: message }));
}

function reportFailure(method: string, path: string, message: string) {
  if (method === "GET" || QUIET_PATHS.some((p) => path.startsWith(p))) return;
  announceError(message);
}

const OFFLINE_MESSAGE = "You seem to be offline. Check your internet and try again.";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    reportFailure(method, path, OFFLINE_MESSAGE);
    throw new ApiRequestError(0, OFFLINE_MESSAGE);
  }
  const data = (await res.json().catch(() => null)) as (T & ApiErrorBody) | null;
  if (!res.ok) {
    const message = data?.error ?? "Something went wrong. Please try again.";
    reportFailure(method, path, message);
    throw new ApiRequestError(res.status, message, data?.field, data?.code);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T = { ok: true }>(path: string, body: unknown = {}) => request<T>("POST", path, body),
  patch: <T = { ok: true }>(path: string, body: unknown) => request<T>("PATCH", path, body),
};

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export function errorField(err: unknown): string | undefined {
  return err instanceof ApiRequestError ? err.field : undefined;
}
