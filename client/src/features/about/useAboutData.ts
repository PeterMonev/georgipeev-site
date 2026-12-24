import { useContext } from "react";
import { AboutContext, type AboutState } from "./aboutContext";

/**
 * The biography and the links, fetched once and shared.
 *
 * It is a context rather than a hook that fetches, because two places need
 * the same answer at the same time: the footer, on every page, and the about
 * page itself. A fetching hook would ask the server twice for one answer.
 */
export function useAboutData(): AboutState {
  const value = useContext(AboutContext);

  if (value === null) {
    throw new Error("useAboutData must be used inside <AboutProvider>");
  }

  return value;
}
