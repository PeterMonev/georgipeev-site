import { del, getJson, put } from "./client";
import type { EnquiryList, UnreadEnquiries } from "./types";

export function getEnquiries(signal?: AbortSignal) {
  return getJson<EnquiryList>("/api/admin/enquiries", signal);
}

/** Only how many are waiting, for the page that leads to them. */
export function getUnreadEnquiries(signal?: AbortSignal) {
  return getJson<UnreadEnquiries>("/api/admin/enquiries/unread", signal);
}

export function markEnquiryRead(id: string, read: boolean, signal?: AbortSignal) {
  return put(`/api/admin/enquiries/${encodeURIComponent(id)}/read?read=${read}`, {}, signal);
}

export function deleteEnquiry(id: string, signal?: AbortSignal) {
  return del(`/api/admin/enquiries/${encodeURIComponent(id)}`, signal);
}
