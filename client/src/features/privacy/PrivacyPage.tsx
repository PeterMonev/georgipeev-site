import type { Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import { usePageTitle } from "../../lib/usePageTitle";
import { Contents } from "./Contents";
import styles from "./Privacy.module.css";
import { TEXT } from "./text";

/** The words are in text.tsx; this only sets them. */
export function PrivacyPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { title, lede, sections } = TEXT[lang];
  usePageTitle(en ? "Privacy" : "Лични данни", lang);

  return (
    <article>
      <header className={styles.head}>
        <p className="kicker">{en ? "Privacy" : "Лични данни"}</p>
        <Title className={styles.title}>{title}</Title>
        <Reveal as="p" index={2} className={styles.lede}>
          {lede}
        </Reveal>
      </header>

      <div className={styles.columns}>
        <Contents sections={sections} lang={lang} />

        <div>
          {sections.map((section) => (
            // tabIndex so that following a link in the contents moves the
            // keyboard here too, and the next Tab goes on from this section.
            <section key={section.id} id={section.id} tabIndex={-1} className={styles.section}>
              <h2>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
