import { del, getJson, put } from "./client";
import type { EnquiryList } from "./types";

export function getEnquiries(signal?: AbortSignal) {
  return getJson<EnquiryList>("/api/admin/enquiries", signal);
}

export function markEnquiryRead(id: string, read: boolean, signal?: AbortSignal) {
  return put(`/api/admin/enquiries/${encodeURIComponent(id)}/read?read=${read}`, {}, signal);
}

export function deleteEnquiry(id: string, signal?: AbortSignal) {
  return del(`/api/admin/enquiries/${encodeURIComponent(id)}`, signal);
}
