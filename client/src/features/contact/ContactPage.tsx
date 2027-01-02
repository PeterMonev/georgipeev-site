import { useEffect, useRef, useState } from "react";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { usePageTitle } from "../../lib/usePageTitle";
import { useGallery } from "../gallery/useGallery";
import styles from "./Contact.module.css";
import { empty, type Values } from "./enquiry";
import { EnquiryForm } from "./EnquiryForm";
import { YourTicket } from "./YourTicket";

/**
 * Asking Georgi to sing somewhere: what it is about on the left, the form on
 * the right.
 *
 * The answers live here and not in the form, because after sending the form is
 * gone and they come back printed on a ticket.
 */
export function ContactPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const gallery = useGallery(lang);
  const [values, setValues] = useState<Values>(empty);
  const [sent, setSent] = useState(false);
  usePageTitle(en ? "Booking" : "Запитване", lang);

  if (sent) {
    return (
      <section className={styles.page}>
        <Thanks
          values={values}
          lang={lang}
          onAgain={() => {
            setValues(empty);
            setSent(false);
          }}
        />
        <div className={styles.ticket}>
          <YourTicket values={values} lang={lang} />
        </div>
      </section>
    );
  }

  // The second wide one where there are two: the first has filled the whole
  // screen on the home page.
  const wide = gallery.status === "ready" ? gallery.photos.filter((one) => one.width > one.height) : [];
  const photo = wide[1] ?? wide[0];

  return (
    <section className={styles.page}>
      <div>
        <PageHead
          title={en ? "Booking" : "Запитване"}
          lede={
            en
              ? "A concert, a celebration, a town festival or a company evening. Write what you have in mind, and Georgi will answer by email."
              : "Концерт, сватба, градски празник или фирмена вечер. Напишете какво имате предвид и Георги ще ви отговори по имейл."
          }
        />
        {photo !== undefined && (
          <Reveal how="open" className={styles.photo}>
            <img
              src={photo.urls.medium}
              alt=""
              width={photo.width}
              height={photo.height}
              decoding="async"
              style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
            />
          </Reveal>
        )}
      </div>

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
        <Title className={styles.title}>{en ? "Thank you" : "Благодаря"}</Title>
        <Reveal as="p" index={3} className={styles.lede}>
          {en ? "The enquiry has arrived. The answer comes by email, to " : "Запитването пристигна. Отговорът идва по имейл, на "}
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
