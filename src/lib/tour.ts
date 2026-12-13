"use client";
const KEY = "ba-tour-seen";

/** Whether this device has seen the app tour (kept per device in localStorage). */
export function hasSeenTour(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // storage blocked: don't keep sending people to the tour
  }
}

export function markTourSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
}
