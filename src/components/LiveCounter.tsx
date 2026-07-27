"use client";

import { useEffect, useRef, useState } from "react";

/** MDM-style live odometer that interpolates toward a target count. */
export function LiveCounter({
  value,
  growthPerSec = 0,
  className = "",
  decimals = 0,
}: {
  value: number;
  growthPerSec?: number;
  className?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(value);
  const baseRef = useRef({ value, at: Date.now() });

  useEffect(() => {
    baseRef.current = { value, at: Date.now() };
    setDisplay(value);
  }, [value]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const elapsed = (Date.now() - baseRef.current.at) / 1000;
      setDisplay(baseRef.current.value + growthPerSec * elapsed);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [growthPerSec, value]);

  const formatted =
    decimals > 0
      ? display.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.floor(display).toLocaleString("en-US");

  return <span className={`live-counter ${className}`}>{formatted}</span>;
}
