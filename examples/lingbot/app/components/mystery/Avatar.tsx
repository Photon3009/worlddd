"use client";

import { ACCENTS, type MysteryHost } from "../../lib/mystery";

// Crew are shown by their EMOJI ICON, not a photo — the portrait photos were
// dropped from the UI (they no longer match the cast names). The icon sits in
// a tinted circle in the host's accent color so each crew member still reads
// as distinct everywhere avatars appear (lobby cards, deduction board, feed).

export function Avatar({
  host,
  className = "",
  emojiClass = "text-base",
}: {
  host: MysteryHost;
  /** Sizing + ring + rounding classes (e.g. "h-14 w-14 rounded-full ring-2"). */
  className?: string;
  /** Emoji size for the icon. */
  emojiClass?: string;
}) {
  const a = ACCENTS[host.accent];
  return (
    <span
      className={`grid place-items-center ${a.bg} ${emojiClass} ${className}`}
      aria-label={host.crewName}
    >
      {host.icon}
    </span>
  );
}
