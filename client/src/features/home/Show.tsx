import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import type { ConcertListItem, Lang, PhotoItem } from "../../api/types";
import { Title } from "../../components/Title";
import { formatWhen } from "../../lib/dates";
import { clamp, wantsCalm } from "../../lib/motion";
import { createProjector, poster, shapeFor, type Shape } from "./film/projector";
import { filmAt, SCORE, within } from "./film/score";
import styles from "./Show.module.css";

/**
 * The top of the home page: a record that is played by scrolling.
 *
 * The page stands still while the camera comes down to the needle, follows the
 * groove as the words light up, rises above the record and goes in through its
 * label -- and the label turns out to be a photograph of him. From there the
 * page scrolls on as pages do.
 *
 * Everything said here is ordinary text in the page, in the order it is read.
 * The film behind it is decoration, and someone who has asked for less
 * movement, or is saving data, gets its first picture and the same words one
 * under another.
 */
export function Show({
  lang,
  photos,
  concert,
}: {
  lang: Lang;
  photos: readonly PhotoItem[];
  concert: ConcertListItem | null;
}) {
  const en = lang === "en";
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const [calm] = useState(() => wantsCalm() || savesData());
  const [shape, setShape] = useState<Shape>(() => shapeFor(window.innerWidth, window.innerHeight));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // Turning the phone on its side is a different film, not the same one cut
    // to a letterbox.
    const choose = () => setShape(shapeFor(window.innerWidth, window.innerHeight));
    window.addEventListener("resize", choose);
    return () => window.removeEventListener("resize", choose);
  }, []);

  useEffect(() => {
    const show = section.current;
    const view = stage.current;
    const screen = canvas.current;
    if (calm || show === null || view === null || screen === null) return;

    const projector = createProjector(screen, shape);
    const { film } = projector;
    let request = 0;
    let before = 0;
    let at = -1;
    let said = "";

    const scrolled = () => clamp(-show.getBoundingClientRect().top / (show.offsetHeight - view.offsetHeight));

    function tick(now: number) {
      request = requestAnimationFrame(tick);
      const elapsed = Math.min(0.1, (now - before) / 1000);
      before = now;

      // A wheel moves in steps and a camera does not. What is shown follows
      // the scroll a moment behind it, and lands exactly on it.
      const target = scrolled();
      if (at < 0) at = target;
      const moved = Math.abs(target - at) > 0.0001;
      at = moved ? at + (target - at) * (1 - Math.exp(-elapsed * 8)) : target;

      const t = filmAt(at);
      projector.show(t, elapsed);
      if (projector.isReady()) setPlaying(true);

      // The words and the photograph are the stylesheet's: it is told how far
      // each of them has come, and nothing else.
      const width = view!.clientWidth;
      const height = view!.clientHeight;
      // At rest only the record turns, and none of this has changed.
      const news = `${at} ${width} ${height}`;
      if (news === said) return;
      said = news;
      const scale = Math.max(width / film.width, height / film.height) * film.height;
      const label = projector.label(t);
      const x = width / 2 + (label.x - film.width / film.height / 2) * scale;
      const y = height / 2 + (label.y - 0.5) * scale;
      // Past the end of the film the circle goes on by itself until it has
      // reached the corners of the screen, whatever shape the screen is.
      const corners = Math.hypot(width, height) / 2;
      const opened = within([0.79, 0.865], at);
      const radius = label.radius * scale * (1 - opened) + Math.max(corners * 1.02, label.radius * scale) * opened;

      const say = (name: string, value: string) => view!.style.setProperty(name, value);
      say("--name", (1 - within(SCORE.name, at)).toFixed(4));
      say("--words", clamp((at - SCORE.words[0]) / (SCORE.words[1] - SCORE.words[0])).toFixed(4));
      say("--words-in", (within([SCORE.words[0] - 0.03, SCORE.words[0] + 0.02], at) * (1 - within(SCORE.wordsGone, at))).toFixed(4));
      say("--photo", within(SCORE.photo, at).toFixed(4));
      say("--next", within(SCORE.next, at).toFixed(4));
      say("--x", `${x.toFixed(1)}px`);
      say("--y", `${y.toFixed(1)}px`);
      say("--r", `${radius.toFixed(1)}px`);
      // The photograph is as large as the circle it is seen through, until it
      // fills the screen and only the circle goes on growing.
      say("--s", Math.min(1, Math.max((2 * radius) / height, (2 * radius) / width) * 1.01).toFixed(4));
      // What cannot be seen must not be found by the keyboard or the mouse.
      view!.dataset.part = at < SCORE.name[1] ? "name" : at < SCORE.photo[0] ? "words" : at < SCORE.next[0] ? "photo" : "next";
    }

    // Only while it is on the screen: scrolled past, it would go on turning
    // the record, and using the battery, for nobody.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (!entry.isIntersecting) return;
      projector.load();
      before = performance.now();
      request = requestAnimationFrame(tick);
    });
    watcher.observe(show);

    return () => {
      watcher.disconnect();
      cancelAnimationFrame(request);
      projector.close();
      setPlaying(false);
    };
  }, [calm, shape]);

  const photo = pick(photos, shape);
  const words = (
    en
      ? "Songs on a stage, a band behind them, and a voice you remember afterwards."
      : "Песни на сцена, живи музиканти зад тях и глас, който се помни после."
  ).split(" ");

  return (
    <section ref={section} className={styles.show} data-show data-calm={calm || undefined}>
      <div ref={stage} className={styles.stage} data-part="name">
        <div className={styles.film} aria-hidden="true">
          <img src={poster(shape)} alt="" fetchPriority="high" decoding="async" />
          {!calm && <canvas ref={canvas} className={playing ? styles.playing : undefined} />}
        </div>

        <div className={styles.name}>
          <p className="kicker">{en ? "Singer" : "Певец"}</p>
          <Title className={styles.title}>{en ? "Georgi Peev" : "Георги Пеев"}</Title>
          <div className={styles.actions}>
            <Link to="/concerts" className="btn">
              {en ? "Concerts" : "Концерти"}
            </Link>
            <Link to="/contact" className="btn btn-quiet">
              {en ? "Book him" : "Покани го"}
            </Link>
            {!calm && (
              <p className={styles.hint} aria-hidden="true">
                {en ? "Scroll to play it" : "Превърти, за да засвири"}
              </p>
            )}
          </div>
        </div>

        <p className={styles.words} style={{ "--n": words.length } as CSSProperties}>
          {words.map((word, i) => (
            <span key={i} style={{ "--w": i } as CSSProperties}>
              {word}{" "}
            </span>
          ))}
        </p>

        <div className={styles.photo}>
          {photo !== null && (
            <img
              src={photo.urls.large}
              srcSet={`${photo.urls.medium} 900w, ${photo.urls.large} 1600w`}
              sizes="100vw"
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              decoding="async"
              style={{ objectPosition: `${photo.focusX * 100}% ${photo.focusY * 100}%` }}
            />
          )}
        </div>

        <div
          className={styles.next}
          // Reached with the keyboard from the top of the page, the link is
          // somewhere that has not been scrolled to yet. So it is taken there.
          onFocus={() => {
            const end = (section.current?.offsetTop ?? 0) + (section.current?.offsetHeight ?? 0) - window.innerHeight;
            if (!calm && window.scrollY < end - window.innerHeight) window.scrollTo({ top: end });
          }}
        >
          {concert !== null ? (
            <>
              <p className="kicker">{en ? "Next on stage" : "Следващ концерт"}</p>
              <h2>{concert.venue}</h2>
              <p className={styles.when}>
                {concert.city} · {formatWhen(concert.startsAt, lang)}
              </p>
              <Link to={`/concerts/${concert.slug}`} className="btn">
                {en ? "About the evening" : "За вечерта"}
              </Link>
            </>
          ) : (
            <>
              <p className="kicker">{en ? "Live" : "На живо"}</p>
              <h2>{en ? "On your stage" : "На твоята сцена"}</h2>
              <Link to="/contact" className="btn">
                {en ? "Ask about a date" : "Попитай за дата"}
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** The first photograph that was taken the way this screen is held. */
function pick(photos: readonly PhotoItem[], shape: Shape): PhotoItem | null {
  const upright = shape === "tall";
  return photos.find((photo) => photo.height > photo.width === upright) ?? photos[0] ?? null;
}

/** Asked for by the person in their browser, or forced on them by the signal. */
function savesData(): boolean {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return line?.saveData === true || /(^|-)2g$/.test(line?.effectiveType ?? "");
}
