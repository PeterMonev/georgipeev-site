import { Link } from "react-router";
import type { AdminOverview, Lang } from "../../api/types";
import { NO_PHOTOS, usePlaces } from "../../site/places";
import { useGallery } from "../gallery/useGallery";
import styles from "./DressingRoom.module.css";
import { Mirror } from "./Mirror";
import { steps } from "./steps";
import { Icon } from "./ui/Icon";

/** How many are shown before the rest wait their turn: a long list is not read. */
const AT_ONCE = 3;

/**
 * The first thing behind the sign-in: his mirror. One of its bulbs is lit for
 * everything on the site that is ready, and what stands beside it is what the
 * dark ones are waiting for.
 */
export function DressingRoom({ lang, day, title, overview }: { lang: Lang; day: string; title: string; overview: AdminOverview | null }) {
  const en = lang === "en";
  const all = overview === null ? [] : steps(overview, en);
  const left = all.filter((step) => !step.isDone);
  const done = all.length - left.length;

  return (
    <header className={styles.room}>
      <div className={styles.words}>
        <p className="kicker">{day}</p>
        <h1>{title}</h1>

        {overview !== null && (
          <>
            <p className={styles.lit}>
              {left.length === 0
                ? en
                  ? "Every bulb is lit. The site is ready."
                  : "Светят всички крушки. Сайтът е готов."
                : en
                  ? `${done} of ${all.length} bulbs are lit. For the rest:`
                  : done === 1
                    ? `Свети 1 крушка от ${all.length}. За останалите:`
                    : `Светят ${done} от ${all.length} крушки. За останалите:`}
            </p>

            {left.length > 0 && (
              <ul>
                {left.slice(0, AT_ONCE).map((step) => (
                  <li key={step.text}>
                    <Link to={step.to}>
                      <span>
                        {step.text}
                        <small>{step.why}</small>
                      </span>
                      <Icon name="right" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <HisMirror lang={lang} lit={all.map((step) => step.isDone)} className={styles.mirror} />
    </header>
  );
}

/** The mirror with the portrait from the site in it. */
export function HisMirror({ lang, lit, className }: { lang: Lang; lit?: readonly boolean[]; className?: string }) {
  const gallery = useGallery(lang);
  const photo = usePlaces(gallery.status === "ready" ? gallery.photos : NO_PHOTOS, lang)("about.portrait");
  return <Mirror photo={photo} lit={lit} className={className} />;
}
