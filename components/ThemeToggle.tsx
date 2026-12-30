"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => { window.removeEventListener("storage", onStoreChange); observer.disconnect(); };
}

function getSnapshot() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot() { return "light"; }

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const dark = theme === "dark";
  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }
  return <button type="button" onClick={toggle} className="theme-toggle grid h-9 w-9 place-items-center border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]" aria-label={dark ? "حالت روشن" : "حالت تاریک"}>{dark?<Sun size={15}/>:<Moon size={15}/>}</button>;
}
