import { createContext } from "react";
import type { AboutView } from "../../api/types";

/** The same three states every load on this site has, and no fourth. */
export type AboutState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; about: AboutView };

/**
 * null by default, so a component reading this outside the provider fails
 * loudly instead of silently rendering an empty biography.
 */
export const AboutContext = createContext<AboutState | null>(null);

/** Asks the server again. For the admin, which has just changed the answer. */
export const AboutRefreshContext = createContext<() => void>(() => {});
