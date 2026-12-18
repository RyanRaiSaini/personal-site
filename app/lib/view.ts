"use client";

import { hasWebGL } from "./quality";
import { useWorld } from "./store";

// ------------------------------------------------------------------
// Switching from the flat match view to the 3D tour (the "3D tour"
// button in the top bar, and "Enter the 3D stadium" at the end of the
// match view).
//
// A browser can lose its 3D graphics while it runs: Chrome on a laptop
// woken from sleep can switch them off until it is restarted (seen on
// Ryan's laptop, 2026-12-18). The 3D world then cannot start, and the
// visitor used to land back on the match view with no word of why.
// Now they stay where they are and the match view says what to do
// (TourNotice.tsx).
// ------------------------------------------------------------------

export function enterTour(push: (href: string) => void) {
  const store = useWorld.getState();
  if (!hasWebGL()) {
    store.setNoTour("off");
    return;
  }
  try {
    localStorage.setItem("view", "tour");
  } catch {
    // Not remembered in private browsing
  }
  store.setNoTour(null);
  store.setMode("tour");
  push("/");
}
