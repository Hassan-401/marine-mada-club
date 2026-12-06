"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** The site's origin in the browser ("" during server render) — for links staff copy or send. */
export function useOrigin() {
  return useSyncExternalStore(noop, () => window.location.origin, () => "");
}
