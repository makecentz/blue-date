"use client";

import { useSyncExternalStore } from "react";

type DateDetails = { title: string; venue: string; starts: string };
/** Keep in step with BridgeMessage in ios/BlueDate/Bridge.swift. */
type Message =
  | { type: "haptic"; style: "tap" | "success" }
  | ({ type: "calendar" } & DateDetails)
  | ({ type: "checkIn" } & Partial<DateDetails>)
  | { type: "features" };

type AppWindow = Window & { webkit?: { messageHandlers?: { blueDate?: { postMessage(message: Message): void } } } };
const app = () => (window as AppWindow).webkit?.messageHandlers?.blueDate;

/** Asks the iPhone app to do something. Does nothing in a browser or the Android app. */
export function tellIPhone(message: Message) {
  app()?.postMessage(message);
}

const never = () => () => {};
/** Whether the page is running in the iPhone app. */
export const useIPhoneApp = () => useSyncExternalStore(never, () => Boolean(app()), () => false);
