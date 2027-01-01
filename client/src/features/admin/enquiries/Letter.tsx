import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { ConcertAdminListItem, EnquiryItem, Lang } from "../../../api/types";
import { formatWhen, formatWhenParts } from "../../../lib/dates";
import a from "../../../styles/admin.module.css";
import { Icon } from "../ui/Icon";
import { useNotify } from "../ui/useAdmin";
import { formatDay, sofiaDay } from "../ui/when";
import styles from "./Enquiries.module.css";
import { callAddress, replyAddress } from "./reply";

/** One enquiry, and everything that can be done about it within a thumb's reach. */
export function Letter({
  lang,
  enquiry,
  booked,
  onToggleRead,
  onDelete,
}: {
  lang: Lang;
  enquiry: EnquiryItem;
  booked: ConcertAdminListItem[];
  onToggleRead: () => void;
  onDelete: () => void;
}) {
  const en = lang === "en";
  const notify = useNotify();
  const letter = useRef<HTMLElement>(null);

  useEffect(() => {
    // On a phone the letter takes the place of the list, which may have been
    // scrolled a long way down. Beside the list it is already in view.
    if (window.matchMedia("(max-width: 1160px)").matches) window.scrollTo(0, 0);
    letter.current?.focus({ preventScroll: true });
  }, []);

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify.ok(what);
    } catch {
      notify.bad(en ? "It could not be copied." : "Не можа да се копира.");
    }
  }

  const { eventDate, phone } = enquiry;
  const thatDay = eventDate === null ? [] : booked.filter((c) => sofiaDay(c.startsAt) === sofiaDay(eventDate));

  return (
    <article ref={letter} className={styles.letter} tabIndex={-1} aria-label={enquiry.name}>
      <Link to="/admin/enquiries" className={`${a.back} ${styles.toList}`}>
        <Icon name="left" size={16} />
        {en ? "All enquiries" : "Всички запитвания"}
      </Link>

      <header>
        <h2>{enquiry.name}</h2>
        <time dateTime={enquiry.createdUtc}>{formatWhen(enquiry.createdUtc, lang)}</time>
      </header>

      {eventDate !== null && (
        <p className={styles.when} data-taken={thatDay.length > 0}>
          <Icon name="calendar" />
          <span>
            <strong>{formatDay(eventDate, lang)}</strong>
            {thatDay.length === 0
              ? en ? "You have nothing written down for that day." : "За този ден нямаш нищо записано."
              : thatDay.map((concert) => (
                  <Link key={concert.id} to={`/admin/concerts/${concert.id}`}>
                    {en ? "That day you sing in " : "Тогава пееш в "}
                    {concert.city}, {concert.venue}, {formatWhenParts(concert.startsAt, lang).time}
                  </Link>
                ))}
          </span>
        </p>
      )}

      {/* Written by a stranger: it is shown as text, never as markup. */}
      <p className={styles.message}>{enquiry.message}</p>

      <dl className={styles.reach}>
        <div>
          <dt>{en ? "Email" : "Имейл"}</dt>
          <dd>{enquiry.email}</dd>
          <button
            type="button"
            className={a.icon}
            title={en ? "Copy" : "Копирай"}
            aria-label={en ? "Copy the email" : "Копирай имейла"}
            onClick={() => void copy(enquiry.email, en ? "The email is copied." : "Имейлът е копиран.")}
          >
            <Icon name="copy" size={18} />
          </button>
        </div>
        {phone !== null && (
          <div>
            <dt>{en ? "Telephone" : "Телефон"}</dt>
            <dd>{phone}</dd>
            <button
              type="button"
              className={a.icon}
              title={en ? "Copy" : "Копирай"}
              aria-label={en ? "Copy the number" : "Копирай номера"}
              onClick={() => void copy(phone, en ? "The number is copied." : "Номерът е копиран.")}
            >
              <Icon name="copy" size={18} />
            </button>
          </div>
        )}
      </dl>

      <div className={styles.actions}>
        {/* The whole point of the page: one press to answer. */}
        <a href={replyAddress(enquiry, lang)} className="btn">
          <Icon name="reply" size={17} />
          {en ? "Reply" : "Отговори"}
        </a>
        {phone !== null && (
          <a href={callAddress(phone)} className="btn">
            <Icon name="phone" size={17} />
            {en ? "Call" : "Обади се"}
          </a>
        )}
        <span className={styles.quiet}>
          <button type="button" className="btn btn-quiet" onClick={onToggleRead}>
            {enquiry.isRead
              ? en ? "Mark unread" : "Остави като ново"
              : en ? "Mark read" : "Прочетено е"}
          </button>
          <button
            type="button"
            className={`${a.icon} ${a.iconDanger}`}
            title={en ? "Delete" : "Изтрий"}
            aria-label={en ? "Delete" : "Изтрий"}
            onClick={onDelete}
          >
            <Icon name="trash" />
          </button>
        </span>
      </div>
    </article>
  );
}
