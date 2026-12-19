// Count once per opening after one uninterrupted second in the foreground.
export function observeListingView(record) {
  if (/bot|crawler|spider|facebookexternalhit|whatsapp|preview|meta-external/i.test(navigator.userAgent)) return;
  let timer;
  function stop() {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
  }
  function schedule() {
    clearTimeout(timer);
    if (document.visibilityState === "visible") {
      timer = setTimeout(() => {
        stop();
        record();
      }, 1000);
    }
  }
  document.addEventListener("visibilitychange", schedule);
  schedule();
  return stop;
}
