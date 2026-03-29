const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export function getApiBase(): string {
  return API_BASE;
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalizedPath}`;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const lower = error.message.toLowerCase();

    if (
      lower.includes("failed to fetch") ||
      lower.includes("networkerror") ||
      lower.includes("load failed")
    ) {
      return `Could not reach the API at ${API_BASE}. Supabase in this project is only the database layer; certificate upload still needs the FastAPI service or a deployed API URL in VITE_API_BASE.`;
    }

    if (error.message.trim()) {
      return error.message;
    }
  }

  return `Could not reach the API at ${API_BASE}.`;
}
