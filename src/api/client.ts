const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
export const SESSION_EXPIRED_EVENT = "touringgo:session-expired";

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;

  const requestInit: RequestInit = {
    ...init,
    credentials: "include",
  };

  let response: Response;

  try {
    response = await fetch(url, requestInit);

    // Si venció el Access Token, intentamos renovarlo.
    if (response.status === 401 && shouldAttemptRefresh(path)) {
      const refreshed = await refreshSession();

      if (refreshed) {
        // Reintentamos la petición original con las nuevas cookies.
        response = await fetch(url, requestInit);

        // Si sigue devolviendo 401, la sesión no es válida.
        if (response.status === 401) {
          notifySessionExpired();
        }
      } else {
        notifySessionExpired();
      }
    }
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor.");
  }

  if (!response.ok) {
    let message = `Error ${response.status}`;

    try {
      const body = (await response.json()) as {
        mensaje?: string;
        message?: string;
        detail?: string;
      };

      message = body?.mensaje ?? body?.message ?? body?.detail ?? message;
    } catch {
      message = `Error ${response.status}`;
    }

    const retryAfterHeader = response.headers.get("Retry-After");

    const retryAfterSeconds = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10)
      : undefined;

    throw new ApiError(
      response.status,
      message,
      Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

let refreshPromise: Promise<boolean> | null = null;

function notifySessionExpired() {
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

async function refreshSession(): Promise<boolean> {
  // Si ya hay una renovación en curso, reutilizamos su resultado.
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/usuarios/auth/refresh`,
          {
            method: "POST",
            credentials: "include",
          }
        );

        return response.ok;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function shouldAttemptRefresh(path: string): boolean {
  const excludedPaths = [
    "/usuarios/auth/refresh",
    "/usuarios/auth/logout",
    "/usuarios/auth/google",
  ];

  return !excludedPaths.some((excluded) => path.startsWith(excluded));
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string) =>
    request<T>(path, {
      method: "DELETE",
    }),
};
