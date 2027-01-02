import { useEffect, useRef, useState } from "react";
import type { Lang } from "../../api/types";
import { PageHead } from "../../components/PageHead";
import { Flutes } from "../../components/things/Flutes";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { usePageTitle } from "../../lib/usePageTitle";
import { useGallery } from "../gallery/useGallery";
import styles from "./Contact.module.css";
import { empty, type Values } from "./enquiry";
import { EnquiryForm } from "./EnquiryForm";
import { NO_PHOTOS, usePlaces } from "../../site/places";
import { useWords } from "../../site/useWords";
import { YourTicket } from "./YourTicket";

/**
 * Asking Georgi to sing somewhere: what it is about on the left, the form on
 * the right.
 *
 * The answers live here and not in the form, because after sending the form is
 * gone and they come back printed on a ticket.
 */
export function ContactPage({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const gallery = useGallery(lang);
  const photo = usePlaces(gallery.status === "ready" ? gallery.photos : NO_PHOTOS, lang)("contact.photo");
  const [values, setValues] = useState<Values>(empty);
  const [sent, setSent] = useState(false);
  usePageTitle(t("site.contact"), lang);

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


  return (
    <section className={styles.page}>
      <div>
        <PageHead
          title={t("site.contact")}
          lede={t("contact.intro")}
        />
        <div className={styles.table}>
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
          <Reveal index={3} className={styles.flutes}>
            <Flutes sizes="(max-width: 959px) 46vw, 360px" />
          </Reveal>
        </div>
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
  const t = useWords(lang);
  const heading = useRef<HTMLDivElement>(null);

  // The button that was pressed is gone, and the focus with it. Here it lands
  // on the news, which a screen reader then reads out.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <div className={styles.thanks}>
      <div ref={heading} tabIndex={-1} className={styles.news}>
        <Title className={styles.title}>{t("contact.thanks")}</Title>
        <Reveal as="p" index={3} className={styles.lede}>
          {t("contact.arrived")}{" "}
          <strong>{values.email.trim()}</strong>.
        </Reveal>
      </div>

      <Reveal index={5}>
        <button type="button" className="btn" onClick={onAgain}>
          {t("contact.again")}
        </button>
      </Reveal>
    </div>
  );
}
