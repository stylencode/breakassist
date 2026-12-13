"use client";
import { useEffect, useState } from "react"

/**
 * Chrome, Edge and Samsung Internet fire `beforeinstallprompt` once, early in the page"s life, when
 * BreakAssist can be installed. We catch it here at startup (this module is imported by the welcome page and the root page) so
 * the landing page"s Install button can show the browser"s own install dialog later.
 * Safari on iPhone never fires it, so the page shows Share → Add to Home Screen steps instead.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    installed = true
    notify()
  })
}

export type Platform = "ios" | "android" | "desktop"

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "desktop"
  const ua = navigator.userAgent
  // iPadOS reports itself as a Mac, so also check for a touch screen
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios"
  if (/Android/.test(ua)) return "android"
  return "desktop"
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function useInstallPrompt() {
  const [, force] = useState(0)
  // Render the same thing as the server first; read standalone mode only after mounting.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])

  return {
    /** true when the browser can show its own install dialog right now */
    canPrompt: deferred !== null,
    installed: mounted && (installed || isStandalone()),
    /** Shows the browser"s install dialog. Resolves true if the person accepted. */
    prompt: async () => {
      if (!deferred) return false
      const e = deferred
      deferred = null
      await e.prompt()
      const { outcome } = await e.userChoice
      notify()
      return outcome === "accepted"
    },
  }
}
