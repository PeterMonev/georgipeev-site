import { useState } from "react";

/**
 * The picture from a video, without the player or anything else of YouTube's.
 *
 * It comes from our own server, which has it from YouTube. When even that has
 * failed there is no picture at all rather than the browser's sign for a broken
 * one: the cover underneath is printed to be looked at without.
 */
export function Still({ id }: { id: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;

  return (
    <img
      src={`/api/songs/${id}/still.jpg`}
      onError={() => setMissing(true)}
      alt=""
      width={1280}
      height={720}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
