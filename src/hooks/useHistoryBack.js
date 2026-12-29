import { useLayoutEffect, useRef } from 'react'

/*
 * Ties an open overlay (answer view, modal, zoomed card) to a browser history
 * entry so the Android/browser Back button closes the topmost overlay instead
 * of leaving the page. Closing the overlay via UI pops its entry back off.
 */
const SESSION = Math.random().toString(36).slice(2, 8)
const stack = []
let seq = 0
let listening = false

function handlePopState() {
  const currentToken = window.history.state?.__overlayToken
  while (stack.length > 0 && stack[stack.length - 1].token !== currentToken) {
    const entry = stack.pop()
    entry.onClose()
  }
}

function ensureListening() {
  if (listening || typeof window === 'undefined') return
  window.addEventListener('popstate', handlePopState)
  listening = true
}

export default function useHistoryBack(isOpen, onClose, { id, shouldSkipBack } = {}) {
  const onCloseRef = useRef(onClose)
  const shouldSkipBackRef = useRef(shouldSkipBack)

  useLayoutEffect(() => {
    onCloseRef.current = onClose
    shouldSkipBackRef.current = shouldSkipBack
  })

  useLayoutEffect(() => {
    if (!isOpen || typeof window === 'undefined') return
    if (id && stack.some((entry) => entry.id === id)) return

    ensureListening()
    const token = `overlay-${SESSION}-${++seq}`
    const prevState =
      window.history.state && typeof window.history.state === 'object' ? window.history.state : {}

    try {
      window.history.pushState({ ...prevState, __overlayToken: token }, '')
    } catch {
      return
    }

    const entry = {
      id,
      token,
      onClose: () => onCloseRef.current(),
    }
    stack.push(entry)

    return () => {
      const idx = stack.indexOf(entry)
      if (idx === -1) return
      stack.splice(idx, 1)
      if (!shouldSkipBackRef.current?.() && window.history.state?.__overlayToken === token) {
        window.history.back()
      }
    }
  }, [isOpen, id])
}
