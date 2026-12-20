"use client";

import { useState } from "react";
import { Explorer } from "./Explorer";
import { Freeroam } from "./freeroam/Freeroam";

type Props = { onBack: () => void; onPlay: () => void; webgl: boolean };

/** Explorar arranca en el freeroam; la parada Boxwork abre el sector 3D. Sin WebGL queda el sector en 2D. */
export function ExploreScreen({ onBack, onPlay, webgl }: Props) {
  const [view, setView] = useState<"map" | "sector">("map");
  const [visited, setVisited] = useState(false);
  if (!webgl || view === "sector")
    return <Explorer onBack={webgl ? () => (setVisited(true), setView("map")) : onBack} onPlay={onPlay} webgl={webgl} />;
  return <Freeroam onBack={onBack} onSector={() => setView("sector")} start={visited ? "route" : "globe"} />;
}
