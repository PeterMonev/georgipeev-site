import type { CSSProperties, ElementType, ReactNode } from "react";
import { useSeen } from "../lib/useSeen";

/**
 * Something that arrives when it is scrolled to.
 *
 *   rise   comes up a little and into focus: text, rows, cards
 *   open   a picture uncovered from below, like a curtain going up
 *   line   a hairline drawn from the left
 *
 * index staggers the members of a list, so that they come one after another
 * and not as a block. It stops counting at eight: nobody waits for the ninth.
 */
export function Reveal({
  as: Tag = "div",
  how = "rise",
  index = 0,
  className,
  style,
  children,
}: {
  as?: ElementType;
  how?: "rise" | "open" | "line";
  index?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const ref = useSeen<HTMLElement>();

  return (
    <Tag
      ref={ref}
      data-reveal={how}
      className={className}
      style={{ ...style, "--i": Math.min(index, 8) } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
