import { useEffect, useRef, useState } from "react";

const PULL_THRESHOLD = 82;

function isAtDocumentTop() {
  if (typeof window === "undefined") return false;
  return window.scrollY <= 0 && document.documentElement.scrollTop <= 0 && document.body.scrollTop <= 0;
}

function isInteractiveTarget(target) {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  return Boolean(target.closest("input, textarea, select, button, a, [contenteditable='true'], .consumer-dialog, [data-disable-pull-to-refresh]"));
}

/**
 * Runs a refresh callback after a deliberate downward pull at the top of a page.
 * Interactive controls and scrollable dialogs retain their normal touch behaviour.
 */
export function usePullToRefresh(onRefresh, { enabled = true, threshold = PULL_THRESHOLD } = {}) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startYRef = useRef(null);
  const distanceRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    const reset = () => {
      startYRef.current = null;
      distanceRef.current = 0;
      setPullDistance(0);
    };

    const handleStart = (event) => {
      if (refreshing || event.touches.length !== 1 || !isAtDocumentTop() || isInteractiveTarget(event.target)) {
        reset();
        return;
      }
      startYRef.current = event.touches[0].clientY;
      distanceRef.current = 0;
    };

    const handleMove = (event) => {
      if (startYRef.current == null || event.touches.length !== 1) return;
      const distance = event.touches[0].clientY - startYRef.current;
      if (distance <= 0) {
        reset();
        return;
      }
      // Prevent the browser's own overscroll only after the user has clearly
      // started the gesture. This keeps normal vertical scrolling untouched.
      if (distance > 8) event.preventDefault();
      const displayedDistance = Math.min(threshold + 22, Math.round(distance * 0.68));
      distanceRef.current = displayedDistance;
      setPullDistance(displayedDistance);
    };

    const handleEnd = () => {
      const shouldRefresh = distanceRef.current >= threshold;
      reset();
      if (!shouldRefresh || refreshing) return;
      setRefreshing(true);
      Promise.resolve(onRefreshRef.current?.())
        .catch(() => {})
        .finally(() => window.setTimeout(() => setRefreshing(false), 450));
    };

    window.addEventListener("touchstart", handleStart, { passive: true });
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleEnd, { passive: true });
    window.addEventListener("touchcancel", reset, { passive: true });
    return () => {
      window.removeEventListener("touchstart", handleStart);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
      window.removeEventListener("touchcancel", reset);
    };
  }, [enabled, refreshing, threshold]);

  return { pullDistance, refreshing, threshold };
}
