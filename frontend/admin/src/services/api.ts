const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://jsppharm.com/api/api";
const AUTH_TOKEN_KEY = "jsppharm_admin_token";

export type ArticleStatus = "draft" | "review" | "published" | "archived";
export type PageStatus = "draft" | "published";

export interface Volume {
  id: number;
  volume_number: number;
  issue_number: number;
  year: number;
  is_published: boolean;
  image?: string;
  image_url: string;
  published_at: string;
  article_count: number;
  upload_count: number;
  view_count: number;
  created_at: string;
}

export interface Article {
  id: number;
  title: string;
  citation: string;
  abstract: string;
  manuscript_file?: string;
  manuscript_url: string;
  pages: string;
  keywords: string;
  date_approved: string | null;
  authors: string;
  author_affiliations: string;
  status: ArticleStatus;
  volume: number | null;
  doi: string | null;
  volume_label: string;
  created_at: string;
  updated_at: string;
}

export interface StaticPage {
  id: number;
  title: string;
  slug: string;
  body: string;
  status: PageStatus;
  updated_at: string;
}

export interface JournalUpload {
  id: number;
  title: string;
  volume: number | null;
  volume_label: string;
  article: number | null;
  article_title: string;
  abstract: string;
  authors: string;
  author_affiliations: string;
  keywords: string;
  file?: string;
  file_url: string;
  uploaded_at: string;
}

export interface DashboardSummary {
  stats: {
    pages: number;
    articles: number;
    published_articles: number;
    volumes: number;
    published_volumes: number;
    uploads: number;
    submissions: number;
    article_views: number;
    volume_views: number;
  };
  recent_articles: Article[];
  recent_uploads: JournalUpload[];
}

type FormValue = string | number | boolean | File | null | undefined;

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function isAuthenticated() {
  return Boolean(getAuthToken());
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function jsonInit(method: string, payload?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  };
}

export function toFormData<T extends object>(payload: T): FormData {
  const data = new FormData();
  Object.entries(payload as Record<string, FormValue>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }
    data.append(key, value instanceof File ? value : String(value));
  });
  return data;
}

export const api = {
  login: async (payload: { username: string; password: string }) => {
    const result = await request<{ token: string; user: { id: number; username: string; email: string } }>(
      "/auth/login/",
      jsonInit("POST", payload),
    );
    setAuthToken(result.token);
    return result;
  },
  me: () => request<{ authenticated: boolean }>("/auth/me/"),
  logout: clearAuthToken,

  dashboard: () => request<DashboardSummary>("/dashboard/"),

  listArticles: (volumeId?: number | string) =>
    request<Article[]>(volumeId ? `/articles/?volume=${volumeId}` : "/articles/"),
  createArticle: (payload: FormData) =>
    request<Article>("/articles/", { method: "POST", body: payload }),
  updateArticle: (id: number, payload: FormData) =>
    request<Article>(`/articles/${id}/`, { method: "PATCH", body: payload }),
  deleteArticle: (id: number) =>
    request<void>(`/articles/${id}/`, { method: "DELETE" }),

  listVolumes: () => request<Volume[]>("/volumes/"),
  createVolume: (payload: FormData) =>
    request<Volume>("/volumes/", { method: "POST", body: payload }),
  updateVolume: (id: number, payload: FormData) =>
    request<Volume>(`/volumes/${id}/`, { method: "PATCH", body: payload }),
  deleteVolume: (id: number) =>
    request<void>(`/volumes/${id}/`, { method: "DELETE" }),

  listPages: () => request<StaticPage[]>("/pages/"),
  createPage: (payload: Omit<StaticPage, "id" | "updated_at">) =>
    request<StaticPage>("/pages/", jsonInit("POST", payload)),
  updatePage: (id: number, payload: Partial<Omit<StaticPage, "id" | "updated_at">>) =>
    request<StaticPage>(`/pages/${id}/`, jsonInit("PATCH", payload)),
  deletePage: (id: number) =>
    request<void>(`/pages/${id}/`, { method: "DELETE" }),

  listUploads: () => request<JournalUpload[]>("/uploads/"),
  createUpload: (payload: FormData) =>
    request<JournalUpload>("/uploads/", { method: "POST", body: payload }),
  updateUpload: (id: number, payload: FormData) =>
    request<JournalUpload>(`/uploads/${id}/`, { method: "PATCH", body: payload }),
  deleteUpload: (id: number) =>
    request<void>(`/uploads/${id}/`, { method: "DELETE" }),
};
