import { post } from "./client";
import type { EnquiryInput } from "./types";

/** Sends an enquiry. Nothing comes back: the page says thank you itself. */
export function sendEnquiry(input: EnquiryInput, signal?: AbortSignal) {
  return post("/api/enquiries", input, signal);
}
