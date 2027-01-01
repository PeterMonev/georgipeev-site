import { use, useEffect, type Context } from "react";
import {
  AskContext,
  InboxContext,
  LeaveContext,
  NotifyContext,
  type Ask,
  type Inbox,
  type Leave,
  type Loss,
  type Notify,
} from "./adminContext";

/** Every one of these lives in AdminFrame; outside it there is nothing to read. */
function useFrame<T>(context: Context<T | null>): T {
  const value = use(context);

  if (value === null) {
    throw new Error("The admin's hooks must be used inside <AdminFrame>");
  }

  return value;
}

export const useNotify = (): Notify => useFrame(NotifyContext);
export const useAsk = (): Ask => useFrame(AskContext);
export const useInbox = (): Inbox => useFrame(InboxContext);
export const useLeave = (): Leave => useFrame(LeaveContext);

/** Tells the frame to ask before this page is left with its changes unsaved. */
export function useUnsavedChanges(isDirty: boolean, loss?: Loss) {
  const { setDirty } = useLeave();
  const { title, text } = loss ?? {};

  useEffect(() => {
    setDirty(isDirty, title === undefined || text === undefined ? undefined : { title, text });
    return () => setDirty(false);
  }, [isDirty, title, text, setDirty]);
}
