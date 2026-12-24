import { getJson, putJson } from "./client";
import type { AboutAdminDetail, AboutInput } from "./types";

export function getAdminAbout(signal?: AbortSignal) {
  return getJson<AboutAdminDetail>("/api/admin/about", signal);
}

/** There is only one profile, so this is a save, not a create or an update. */
export function saveAbout(input: AboutInput, signal?: AbortSignal) {
  return putJson<AboutAdminDetail>("/api/admin/about", input, signal);
}
