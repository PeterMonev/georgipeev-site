import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./useAuth";

/**
 * A layout route: it renders no UI of its own, only decides whether the
 * routes nested inside it may render at all.
 */
export function RequireAuth() {
  const { state } = useAuth();
  const { pathname, search } = useLocation();

  switch (state.status) {
    case "loading":
      // Rendering nothing is right here. Showing the login form for a moment
      // and then swapping it out is worse than a brief blank.
      return null;

    case "anonymous":
      // Remembers the way: a link to an enquiry, opened after two weeks away,
      // should lead to that enquiry and not to the first page.
      return <Navigate to="/admin/login" replace state={{ from: pathname + search }} />;

    case "signedIn":
      // Outlet is the slot where the matched child route appears.
      return <Outlet />;
  }
}
