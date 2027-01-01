/**
 * The video id inside whatever was pasted, or null. The same three shapes the
 * server reads (YouTubeRef.cs), so that the picture appears while the form is
 * being filled in, and what shows a picture here is accepted there.
 */
export function youTubeId(text: string): string | null {
  const pasted = text.trim();
  if (/^[\w-]{11}$/.test(pasted)) return pasted;

  const found =
    /[?&]v=([\w-]{11})/.exec(pasted) ?? /(?:youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|\/v\/)([\w-]{11})/.exec(pasted);
  return found?.[1] ?? null;
}
