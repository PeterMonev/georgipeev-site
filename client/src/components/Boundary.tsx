import { Component, type ErrorInfo, type ReactNode } from "react";
import type { Lang } from "../api/types";
import styles from "./Boundary.module.css";

type Props = {
  lang: Lang;
  /** The page being shown. Another page is another chance. */
  path: string;
  children: ReactNode;
};

/**
 * What is left when a page breaks.
 *
 * Without this, one mistake anywhere takes everything off the screen, menu
 * included, and leaves the visitor looking at nothing. With it the mistake
 * stays on the page it is on. React has no hook for it: this is the one thing
 * that still has to be a class.
 */
export class Boundary extends Component<Props, { isBroken: boolean }> {
  state = { isBroken: false };

  static getDerivedStateFromError() {
    return { isBroken: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(previous: Props) {
    if (this.state.isBroken && previous.path !== this.props.path) this.setState({ isBroken: false });
  }

  render() {
    if (!this.state.isBroken) return this.props.children;

    const en = this.props.lang === "en";
    return (
      <section role="alert" className={styles.broken}>
        <p className="kicker">{en ? "Something broke" : "Нещо се счупи"}</p>
        <h1 className={styles.title}>{en ? "The string snapped" : "Скъса се струна"}</h1>
        <p className={styles.why}>
          {en
            ? "This page could not be shown. Loading it again usually helps."
            : "Тази страница не можа да се покаже. Обикновено помага да се зареди отново."}
        </p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          {en ? "Load it again" : "Зареди отново"}
        </button>
      </section>
    );
  }
}
