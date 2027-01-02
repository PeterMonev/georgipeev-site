import { Link } from "react-router";
import type { Lang } from "../api/types";
import styles from "./EditHere.module.css";

/** Where what is on a page is changed: see features/admin/pages. */
function deskOf(path: string): string {
  const [page, one] = path.split("/").filter(Boolean);
  if (page === undefined) return "/admin/pages?show=home";
  // A concert or a story is not a page of words but one of a list.
  return one === undefined ? `/admin/pages?show=${page}` : `/admin/${page}`;
}

/** For Georgi alone: from what he is looking at, straight to where it is changed. */
export function EditHere({ path, lang }: { path: string; lang: Lang }) {
  return (
    <Link to={deskOf(path)} className={`${styles.here} glass`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M4 20l1.2-4.4L16.4 4.4a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.4 18.8 4 20zM14.6 6.2l3.2 3.2" />
      </svg>
      {lang === "en" ? "Change this page" : "Смени нещо тук"}
    </Link>
  );
}
