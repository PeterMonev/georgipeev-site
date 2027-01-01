import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { usePageTitle } from "../../lib/usePageTitle";
import styles from "./Privacy.module.css";

/**
 * What the site keeps about people, in words a person would use.
 *
 * Everything here describes something the code does, so it is only true while
 * the code does it. The twelve months are EnquiryRetention.Months on the
 * server. The hosts are the ones in DEPLOY.md: moving the site means coming
 * back to this page.
 */
export function PrivacyPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  usePageTitle(en ? "Privacy" : "Лични данни", lang);

  return (
    <article className={styles.page}>
      <p className="kicker">{en ? "Privacy" : "Лични данни"}</p>
      <h1>{en ? "What the site keeps about you" : "Какво пази сайтът за вас"}</h1>
      {en ? <English /> : <Bulgarian />}
    </article>
  );
}

function Bulgarian() {
  return (
    <>
      <p className={styles.lede}>
        Сайтът не показва реклами и не следи кой какво разглежда. Пази само онова, което сами
        напишете във формата за запитване.
      </p>

      <h2>Какво се пази</h2>
      <p>
        Името и имейлът ви, самото съобщение, кога е изпратено, а ако сте ги попълнили — и
        телефонът и датата на събитието. Нищо от това не се показва на сайта.
      </p>

      <h2>Защо</h2>
      <p>
        За да може Георги Пеев да ви отговори и да се уговорите за участието. Основанието е вашето
        искане преди сключване на договор — чл. 6, параграф 1, буква „б“ от Регламент (ЕС) 2016/679.
      </p>

      <h2>Кой го чете</h2>
      <p>
        За данните отговаря Георги Пеев. Четат ги той и хората, които поддържат сайта. Не се
        продават и не се дават на други за реклама. Пазят се на сървъри във Франкфурт, наети от
        Render (сайтът) и Neon (базата данни).
      </p>

      <h2>Докога</h2>
      <p>
        Запитването се изтрива само, 12 месеца след като е пристигнало. Ако събитието е по-късно,
        срокът тече от неговата дата.
      </p>

      <h2>Бисквитки и други сайтове</h2>
      <p>
        На посетителите сайтът не слага бисквитки. Избраният език се помни само във вашия браузър.
        Бисквитка получават единствено хората, които влизат да редактират сайта.
      </p>
      <p>
        Картинките на песните идват от YouTube, а снимките в галерията — от Cloudflare, затова
        браузърът ви се свързва и с тях. Самото видео се зарежда едва когато го пуснете.
      </p>
      <p>
        За да спре автоматичните запитвания, сървърът брои колко са изпратени от един интернет адрес
        за десет минути. Броят не се записва никъде.
      </p>

      <h2>Вашите права</h2>
      <p>
        Можете да поискате да видите данните си, да ги поправите или да ги изтриете. Напишете го
        през <Link to="/contact">формата за запитване</Link> със същия имейл или отговорете на
        писмото, което сте получили от Георги. Ако смятате, че с данните ви се постъпва неправилно,
        можете да се оплачете в{" "}
        <a href="https://www.cpdp.bg" target="_blank" rel="noopener noreferrer">
          Комисията за защита на личните данни
        </a>
        .
      </p>
    </>
  );
}

function English() {
  return (
    <>
      <p className={styles.lede}>
        The site shows no advertising and does not follow who reads what. It keeps only what you
        write yourself in the booking form.
      </p>

      <h2>What is kept</h2>
      <p>
        Your name and email, the message itself, when it was sent, and, if you gave them, your
        telephone and the date of the event. None of it is shown on the site.
      </p>

      <h2>Why</h2>
      <p>
        So that Georgi Peev can answer you and agree on the performance. The ground for it is your
        own request before a contract is made — Article 6(1)(b) of Regulation (EU) 2016/679.
      </p>

      <h2>Who reads it</h2>
      <p>
        Georgi Peev is responsible for the data. It is read by him and by the people who maintain
        the site. It is not sold and not given to anyone for advertising. It is kept on servers in
        Frankfurt, rented from Render (the site) and Neon (the database).
      </p>

      <h2>For how long</h2>
      <p>
        An enquiry is deleted by itself 12 months after it arrives. If the event is later than that,
        the time is counted from its date.
      </p>

      <h2>Cookies and other sites</h2>
      <p>
        The site sets no cookies for visitors. The language you choose is remembered only in your
        own browser. The only people who get a cookie are the ones who sign in to edit the site.
      </p>
      <p>
        The stills of the songs come from YouTube and the pictures in the gallery from Cloudflare,
        so your browser connects to them as well. The video itself is loaded only when you play it.
      </p>
      <p>
        To stop automatic enquiries, the server counts how many come from one internet address in
        ten minutes. The count is not written down anywhere.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see your data, to have it corrected or to have it deleted. Write through the{" "}
        <Link to="/contact">booking form</Link> with the same email, or reply to the message you
        received from Georgi. If you think your data is handled wrongly, you can complain to the{" "}
        <a href="https://www.cpdp.bg" target="_blank" rel="noopener noreferrer">
          Commission for Personal Data Protection
        </a>{" "}
        in Bulgaria.
      </p>
    </>
  );
}
