import { Flutes } from "../../../components/things/Flutes";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { listAdminConcerts } from "../../../api/adminConcerts";
import { deleteEnquiry, getEnquiries, markEnquiryRead } from "../../../api/adminEnquiries";
import type { ConcertAdminListItem, EnquiryItem, EnquiryList, Lang } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import { Icon } from "../ui/Icon";
import { Search, Segments } from "../ui/ListTools";
import { matches } from "../ui/matches";
import { PageHead } from "../ui/PageHead";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { useInbox, useNotify } from "../ui/useAdmin";
import { useLoad } from "../ui/useLoad";
import { useRemove } from "../ui/useRemove";
import { useSegment } from "../ui/useSegment";
import { distance } from "../ui/when";
import styles from "./Enquiries.module.css";
import { Letter } from "./Letter";

const list = "/admin/enquiries";

/**
 * The people who wrote, and what they wrote: side by side on a computer, and
 * on a phone first the one and then the other. Both are one page, so the list
 * keeps its place while letters are opened beside it.
 */
export function EnquiriesPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id } = useParams<{ id: string }>();
  const { state, reload, refresh, change } = useLoad(getEnquiries);
  const [now] = useState(() => Date.now());
  const { unread: waiting, setUnread } = useInbox();
  usePageTitle(en ? "Enquiries" : "Запитвания", lang);

  // The menu beside the page shows the same number the page does.
  const unread = state.status === "ready" ? state.data.unread : null;
  useEffect(() => {
    if (unread !== null) setUnread(unread);
  }, [unread, setUnread]);

  // The menu asks the server every minute. If it has heard of more than stands
  // here, somebody has written while the page was open.
  const counted = useRef(unread);
  useEffect(() => {
    counted.current = unread;
  }, [unread]);
  useEffect(() => {
    if (counted.current !== null && counted.current !== waiting) refresh();
  }, [waiting, refresh]);

  return (
    <section className={id === undefined ? "" : styles.reading}>
      <PageHead title={en ? "Enquiries" : "Запитвания"} thing={<Flutes sizes="190px" />} />

      {state.status === "loading" && <Skeleton lang={lang} />}
      {(state.status === "error" || state.status === "notFound") && <LoadError lang={lang} onRetry={reload} />}

      {state.status === "ready" && state.data.enquiries.length === 0 && (
        <Empty icon="enquiries" title={en ? "Nothing has come in yet" : "Още никой не е писал"}>
          {en
            ? "What people send from the Booking page comes here. The menu shows how many you have not read."
            : "Тук идва всичко, изпратено от страницата „Запитване“. В менюто ще виждаш колко не си прочел."}
        </Empty>
      )}

      {state.status === "ready" && state.data.enquiries.length > 0 && (
        <Inbox lang={lang} now={now} enquiries={state.data.enquiries} openId={id} change={change} />
      )}
    </section>
  );
}

/** The list with one of them changed, and the count worked out again from it. */
function recount(enquiries: EnquiryItem[]): EnquiryList {
  return { enquiries, unread: enquiries.filter((enquiry) => !enquiry.isRead).length };
}

function Inbox({
  lang,
  now,
  enquiries,
  openId,
  change,
}: {
  lang: Lang;
  now: number;
  enquiries: EnquiryItem[];
  openId: string | undefined;
  change: (edit: (list: EnquiryList) => EnquiryList) => void;
}) {
  const en = lang === "en";
  const navigate = useNavigate();
  const notify = useNotify();
  const remove = useRemove(lang);
  const [part, setPart] = useSegment(["all", "new"] as const);
  const [query, setQuery] = useState("");
  // For saying whether the evening somebody asks about is already taken.
  const { state: concerts } = useLoad(listAdminConcerts);
  const booked: ConcertAdminListItem[] = concerts.status === "ready" ? concerts.data : [];

  // By time and nothing else: a letter that is opened is read, and should not
  // slide away down the list because of it.
  const byTime = useMemo(
    () => [...enquiries].sort((x, y) => Date.parse(y.createdUtc) - Date.parse(x.createdUtc)),
    [enquiries],
  );
  const unread = enquiries.filter((enquiry) => !enquiry.isRead).length;
  const open = byTime.find((enquiry) => enquiry.id === openId);

  const shown = byTime.filter(
    (enquiry) =>
      // The open one stays in the list of the new ones after it has been read.
      (part === "all" || !enquiry.isRead || enquiry.id === openId) &&
      matches(query, enquiry.name, enquiry.email, enquiry.phone, enquiry.message),
  );

  async function setRead(enquiry: EnquiryItem, isRead: boolean) {
    const show = (value: boolean) =>
      change((current) =>
        recount(current.enquiries.map((e) => (e.id === enquiry.id ? { ...e, isRead: value } : e))),
      );

    show(isRead);
    try {
      await markEnquiryRead(enquiry.id, isRead);
    } catch {
      show(!isRead);
      notify.bad(en ? "That did not work. Try again." : "Не се получи. Опитай пак.");
    }
  }

  // Opening a letter is reading it. Once for each opening: marked unread again
  // while it is still open, it stays unread.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (open === undefined) {
      opened.current = null;
      return;
    }
    if (opened.current === open.id) return;
    opened.current = open.id;
    if (!open.isRead) void setRead(open, true);
    // Only the letter itself matters here; setRead is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function askAndRemove(enquiry: EnquiryItem) {
    const isGone = await remove(
      {
        title: en ? `Delete the letter from ${enquiry.name}?` : `Да изтрия ли писмото от ${enquiry.name}?`,
        text: en
          ? "The name, the address and the number go with it. They cannot be brought back."
          : "С него изчезват и името, имейлът и телефонът. После няма връщане.",
        yes: en ? "Delete" : "Изтрий",
        isDanger: true,
      },
      () => deleteEnquiry(enquiry.id),
    );
    if (!isGone) return;

    await navigate(list, { replace: true });
    change((current) => recount(current.enquiries.filter((e) => e.id !== enquiry.id)));
  }

  return (
    <div className={styles.inbox}>
      <div className={styles.names}>
        <div className={a.tools}>
          <Segments
            label={en ? "Which enquiries" : "Кои запитвания"}
            shown={part}
            onShow={setPart}
            segments={[
              { key: "all", label: en ? "All" : "Всички", count: enquiries.length },
              { key: "new", label: en ? "Unread" : "Нови", count: unread },
            ]}
          />
          {enquiries.length > 5 && <Search lang={lang} value={query} onChange={setQuery} />}
        </div>

        {shown.length === 0 ? (
          <Empty
            icon={query.trim() === "" ? "check" : "search"}
            title={
              query.trim() === ""
                ? en ? "Everything is read" : "Всичко е прочетено"
                : en ? "Nobody like that has written" : "Никой такъв не е писал"
            }
          />
        ) : (
          <ul>
            {shown.map((enquiry) => (
              <li key={enquiry.id}>
                <Link
                  to={`${list}/${enquiry.id}${part === "new" ? "?show=new" : ""}`}
                  // Beside the list the next letter takes the place of the last:
                  // the back button leaves the page, not letter after letter.
                  replace={openId !== undefined}
                  className={`${styles.name} ${enquiry.isRead ? "" : styles.unread}`}
                  aria-current={enquiry.id === openId ? "true" : undefined}
                >
                  <strong>
                    {enquiry.name}
                    {!enquiry.isRead && <span className={a.unseen}>{en ? ", unread" : ", непрочетено"}</span>}
                  </strong>
                  <time dateTime={enquiry.createdUtc}>{distance(enquiry.createdUtc, now, lang)}</time>
                  <span>{enquiry.message}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.pane}>
        {open !== undefined ? (
          <Letter
            key={open.id}
            lang={lang}
            enquiry={open}
            booked={booked}
            onToggleRead={() => void setRead(open, !open.isRead)}
            onDelete={() => void askAndRemove(open)}
          />
        ) : (
          <div className={styles.nothing}>
            <Icon name="enquiries" size={30} />
            <p>
              {openId === undefined
                ? en ? "Choose somebody from the list to read what they wrote." : "Избери някого от списъка, за да прочетеш какво пише."
                : en ? "This letter has been deleted." : "Това писмо вече е изтрито."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
