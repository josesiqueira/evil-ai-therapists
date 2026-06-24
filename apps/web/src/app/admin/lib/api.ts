"use client";

import { API_BASE } from "@/lib/api";

const PW_KEY = "et_admin_pw";

export function setAdminPassword(pw: string) {
  sessionStorage.setItem(PW_KEY, pw);
}
export function getAdminPassword(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(PW_KEY) ?? "";
}
export function clearAdminPassword() {
  sessionStorage.removeItem(PW_KEY);
}

export async function adminFetch<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}/api/admin${path}`, {
    ...init,
    headers: {
      ...(init.headers || {}),
      "X-Admin-Password": getAdminPassword(),
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (res.status === 401) {
    clearAdminPassword();
    throw new Error("Unauthorized");
  }
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : (res as any);
}
