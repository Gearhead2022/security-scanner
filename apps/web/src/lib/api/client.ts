const API_BASE_URL =
    process.env.API_BASE_URL ??
    "http://127.0.0.1:5008/api";

/* ==========================================
   API RESPONSE
========================================== */

export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

export interface ApiMutationResponse {
    success: boolean;
    message?: string;
}

/* ==========================================
   API ERROR
========================================== */

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly code?: string
    ) {
        super(message);
        this.name = "ApiError";
    }
}

/* ==========================================
   REQUEST OPTIONS
========================================== */

interface ApiRequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
}

/* ==========================================
   BASE API REQUEST
========================================== */

async function apiRequest<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
): Promise<T> {
    const {
        method = "GET",
        body,
    } = options;

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            method,

            headers:
                body !== undefined
                    ? {
                        "Content-Type": "application/json",
                    }
                    : undefined,

            body:
                body !== undefined
                    ? JSON.stringify(body)
                    : undefined,

            cache: "no-store",
        }
    );

    const result: unknown = await response
        .json()
        .catch(() => null);

    if (!response.ok) {
        const errorData =
            typeof result === "object" &&
                result !== null
                ? result as Record<string, unknown>
                : null;

        throw new ApiError(
            typeof errorData?.message === "string"
                ? errorData.message
                : `API request failed: ${response.status}`,

            response.status,

            typeof errorData?.code === "string"
                ? errorData.code
                : undefined
        );
    }

    if (result === null) {
        throw new ApiError(
            "The API returned an invalid response.",
            response.status
        );
    }

    return result as T;
}

/* ==========================================
   GET
========================================== */

export function apiGet<T>(
    endpoint: string
): Promise<T> {
    return apiRequest<T>(endpoint);
}

/* ==========================================
   POST
========================================== */

export function apiPost<T>(
    endpoint: string,
    body: unknown
): Promise<T> {
    return apiRequest<T>(endpoint, {
        method: "POST",
        body,
    });
}

/* ==========================================
   PATCH
========================================== */

export function apiPatch<T>(
    endpoint: string,
    body: unknown
): Promise<T> {
    return apiRequest<T>(endpoint, {
        method: "PATCH",
        body,
    });
}

/* ==========================================
   DELETE
========================================== */

export function apiDelete<T>(
    endpoint: string
): Promise<T> {
    return apiRequest<T>(endpoint, {
        method: "DELETE",
    });
}