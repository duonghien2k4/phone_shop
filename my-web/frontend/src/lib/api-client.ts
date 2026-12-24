/**
 * Centralized HTTP client for the NestJS API.
 * Supports two auth layers:
 *  Admin endpoints prefer the local JWT; customer endpoints prefer the Clerk
 *  session token, with local customer auth as a fallback.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = RequestInit & {
  skipAuth?: boolean;
  skipAuthRefresh?: boolean;
  _isRetry?: boolean;
};

type ClerkTokenGetter = (options?: {
  template?: string;
  skipCache?: boolean;
}) => Promise<string | null>;

let clerkTokenGetter: ClerkTokenGetter | null = null;
let localTokenGetter: (() => string | null) | null = null;

export function setClerkTokenGetter(getter: ClerkTokenGetter | null): void {
  clerkTokenGetter = getter;
}

/** Register a synchronous getter for the local JWT access token. */
export function setLocalTokenGetter(
  getter: (() => string | null) | null,
): void {
  localTokenGetter = getter;
}

function getLocalApiAuthToken(): string | null {
  const registeredToken = localTokenGetter?.();
  if (registeredToken) return registeredToken;
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("phoneshop-access-token");
}

async function refreshLocalAccessToken(): Promise<string | null> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) return null;

  const result = (await response.json()) as {
    data?: { accessToken?: unknown };
  };
  const accessToken = result.data?.accessToken;
  if (typeof accessToken !== "string" || !accessToken) return null;

  window.localStorage.setItem("phoneshop-access-token", accessToken);
  return accessToken;
}

export async function getApiAuthTokens(preferLocal = false): Promise<string[]> {
  const localToken = getLocalApiAuthToken();
  let clerkToken: string | null = null;
  if (clerkTokenGetter) {
    try {
      clerkToken = await clerkTokenGetter();
    } catch (error) {
      if (!localToken) throw error;
    }
  }
  const tokens = preferLocal
    ? [localToken, clerkToken]
    : [clerkToken, localToken];
  return [
    ...new Set(tokens.filter((token): token is string => Boolean(token))),
  ];
}

export async function getFreshClerkAuthToken(): Promise<string | null> {
  return clerkTokenGetter ? clerkTokenGetter({ skipCache: true }) : null;
}

export async function getApiAuthToken(
  preferLocal = false,
): Promise<string | null> {
  return (await getApiAuthTokens(preferLocal))[0] ?? null;
}

export function getApiSocketOrigin(): string {
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  return new URL(API_BASE_URL, baseUrl).origin;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    skipAuth = false,
    skipAuthRefresh = false,
    _isRetry = false,
    ...fetchOptions
  } = options;
  const requiresAuth = !skipAuth || endpoint.startsWith("/admin/");
  const isAdminEndpoint =
    endpoint === "/admin" || endpoint.startsWith("/admin/");
  const prefersLocalAuth =
    isAdminEndpoint || endpoint === "/auth/profile";
  const headers: Record<string, string> = {
    ...(fetchOptions.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (requiresAuth && !headers.Authorization) {
    let token: string | null = null;

    if (prefersLocalAuth) {
      token = getLocalApiAuthToken();
      if (!token && clerkTokenGetter) {
        token = await clerkTokenGetter();
      }
    } else {
      token = clerkTokenGetter ? await clerkTokenGetter() : null;
      if (!token && localTokenGetter) {
        token = localTokenGetter();
      }
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const localToken = getLocalApiAuthToken();
  const usedLocalToken =
    Boolean(localToken) && headers.Authorization === `Bearer ${localToken}`;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    requiresAuth &&
    usedLocalToken &&
    !skipAuthRefresh &&
    !_isRetry
  ) {
    try {
      const freshToken = await refreshLocalAccessToken();
      if (freshToken) {
        return apiClient<T>(endpoint, {
          ...options,
          _isRetry: true,
          skipAuthRefresh: true,
          headers: {
            ...fetchOptions.headers,
            Authorization: `Bearer ${freshToken}`,
          },
        });
      }
    } catch {
      // Refresh failed, fall through to error handling
    }
  }

  // Retry Clerk-authenticated requests once with a fresh Clerk token.
  if (
    response.status === 401 &&
    requiresAuth &&
    !usedLocalToken &&
    !skipAuthRefresh &&
    !_isRetry &&
    clerkTokenGetter
  ) {
    try {
      const freshToken = await clerkTokenGetter({ skipCache: true });
      if (freshToken) {
        return apiClient<T>(endpoint, {
          ...options,
          _isRetry: true,
          headers: {
            ...fetchOptions.headers,
            Authorization: `Bearer ${freshToken}`,
          },
        });
      }
    } catch {
      // Refresh failed, fall through to error handling
    }
  }

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string | string[];
      statusCode?: number;
    };
    const message = Array.isArray(errorData.message)
      ? errorData.message[0]
      : (errorData.message ?? "Co loi xay ra");
    throw new ApiError(response.status, message, errorData);
  }

  const result = (await response.json()) as { data: T };
  return result.data;
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),
  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "POST",
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    }),
  put: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PUT",
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    }),
  patch: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PATCH",
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    }),
  delete: <T>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "DELETE" }),
};
