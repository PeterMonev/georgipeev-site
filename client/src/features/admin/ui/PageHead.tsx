import type { ReactNode } from "react";
import { Link } from "react-router";
import a from "../../../styles/admin.module.css";
import { Icon } from "./Icon";

/** The top of every admin page: where you are, what it is, what can be done. */
export function PageHead({
  title,
  kicker,
  back,
  thing,
  children,
}: {
  title: string;
  kicker?: ReactNode;
  /** The list this page came out of. */
  back?: { to: string; label: string };
  /** What stands for this page: see components/things. */
  thing?: ReactNode;
  /** The actions that belong to the whole page. */
  children?: ReactNode;
}) {
  return (
    <header className={thing === undefined ? a.head : `${a.head} ${a.withThing}`}>
      <div className={a.titles}>
        {back !== undefined && (
          <Link to={back.to} className={a.back}>
            <Icon name="left" size={16} />
            {back.label}
          </Link>
        )}
        {kicker !== undefined && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
      </div>
      {children !== undefined && <div className={a.headActions}>{children}</div>}
      {thing !== undefined && <div className={a.thing}>{thing}</div>}
    </header>
  );
}
