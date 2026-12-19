import { useEffect, useState } from 'react';

/**
 * Số mili-giây còn lại tới `target` (chuỗi ISO), cập nhật mỗi giây.
 * `onEnd` được gọi khi đếm về 0 (truyền hàm ổn định — useCallback — để không gọi lặp lại).
 */
export function useCountdown(target: string | null | undefined, onEnd?: () => void) {
  const end = target ? Date.parse(target) : Number.NaN;
  const [now, setNow] = useState(() => Date.now());
  const remaining = Number.isNaN(end) ? 0 : Math.max(0, end - now);
  const running = remaining > 0;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!Number.isNaN(end) && !running) onEnd?.();
  }, [end, running, onEnd]);

  return remaining;
}

/** 93784000 => { days: 1, hours: 2, minutes: 3, seconds: 4 } */
export function countdownParts(ms: number) {
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
