import { Link } from "react-router";
import type { Lang } from "../../api/types";
import { Flutes } from "../../components/things/Flutes";
import { Reveal } from "../../components/Reveal";
import { useWords } from "../../site/useWords";
import styles from "./Invitation.module.css";

/** The end of the programme: the date that is not on it yet. */
export function Invitation({ lang }: { lang: Lang }) {
  const t = useWords(lang);

  return (
    <Reveal as="aside" className={styles.invitation}>
      <div>
        <h2>{t("concerts.invite")}</h2>
        <p>{t("concerts.inviteText")}</p>
      </div>
      <Flutes sizes="300px" className={styles.flutes} />
      <Link to="/contact" className="btn btn-main">
        {t("site.enquire")}
      </Link>
    </Reveal>
  );
}
