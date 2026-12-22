"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";

type Intent = "like" | "pass" | "hello";
type State = {
  liked: boolean;
  busy: boolean;
  begin: (intent: Intent) => boolean;
  finish: (success: boolean) => void;
};
const Interest = createContext<State | null>(null);

// A photo, prompt and profile all send the same single like. Acquire the
// lock synchronously so overlapping taps can never submit two paid actions.
export function InterestProvider({ sent, children }: { sent: boolean; children: ReactNode }) {
  const lock = useRef<Intent | null>(null);
  const [busy, setBusy] = useState(false);
  const [liked, setLiked] = useState(false);
  const [closed, setClosed] = useState(false);
  return (
    <Interest.Provider
      value={{
        busy: busy || closed,
        liked: liked || sent,
        begin(intent) {
          if (lock.current || closed || (intent !== "hello" && (liked || sent))) return false;
          lock.current = intent;
          setBusy(true);
          return true;
        },
        finish(success) {
          if (success) {
            if (lock.current === "like") setLiked(true);
            else setClosed(true);
          }
          lock.current = null;
          setBusy(false);
        },
      }}
    >
      {children}
    </Interest.Provider>
  );
}

export function useInterest() {
  const value = useContext(Interest);
  if (!value) throw new Error("Missing profile interaction state");
  return value;
}
