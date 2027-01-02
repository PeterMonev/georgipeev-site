import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { Reveal } from "../../components/Reveal";
import styles from "./Invitation.module.css";

/** The end of the programme: the date that is not on it yet. */
export function Invitation({ lang }: { lang: Lang }) {
  const en = lang === "en";

  return (
    <Reveal as="aside" className={styles.invitation}>
      <div>
        <h2>{en ? "Georgi at your event" : "Георги на вашето събитие"}</h2>
        <p>{en ? "A concert, a celebration, a company evening." : "Концерт, празник или фирмена вечер."}</p>
      </div>
      <Link to="/contact" className="btn btn-main">
        {en ? "Send an enquiry" : "Изпратете запитване"}
      </Link>
    </Reveal>
  );
}
