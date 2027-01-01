/**
 * Hands an address over to whatever the phone or the computer shares with, and
 * where there is no such thing leaves it on the clipboard.
 *
 * "shared" also covers the person closing the sheet without choosing anybody:
 * that is an answer and not a failure, and copying behind their back would be
 * doing something they have just declined.
 */
export async function share(title: string, url: string): Promise<"shared" | "copied" | "failed"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "shared";
      // Anything else means the sheet never opened; the clipboard is still there.
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
