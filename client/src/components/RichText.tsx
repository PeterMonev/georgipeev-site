import { Link } from "react-router";
import { readLinks } from "../lib/richText";

/** One paragraph typed in the admin, with the links in it made into links. */
export function RichText({ children }: { children: string }) {
  return (
    <p>
      {readLinks(children).map((piece, i) =>
        typeof piece === "string" ? (
          piece
        ) : piece.to.startsWith("/") ? (
          <Link key={i} to={piece.to}>
            {piece.text}
          </Link>
        ) : (
          <a key={i} href={piece.to} target="_blank" rel="noopener noreferrer">
            {piece.text}
          </a>
        ),
      )}
    </p>
  );
}
