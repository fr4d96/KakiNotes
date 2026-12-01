"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { DestinationQuiz } from "@/components/home/destination-quiz";

/**
 * "Browse by place" stays hidden until the reader finishes the "Not sure
 * where to start?" quiz. The quiz and the places list sit far apart on the
 * page, so a tiny context carries the one bit of state between them. The
 * server-rendered places section is passed in as `children`, so it stays a
 * Server Component. The result is not persisted: a reload starts hidden again.
 */
const PlacesRevealContext = createContext<{
  revealed: boolean;
  reveal: () => void;
} | null>(null);

export function PlacesRevealProvider({ children }: { children: ReactNode }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <PlacesRevealContext.Provider
      value={{ revealed, reveal: () => setRevealed(true) }}
    >
      {children}
    </PlacesRevealContext.Provider>
  );
}

/** Renders `children` only once the quiz has been completed. */
export function RevealedPlaces({ children }: { children: ReactNode }) {
  const ctx = useContext(PlacesRevealContext);
  if (!ctx?.revealed) return null;
  // Opacity + transform only; the .nf-reveal class is a no-op under
  // prefers-reduced-motion beyond a short fade.
  return <div className="nf-reveal">{children}</div>;
}

/** The destination quiz, wired to reveal the places list when it finishes. */
export function QuizRevealingPlaces({
  country,
  exploreHref,
}: {
  country: "new-zealand" | "malaysia";
  exploreHref: string;
}) {
  const ctx = useContext(PlacesRevealContext);
  return (
    <DestinationQuiz
      country={country}
      exploreHref={exploreHref}
      onComplete={ctx?.reveal}
    />
  );
}
