import { useMemo } from "react";
import type { Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { RichText } from "../../components/RichText";
import { Thing } from "../../components/things/Thing";
import { Title } from "../../components/Title";
import { readSections } from "../../lib/richText";
import { usePageTitle } from "../../lib/usePageTitle";
import { useWords } from "../../site/useWords";
import { Contents } from "./Contents";
import styles from "./Privacy.module.css";

/**
 * What the site keeps about people, in words a person would use.
 *
 * The text is privacy.text in words.json, and describes what the code does. It
 * is only true while the code does it: the twelve months are
 * EnquiryRetention.Months on the server, and the hosts are the ones in
 * DEPLOY.md. Changing either means coming back to it.
 */
export function PrivacyPage({ lang }: { lang: Lang }) {
  const t = useWords(lang);
  const text = t("privacy.text");
  const sections = useMemo(() => readSections(text), [text]);
  usePageTitle(t("site.privacy"), lang);

  return (
    <article>
      <header className={styles.head}>
        <p className="kicker">{t("site.privacy")}</p>
        <Title className={styles.title}>{t("privacy.title")}</Title>
        <Reveal as="p" index={2} className={styles.lede}>
          {t("privacy.intro")}
        </Reveal>
        <Thing name="key" sizes="(max-width: 860px) 50vw, 560px" className={styles.key} />
      </header>

      <div className={styles.columns}>
        <Contents sections={sections} title={t("privacy.contents")} />

        <div>
          {sections.map((section) => (
            // tabIndex so that following a link in the contents moves the
            // keyboard here too, and the next Tab goes on from this section.
            <section key={section.id} id={section.id} tabIndex={-1} className={styles.section}>
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph, i) => (
                <RichText key={i}>{paragraph}</RichText>
              ))}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
