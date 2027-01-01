import { getJson } from "./client";
import type { AdminOverview } from "./types";

/** What comes next, what waits for an answer, and what the site still lacks. */
export function getAdminOverview(signal?: AbortSignal) {
  return getJson<AdminOverview>("/api/admin/overview", signal);
}
