import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import { Title } from "../../components/Title";
import styles from "./Invitation.module.css";

/** The end of the programme: the date that is not on it yet. */
export function Invitation({ lang }: { lang: Lang }) {
  const en = lang === "en";

  return (
    <aside className={styles.invitation}>
      <Reveal as="p" className="kicker">
        {en ? "A date of your own" : "Ваша дата"}
      </Reveal>
      <Title as="h2" className={styles.title}>
        {en ? "The next one could be yours" : "Следващата може да е вашата"}
      </Title>
      <Reveal index={2}>
        <Link to="/contact" className="btn">
          {en ? "Ask about a date" : "Питайте за дата"}
        </Link>
      </Reveal>
    </aside>
  );
}
