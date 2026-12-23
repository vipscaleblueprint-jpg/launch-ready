/*
 * Thin wrapper around Meta Pixel's global `fbq` function so event tracking
 * never throws when the pixel is blocked (e.g. ad blockers) or still loading.
 */
export function trackPixel(eventName, params) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return
  if (params) {
    window.fbq('track', eventName, params)
  } else {
    window.fbq('track', eventName)
  }
}

export function trackCustomPixel(eventName, params) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return
  if (params) {
    window.fbq('trackCustom', eventName, params)
  } else {
    window.fbq('trackCustom', eventName)
  }
}
