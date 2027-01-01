import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getUnreadEnquiries } from "../../api/adminEnquiries";
import type { Lang } from "../../api/types";
import { usePageTitle } from "../../lib/usePageTitle";
import a from "../../styles/admin.module.css";
import { useAuth } from "../auth/useAuth";

export function AdminHome({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { state, signOut } = useAuth();
  usePageTitle(en ? "Admin" : "Админ", lang);

  // Nobody is told when an enquiry arrives, so the first page after signing in
  // has to say it. If the count cannot be read there is simply no count: the
  // link is still there, and the page behind it reports what is wrong.
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getUnreadEnquiries(controller.signal)
      .then((answer) => setUnread(answer.unread))
      .catch(() => {});

    return () => controller.abort();
  }, []);

  // RequireAuth already guaranteed this. The check here is for TypeScript:
  // narrowing the union so state.user exists on the next line.
  if (state.status !== "signedIn") return null;

  return (
    <section>
      <div className={a.head}>
        <div>
          <p className="kicker">{en ? "Admin" : "Админ"}</p>
          <h2>{en ? "Hello" : "Здравей"}</h2>
        </div>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            // The UI already forgets the user in `finally`; a failed server call
            // has nothing left to tell us, so it is swallowed here on purpose.
            signOut().catch(() => {});
          }}
        >
          {en ? "Sign out" : "Изход"}
        </button>
      </div>

      <p className={a.email}>{state.user.email}</p>

      <ul className={a.links}>
        <li>
          <Link to="/admin/concerts">{en ? "Concerts" : "Концерти"}</Link>
        </li>
        <li>
          <Link to="/admin/songs">{en ? "Songs" : "Песни"}</Link>
        </li>
        <li>
          <Link to="/admin/photos">{en ? "Pictures" : "Снимки"}</Link>
        </li>
        <li>
          <Link to="/admin/enquiries">
            {en ? "Enquiries" : "Запитвания"}
            {unread > 0 && (
              <span className={a.count}>
                {unread} {en ? "new" : unread === 1 ? "ново" : "нови"}
              </span>
            )}
          </Link>
        </li>
        <li>
          <Link to="/admin/about">{en ? "Biography and links" : "Биография и връзки"}</Link>
        </li>
        <li>
          <Link to="/admin/password">{en ? "Change password" : "Смяна на паролата"}</Link>
        </li>
        <li>
          <Link to="/admin/news">{en ? "News" : "Новини"}</Link>
        </li>
      </ul>
    </section>
  );
}
