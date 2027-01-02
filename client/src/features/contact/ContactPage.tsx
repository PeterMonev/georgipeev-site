import { useEffect, useRef, useState } from "react";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { usePageTitle } from "../../lib/usePageTitle";
import styles from "./Contact.module.css";
import { empty, type Values } from "./enquiry";
import { EnquiryForm } from "./EnquiryForm";
import { YourTicket } from "./YourTicket";

/**
 * Asking Georgi to sing somewhere.
 *
 * The answers live here and not in the form, because two things show them:
 * the form itself and the ticket beside it -- and after sending, the ticket
 * stays while the form goes.
 */
export function ContactPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const [values, setValues] = useState<Values>(empty);
  const [sent, setSent] = useState(false);
  usePageTitle(en ? "Booking" : "Запитване", lang);

  return (
    <section>
      {!sent && (
        <PageHead
          kicker={en ? "Booking" : "Запитване"}
          title={en ? "Your evening" : "Вашата вечер"}
          lede={
            en
              ? "A wedding, a town festival, a company evening — write what you have in mind and Georgi will answer from his own address."
              : "Сватба, градски празник, фирмена вечер — напишете какво имате предвид и Георги ще отговори от своя имейл."
          }
        />
      )}

      <div className={styles.page} data-sent={sent || undefined}>
        {sent ? (
          <Thanks
            values={values}
            lang={lang}
            onAgain={() => {
              setValues(empty);
              setSent(false);
            }}
          />
        ) : (
          <EnquiryForm
            lang={lang}
            values={values}
            onChange={setValues}
            onSent={() => {
              setSent(true);
              // The form was long and its button far down; what is said now
              // stands at the top.
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          />
        )}

        <div className={styles.ticket}>
          <YourTicket values={values} lang={lang} sent={sent} />
        </div>
      </div>
    </section>
  );
}

function Thanks({ values, lang, onAgain }: { values: Values; lang: Lang; onAgain: () => void }) {
  const en = lang === "en";
  const heading = useRef<HTMLDivElement>(null);

  // The button that was pressed is gone, and the focus with it. Here it lands
  // on the news, which a screen reader then reads out.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <div className={styles.thanks}>
      <div ref={heading} tabIndex={-1} className={styles.news}>
        <p className="kicker">{en ? "The enquiry has arrived" : "Запитването пристигна"}</p>
        <Title className={styles.title}>{en ? "Thank you" : "Благодаря"}</Title>
        <Reveal as="p" index={3} className={styles.lede}>
          {en ? "The answer comes by email, to " : "Отговорът идва по имейл, на "}
          <strong>{values.email.trim()}</strong>.
        </Reveal>
      </div>

      <Reveal index={5}>
        <button type="button" className="btn" onClick={onAgain}>
          {en ? "Ask about another date" : "Друго запитване"}
        </button>
      </Reveal>
    </div>
  );
}
