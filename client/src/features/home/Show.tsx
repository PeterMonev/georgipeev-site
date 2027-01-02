import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Lang, PhotoItem } from "../../api/types";
import { Embers } from "../../components/embers/Embers";
import type { Face } from "../../components/embers/fire";
import { Title } from "../../components/Title";
import { clamp, wantsCalm } from "../../lib/motion";
import { createProjector, poster, shapeFor, type Shape } from "./film/projector";
import { filmAt, SCORE, within } from "./film/score";
import styles from "./Show.module.css";

/** How many pictures the rehearsal takes, and how much of it can be seen. */
const REHEARSAL = 4;
const UNSEEN = "0.004";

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
export function Show({ lang, photos }: { lang: Lang; photos: readonly PhotoItem[] }) {
  const en = lang === "en";
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const [calm, setCalm] = useState(() => wantsCalm() || savesData());
  const [shape, setShape] = useState<Shape>(() => shapeFor(window.innerWidth, window.innerHeight));
  const [playing, setPlaying] = useState(false);
  // A phone may take the graphics card away from a page that was put aside,
  // and give it back later. Then everything is hung again from the beginning.
  const [take, setTake] = useState(0);
  const retell = useRef<() => void>(null);
  const face = useRef<Face>({ x: 0.5, y: 0.5, shown: 0 });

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
    if (projector === null) {
      // Without a graphics card there is nothing to play, and a page that
      // stands still for five screens with nothing playing is a broken one.
      setCalm(true);
      return;
    }
    const { film } = projector;
    const find = (name: string) => view.querySelector<HTMLElement>(`.${name}`)!;
    const parts = {
      film: find(styles.film),
      name: find(styles.name),
      words: find(styles.words),
      photo: find(styles.photo),
      last: find(styles.last),
    };
    let words: HTMLElement[] = [];
    let request = 0;
    let seen = false;
    let lost = false;
    let rehearsed = 0;
    let before = 0;
    let at = -1;
    // Measured when it changes and not when it is needed: asking in the middle
    // of a frame makes the browser lay the whole page out there and then.
    let width = 0;
    let height = 0;
    let travel = 1;
    let top = 0;
    const measure = () => {
      width = view.clientWidth;
      height = view.clientHeight;
      travel = show.offsetHeight - height;
      top = show.getBoundingClientRect().top + window.scrollY;
    };

    // What each part was last told. Only news is passed on, and only to the
    // part that it is about, so that nothing else has to be worked out again.
    const said = new Map<string, string>();
    const tell = (part: HTMLElement, key: string, name: string, value: string) => {
      if (said.get(key) === value) return;
      said.set(key, value);
      part.style.setProperty(name, value);
    };

    let told = "";
    const forget = () => {
      words = [...parts.words.querySelectorAll("span")];
      said.clear();
      told = "";
    };
    forget();
    retell.current = forget;

    const scrolled = () => clamp((window.scrollY - top) / travel);

    function tick(now: number) {
      request = requestAnimationFrame(tick);
      const elapsed = Math.min(0.1, (now - before) / 1000);
      before = now;

      // A wheel moves in steps and a camera does not. What is shown follows
      // the scroll a moment behind it, and lands exactly on it.
      const target = scrolled();
      if (at < 0) at = target;
      const moved = Math.abs(target - at) > 0.0001;
      at = moved ? at + (target - at) * (1 - Math.exp(-elapsed * 10)) : target;

      let t = filmAt(at);
      if (!lost) {
        t = projector!.show(t, elapsed);
        if (!seen && projector!.isReady()) {
          seen = true;
          setPlaying(true);
        }
      }

      // The first time a graphics card cuts a photograph to a circle, and lays
      // words over it, it stops to work out how. So it is asked to once at the
      // beginning, too faintly to be seen, and not in the middle of the scroll.
      if (seen && rehearsed <= REHEARSAL && at < SCORE.name[1] && parts.photo.querySelector("img")?.complete) {
        rehearsed++;
        if (rehearsed === 1) {
          parts.photo.style.cssText = `--photo: ${UNSEEN}; --s: 0.8; clip-path: circle(40%)`;
          parts.last.style.setProperty("--last", UNSEEN);
        } else if (rehearsed > REHEARSAL) {
          parts.photo.style.cssText = "";
          forget();
        }
      }

      // At rest only the record turns, and none of this has changed.
      const news = `${at} ${t} ${width} ${height}`;
      if (news === told) return;
      told = news;

      // The words and the photograph are the stylesheet's: it is told how far
      // each of them has come, and nothing else.
      const name = (1 - within(SCORE.name, at)).toFixed(3);
      tell(parts.film, "film name", "--name", name);
      tell(parts.name, "name", "--name", name);

      const wordsIn = (within([SCORE.words[0] - 0.03, SCORE.words[0] + 0.02], at) * (1 - within(SCORE.wordsGone, at))).toFixed(3);
      tell(parts.film, "film words", "--words-in", wordsIn);
      tell(parts.words, "words", "--words-in", wordsIn);
      // Each word comes up as the needle gets to it, three of them at a time.
      const sung = clamp((at - SCORE.words[0]) / (SCORE.words[1] - SCORE.words[0])) * (words.length + 3);
      words.forEach((word, i) => tell(word, `word ${i}`, "opacity", (0.13 + 0.87 * clamp((sung - i) / 3)).toFixed(2)));

      tell(parts.last, "last", "--last", within(SCORE.last, at).toFixed(3));

      // What cannot be seen must not be found by the keyboard or the mouse.
      const part = at < SCORE.name[1] ? "name" : at < SCORE.photo[0] ? "words" : at < SCORE.last[0] ? "photo" : "last";
      if (view!.dataset.part !== part) view!.dataset.part = part;
      // Said before leaving: a quick scroll back up would otherwise skip the
      // step on which it is gone, and leave it standing there half seen.
      face.current.shown = within(SCORE.photo, at);
      tell(parts.photo, "--photo", "--photo", face.current.shown.toFixed(3));
      if (at < SCORE.photo[0]) return;

      const scale = Math.max(width / film.width, height / film.height) * film.height;
      const label = projector!.label(t);
      const x = width / 2 + (label.x - film.width / film.height / 2) * scale;
      const y = height / 2 + (label.y - 0.5) * scale;
      // Past the end of the film the circle goes on by itself until it has
      // reached the corners of the screen, whatever shape the screen is.
      const corners = Math.hypot(width, height) / 2;
      const opened = within([0.79, 0.865], at);
      const radius = label.radius * scale * (1 - opened) + Math.max(corners * 1.02, label.radius * scale) * opened;

      const say = (name: string, value: string) => tell(parts.photo, name, name, value);
      say("--dark", (0.35 + 0.65 * within(SCORE.last, at)).toFixed(3));
      say("--x", `${x.toFixed(1)}px`);
      say("--y", `${y.toFixed(1)}px`);
      // Open past the corners it hides nothing, and a circle that hides nothing
      // still has to be cut out of every frame.
      say("clip-path", opened === 1 ? "none" : "circle(var(--r) at var(--x) var(--y))");
      say("--r", `${radius.toFixed(1)}px`);
      // The photograph is as large as the circle it is seen through, until it
      // fills the screen and only the circle goes on growing.
      say("--s", Math.min(1, Math.max((2 * radius) / height, (2 * radius) / width) * 1.01).toFixed(4));
    }

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(show);
    sizes.observe(view);

    // The first picture stands in again, and the words and the photograph go
    // on as before: they do not need the film.
    const lose = (event: Event) => {
      event.preventDefault();
      lost = true;
      setPlaying(false);
    };
    const regain = () => setTake((n) => n + 1);
    screen.addEventListener("webglcontextlost", lose);
    screen.addEventListener("webglcontextrestored", regain);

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
      retell.current = null;
      watcher.disconnect();
      sizes.disconnect();
      screen.removeEventListener("webglcontextlost", lose);
      screen.removeEventListener("webglcontextrestored", regain);
      cancelAnimationFrame(request);
      projector.close();
      setPlaying(false);
    };
  }, [calm, shape, take]);

  // In another language these are other words, and more or fewer of them.
  useEffect(() => retell.current?.(), [lang]);

  const photo = pick(photos, shape);
  useEffect(() => {
    // Wherever a picture is cut to fill a screen, its point of focus stays as
    // far across the screen as it was across the picture.
    face.current.x = photo?.focusX ?? 0.5;
    face.current.y = photo?.focusY ?? 0.5;
  }, [photo]);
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
          <Title className={styles.title}>{en ? "Georgi Peev" : "Георги Пеев"}</Title>
          <div className={styles.actions}>
            <Link to="/concerts" className="btn btn-main">
              {en ? "Concerts" : "Концерти"}
            </Link>
            <Link to="/songs" className="btn">
              {en ? "Songs" : "Песни"}
            </Link>
            {!calm && (
              <p className={styles.hint} aria-hidden="true">
                {en ? "Scroll and it plays" : "Превъртете и ще засвири"}
              </p>
            )}
          </div>
        </div>

        <p className={styles.words}>
          {words.map((word, i) => (
            <span key={i}>{word} </span>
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

        {/* In front of the pictures, for it is in the same air, and behind the
            words: on a letter or a button a flake is a speck of dirt. */}
        {!calm && <Embers over="stage" face={face} />}

        <div
          className={styles.last}
          // Reached with the keyboard from the top of the page, the link is
          // somewhere that has not been scrolled to yet. So it is taken there.
          onFocus={() => {
            const end = (section.current?.offsetTop ?? 0) + (section.current?.offsetHeight ?? 0) - window.innerHeight;
            if (!calm && window.scrollY < end - window.innerHeight) window.scrollTo({ top: end });
          }}
        >
          <h2>{en ? "Between opera and rock" : "Между операта и рока"}</h2>
          <Link to="/about" className="btn">
            {en ? "About Georgi" : "За Георги"}
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * The first photograph that was taken the way this screen is held. Of the
 * upright ones the second, when there is one: the first stands beside his
 * biography, further down the same page.
 */
function pick(photos: readonly PhotoItem[], shape: Shape): PhotoItem | null {
  const upright = shape === "tall";
  const held = photos.filter((photo) => photo.height > photo.width === upright);
  return (upright ? held[1] : undefined) ?? held[0] ?? photos[0] ?? null;
}

/** Asked for by the person in their browser, or forced on them by the signal. */
function savesData(): boolean {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return line?.saveData === true || /(^|-)2g$/.test(line?.effectiveType ?? "");
}
