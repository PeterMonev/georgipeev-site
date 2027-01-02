import { useState } from "react";

/**
 * The biggest still YouTube has, and the one it always has.
 *
 * maxresdefault exists only for videos uploaded in high definition. For the
 * rest YouTube does not answer with an error — it answers with a grey
 * placeholder a hundred and twenty pixels wide — so there is nothing for an
 * onError handler to catch. What gives it away is the size, which is why this
 * looks at the picture it got rather than trusting the address.
 */
const BEST = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
const ALWAYS = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Anything narrower than this is the placeholder, not a still. */
const PLACEHOLDER_WIDTH = 200;

/** The picture from a video, without the player or anything else of YouTube's. */
export function Still({ id, className }: { id: string; className?: string }) {
  const [source, setSource] = useState(() => BEST(id));

  return (
    <img
      className={className}
      src={source}
      onLoad={(event) => {
        if (event.currentTarget.naturalWidth < PLACEHOLDER_WIDTH) setSource(ALWAYS(id));
      }}
      alt=""
      width={1280}
      height={720}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
