"use client";

import { useState } from "react";
import { LineIcon } from "./LineIcon";

/** Copies a text (e.g. the address for a GPS) and confirms it in a live region. */
export function CopyButton({ text, label = "Copier l’adresse", done: doneLabel = "Adresse copiée", className = "access-card__copy" }: { text: string; label?: string; done?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2500);
        } catch {
          setDone(false);
        }
      }}
    >
      <LineIcon name="copy" />
      <span aria-live="polite">{done ? doneLabel : label}</span>
    </button>
  );
}
