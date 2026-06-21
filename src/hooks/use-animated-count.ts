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
    if (!active) {
      setValue(target);
      setIsComplete(true);
      return;
    }

    setValue(0);
    setIsComplete(false);

    let start: number | null = null;
    let frame = 0;

    const tick = (timestamp: number) => {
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

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, active, resetKey]);

  return { value, isComplete };
}
