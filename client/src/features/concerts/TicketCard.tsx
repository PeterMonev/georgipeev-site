import { useEffect, type ReactNode, type RefObject } from "react";
import { Link } from "react-router";
import { hasFinePointer, wantsCalm } from "../../lib/motion";
import { useSeen } from "../../lib/useSeen";
import styles from "./TicketCard.module.css";

/** One of the two pieces: where it leads, if anywhere, and what is printed on it. */
export type Piece = {
  /** A page of this site. */
  to?: string;
  /** Somewhere else. At most one of the two. */
  href?: string;
  print: ReactNode;
};

/**
 * A card ticket with a stub that tears off along the perforation.
 *
 * The card is a photograph-like render of real paper (art/ticket.py) and
 * everything on it is live text, multiplied into the paper the way ink is. It
 * is therefore sharp at any size, can be selected, translated and read out,
 * and costs no new picture for a new concert.
 *
 * Lengths in the stylesheets are centimetres of the card: see --cm there.
 */
export function TicketCard({
  body,
  stub,
  shape = "auto",
  torn = false,
}: {
  body: Piece;
  stub: Piece;
  /** Lying when there is room and standing when there is not, or always standing. */
  shape?: "auto" | "tall";
  /** The stub has been torn off and lies beside the rest. */
  torn?: boolean;
}) {
  const ref = useSeen<HTMLDivElement>();
  useTilt(ref);

  return (
    <div
      ref={ref}
      className={`${styles.ticket} ${shape === "tall" ? styles.tall : styles.auto}`}
      data-torn={torn || undefined}
    >
      <div className={styles.frame}>
        <div className={styles.sheet}>
          <PieceOf piece={body} className={styles.body} />
          <PieceOf piece={stub} className={styles.stub} />
        </div>
      </div>
    </div>
  );
}

function PieceOf({ piece, className }: { piece: Piece; className: string }) {
  const inside = (
    <>
      <span className={styles.paper} aria-hidden="true" />
      <div className={styles.print}>{piece.print}</div>
    </>
  );
  const names = `${styles.piece} ${className}`;

  if (piece.to !== undefined) {
    return (
      <Link to={piece.to} className={names}>
        {inside}
      </Link>
    );
  }

  if (piece.href !== undefined) {
    return (
      <a href={piece.href} target="_blank" rel="noopener noreferrer" className={names}>
        {inside}
      </a>
    );
  }

  return <div className={names}>{inside}</div>;
}

/**
 * The ticket leans a few degrees after the mouse, as if held by its edge.
 *
 * Set as two custom properties and eased by a transition in the stylesheet,
 * so React draws nothing again and the browser only moves a layer.
 */
function useTilt(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (element === null || !hasFinePointer() || wantsCalm()) return;

    const lean = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      element.dataset.held = "";
      element.style.setProperty("--lean-x", `${(-y * 5).toFixed(2)}deg`);
      element.style.setProperty("--lean-y", `${(x * 6).toFixed(2)}deg`);
    };
    const rest = () => {
      delete element.dataset.held;
    };

    element.addEventListener("pointermove", lean);
    element.addEventListener("pointerleave", rest);
    return () => {
      element.removeEventListener("pointermove", lean);
      element.removeEventListener("pointerleave", rest);
    };
  }, [ref]);
}
