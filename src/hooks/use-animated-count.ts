"use client";

import { useEffect, useState } from "react";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

interface UseAnimatedCountOptions {
  duration?: number;
  active?: boolean;
  resetKey?: string | number;
}

export function useAnimatedCount(
  target: number,
  {
    duration = 2200,
    active = true,
    resetKey = 0,
  }: UseAnimatedCountOptions = {},
): { value: number; isComplete: boolean } {
  const [value, setValue] = useState(active ? 0 : target);
  const [isComplete, setIsComplete] = useState(!active);

  useEffect(() => {
    if (!active) return;

    let frame = 0;
    let start: number | null = null;
    let cancelled = false;

    const tick = (timestamp: number) => {
      if (cancelled) return;
      if (start === null) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      setValue(Math.round(easeOutCubic(progress) * target));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setValue(target);
        setIsComplete(true);
      }
    };

    frame = requestAnimationFrame(() => {
      if (cancelled) return;
      setValue(0);
      setIsComplete(false);
      frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [target, duration, active, resetKey]);

  if (!active) {
    return { value: target, isComplete: true };
  }

  return { value, isComplete };
}
