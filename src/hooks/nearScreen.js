/*
 * Helpers for work that only matters while an element is on (or close to) the
 * screen. The page scrolls inside its own panel, and every scroll-driven
 * section used to listen to every scroll event, measuring its layout, even
 * when it was screens away. Many sections doing that each frame is what makes
 * scrolling stutter, so they listen through `watchScroll` instead.
 */

// The panel that really scrolls the page (null: the window does).
export function scrollParent(el) {
  let parent = el.parentElement
  while (parent) {
    if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight + 1) {
      return parent
    }
    parent = parent.parentElement
  }
  return null
}

/*
 * Calls `onChange(near)` whenever `el` gets within `margin` screens of the
 * visible area (or leaves that zone). Returns a function that stops watching.
 */
export function observeNear(el, onChange, margin = 1) {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true)
    return () => {}
  }
  const observer = new IntersectionObserver(
    (entries) => onChange(entries[entries.length - 1].isIntersecting),
    { root: scrollParent(el), rootMargin: `${margin * 100}% 0px` },
  )
  observer.observe(el)
  return () => observer.disconnect()
}

/*
 * Runs `update` on scroll and resize, but only while `el` is within `margin`
 * screens of the visible area. It also runs once each time `el` enters or
 * leaves that zone, so whatever it draws is already in its end state (or back
 * at its start) by the time it is in view again. The caller does its own first
 * `update()`. Returns a function that stops everything.
 */
export function watchScroll(el, update, margin = 1) {
  let listening = false
  const options = { capture: true, passive: true }
  const stopListening = () => {
    if (!listening) return
    listening = false
    window.removeEventListener('scroll', update, options)
    window.removeEventListener('resize', update)
  }
  const stopObserving = observeNear(
    el,
    (near) => {
      if (near === listening) return
      if (near) {
        listening = true
        window.addEventListener('scroll', update, options)
        window.addEventListener('resize', update)
      } else {
        stopListening()
      }
      update()
    },
    margin,
  )
  return () => {
    stopObserving()
    stopListening()
  }
}
