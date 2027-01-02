import { createContext } from "react";

/** Says in a corner how something went, and goes away by itself. */
export type Notify = {
  ok: (text: string) => void;
  bad: (text: string) => void;
};

/** What a confirmation asks. The buttons are verbs, never just "OK". */
export type Question = {
  title: string;
  text?: string;
  /** The word on the button that goes through with it: "Изтрий". */
  yes: string;
  /** What staying is called; "Отказ" when it is not given. */
  no?: string;
  /** Something is lost for good: the button says so with its colour. */
  isDanger?: boolean;
};

export type Ask = (question: Question) => Promise<boolean>;

/** How many enquiries nobody has read, shared by the menu and the inbox. */
export type Inbox = {
  unread: number;
  setUnread: (unread: number) => void;
};

/** What would be lost, in the words of the page that would lose it. */
export type Loss = { title: string; text: string };

export type Leave = {
  /** Called by a part of a page while it holds something that has not been saved. */
  setDirty: (who: string, isDirty: boolean, loss?: Loss) => void;
  /** True when nothing would be lost, or the person agreed to lose it. */
  mayLeave: () => Promise<boolean>;
};

export const NotifyContext = createContext<Notify | null>(null);
export const AskContext = createContext<Ask | null>(null);
export const InboxContext = createContext<Inbox | null>(null);
export const LeaveContext = createContext<Leave | null>(null);
