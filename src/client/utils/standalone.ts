/** True when the site was opened from its Home Screen icon, without the browser's own buttons. */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as {standalone?: boolean}).standalone === true;
}
