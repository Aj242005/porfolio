"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Reveals `text` one character at a time. Returns the visible slice plus
 * whether it finished. `speed` is ms per character; set `run` false to pause.
 */
export function useTypewriter(text: string, speed = 18, run = true) {
  const [count, setCount] = useState(0);
  const done = count >= text.length;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!run || done) return;
    timer.current = setTimeout(() => setCount((c) => c + 1), speed);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [count, speed, run, done, text.length]);

  const finish = useCallback(() => setCount(text.length), [text.length]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return { shown: text.slice(0, count), done, finish };
}
