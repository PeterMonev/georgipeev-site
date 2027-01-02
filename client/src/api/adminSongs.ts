import { del, getJson, postJson, put, putJson } from "./client";
import type { SongAdminDetail, SongAdminListItem, SongInput } from "./types";

export function getAdminSongs(signal?: AbortSignal) {
  return getJson<SongAdminListItem[]>("/api/admin/songs", signal);
}

export function getAdminSong(id: string, signal?: AbortSignal) {
  return getJson<SongAdminDetail>(`/api/admin/songs/${encodeURIComponent(id)}`, signal);
}

export function createSong(input: SongInput, signal?: AbortSignal) {
  return postJson<SongAdminDetail>("/api/admin/songs", input, signal);
}

export function updateSong(id: string, input: SongInput, signal?: AbortSignal) {
  return putJson<SongAdminDetail>(`/api/admin/songs/${encodeURIComponent(id)}`, input, signal);
}

export function publishSong(id: string, published: boolean) {
  return put(`/api/admin/songs/${encodeURIComponent(id)}/published?published=${published}`, {});
}

/** The whole list, first to last, after one of them was moved. */
export function reorderSongs(ids: string[]) {
  return put("/api/admin/songs/order", ids);
}

export function deleteSong(id: string, signal?: AbortSignal) {
  return del(`/api/admin/songs/${encodeURIComponent(id)}`, signal);
}
