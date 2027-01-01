import type { Lang, SongItem } from "../../api/types";
import { Sleeve } from "./Sleeve";
import styles from "./Songs.module.css";

/** One song as a row of a list, for the home page. Everything is in Sleeve. */
export function VideoCard({ song, lang, heading }: { song: SongItem; lang: Lang; heading?: "h2" | "h3" }) {
  return (
    <li className={styles.card}>
      <Sleeve song={song} lang={lang} heading={heading} />
    </li>
  );
}
