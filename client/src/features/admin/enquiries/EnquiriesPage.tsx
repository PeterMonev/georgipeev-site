import { useEffect, useState } from "react";
import {
  deleteEnquiry,
  getEnquiries,
  markEnquiryRead,
} from "../../../api/adminEnquiries";
import type { EnquiryItem, EnquiryList, Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import { formatDate, formatWhen } from "../../../lib/dates";
import a from "../../../styles/admin.module.css";
import styles from "./Enquiries.module.css";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; list: EnquiryList };

export function EnquiriesPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const [state, setState] = useState<State>({ status: "loading" });
  usePageTitle(en ? "Enquiries" : "Запитвания", lang);

  useEffect(() => {
    const controller = new AbortController();

    getEnquiries(controller.signal)
      .then((list) => setState({ status: "ready", list }))
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({ status: "error" });
      });

    return () => controller.abort();
  }, []);

  /**
   * Re-reads the list after a change, rather than editing the copy on screen.
   * Marking one read moves it down the list and changes the count on the
   * badge; working that out here would be a second place to get the ordering
   * right, and the list is small enough that asking again costs nothing.
   */
  async function reload() {
    try {
      setState({ status: "ready", list: await getEnquiries() });
    } catch {
      setState({ status: "error" });
    }
  }

  async function toggleRead(enquiry: EnquiryItem) {
    await markEnquiryRead(enquiry.id, !enquiry.isRead);
    await reload();
  }

  async function remove(enquiry: EnquiryItem) {
    const sure = window.confirm(
      en
        ? `Delete the enquiry from ${enquiry.name}? This cannot be undone.`
        : `Да изтрия ли запитването от ${enquiry.name}? Това е безвъзвратно.`,
    );
    if (!sure) return;

    await deleteEnquiry(enquiry.id);
    await reload();
  }

  return (
    <section>
      <div className={a.head}>
        <div>
          <p className="kicker">{en ? "Admin" : "Админ"}</p>
          <h2>
            {en ? "Enquiries" : "Запитвания"}
            {state.status === "ready" && state.list.unread > 0 && (
              <span className={styles.badge}>{state.list.unread}</span>
            )}
          </h2>
        </div>
      </div>

      {state.status === "loading" && <p>{en ? "Loading…" : "Зарежда се…"}</p>}

      {state.status === "error" && (
        <p role="alert" className="alert">
          {en ? "Could not load the enquiries." : "Запитванията не се заредиха."}
        </p>
      )}

      {state.status === "ready" && state.list.enquiries.length === 0 && (
        <p className={styles.empty}>
          {en ? "Nothing has come in yet." : "Още не е дошло нищо."}
        </p>
      )}

      {state.status === "ready" && state.list.enquiries.length > 0 && (
        <ul className={styles.list}>
          {state.list.enquiries.map((enquiry) => (
            <li
              key={enquiry.id}
              className={enquiry.isRead ? styles.card : `${styles.card} ${styles.unread}`}
            >
              <div className={styles.top}>
                <div>
                  <h3>{enquiry.name}</h3>
                  <p className={styles.meta}>
                    {/* The whole point of the page: one click to answer. */}
                    <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
                    {enquiry.phone !== null && (
                      <>
                        <span className={styles.dot}> · </span>
                        <a href={`tel:${enquiry.phone}`}>{enquiry.phone}</a>
                      </>
                    )}
                  </p>
                </div>

                <time dateTime={enquiry.createdUtc} className={styles.when}>
                  {formatWhen(enquiry.createdUtc, lang)}
                </time>
              </div>

              {enquiry.eventDate !== null && (
                <p className={styles.date}>
                  {en ? "For " : "За "}
                  <strong>{formatDate(enquiry.eventDate, lang)}</strong>
                </p>
              )}

              {/* Written by a stranger: it is shown as text, never as markup. */}
              <p className={styles.message}>{enquiry.message}</p>

              <div className={styles.actions}>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => void toggleRead(enquiry)}
                >
                  {enquiry.isRead
                    ? en ? "Mark unread" : "Непрочетено"
                    : en ? "Mark read" : "Прочетено"}
                </button>
                <button
                  type="button"
                  className={styles.delete}
                  onClick={() => void remove(enquiry)}
                >
                  {en ? "Delete" : "Изтрий"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
