"use client";

import { useEffect, useRef, useState } from "react";
import { calculateSubs, calculateViews } from "@/lib/growth";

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

/** Live subscribers using growth * (1 - 0.99999^(0.2 * elapsed since last upload)). */
export function LiveSubCounter({
  storedSubs,
  growth,
  gainGrowthTime,
  className = "",
}: {
  storedSubs: number;
  growth: number;
  gainGrowthTime: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(() =>
    calculateSubs({ subs: storedSubs, growth, gainGrowthTime })
  );

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setDisplay(calculateSubs({ subs: storedSubs, growth, gainGrowthTime }));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [storedSubs, growth, gainGrowthTime]);

  return (
    <span className={`live-counter ${className}`}>
      {Math.floor(display).toLocaleString("en-US")}
    </span>
  );
}

/** Live views using the existing linear views logic. */
export function LiveViewCounter({
  storedViews,
  growth,
  gainGrowthTime,
  className = "",
}: {
  storedViews: number;
  growth: number;
  gainGrowthTime: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(() =>
    calculateViews({ views: storedViews, growth, gainGrowthTime })
  );

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setDisplay(calculateViews({ views: storedViews, growth, gainGrowthTime }));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [storedViews, growth, gainGrowthTime]);

  return (
    <span className={`live-counter ${className}`}>
      {Math.floor(display).toLocaleString("en-US")}
    </span>
  );
}
