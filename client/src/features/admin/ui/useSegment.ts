import { useSearchParams } from "react-router";

/**
 * Which part of a list is shown, kept in the address: coming back from an
 * edit, or reloading, lands on the same part and not on the first one.
 */
export function useSegment<K extends string>(keys: readonly [K, ...K[]]): [K, (key: K) => void] {
  const [params, setParams] = useSearchParams();
  const asked = params.get("show");
  const shown = keys.find((key) => key === asked) ?? keys[0];

  function show(key: K) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (key === keys[0]) next.delete("show");
        else next.set("show", key);
        return next;
      },
      // Choosing a part of a list is not a page to come back to.
      { replace: true },
    );
  }

  return [shown, show];
}
