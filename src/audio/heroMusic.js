import trackUrl from '../assets/sound effects/DITO_ANG_TINGIN_Remix_-_Grizzy_Bub_Nice1ne.mp3'

/*
 * The site's music, played through the Web Audio API.
 *
 * Why not an <audio> element: seeking an mp3 is only approximate (it landed
 * about a second early), and play()/pause() calls racing each other made some
 * hovers silent. Here the track is decoded once up front, so playback starts
 * at exactly START_AT seconds. Each play creates a fresh "voice" (source +
 * its own gain); pausing records the exact position, fades that voice out and
 * stops it — all scheduled on the audio clock, so a laggy page can't delay the
 * stop or let the song run on — and playing starts a new voice from the
 * recorded position, so the song resumes exactly where it left off.
 *
 * It lives at module level so it survives the hero being removed after the
 * visitor clicks "view my portfolio" — once they do, it keeps playing, and the
 * MusicPlayer widget takes over with pause / seek / mute controls.
 */
export const TRACK_TITLE = 'Dito Ang Tingin (Remix)'

const START_AT = 5 // seconds into the track
const VOLUME = 0.8
const FADE_IN = 0.06 // time constant of a voice's fade-in, in seconds
const FADE_OUT = 0.015 // …and of its fade-out
const STOP_AFTER = 0.09 // seconds (audio clock) until a faded-out voice is stopped

let ctx = null
let master = null // overall volume / mute
let fader = null // scroll fade into the Honest section (1 = full)
let scrollFaded = false // paused by that fade, so scrolling back resumes it
let wasPastEnd = false
let analyser = null
let buffer = null
let voice = null // the currently playing { src, gain }, or null when paused
let wanted = false // should the music be audible right now?
let committed = false // has the visitor entered the portfolio?
let muted = false
// Where in the track we are: position = anchorPos + (audio clock - anchorTime).
let anchorTime = 0
let anchorPos = START_AT

// ── tiny store so React can follow the state (useSyncExternalStore) ──────────
const listeners = new Set()
let snapshot = { committed: false, playing: false, muted: false, duration: 0, locked: false }

function emit() {
  snapshot = {
    committed,
    playing: wanted,
    muted,
    duration: buffer ? buffer.duration : 0,
    // The browser is still holding audio back until the visitor clicks or presses a key.
    locked: !!ctx && ctx.state !== 'running',
  }
  listeners.forEach((l) => l())
}
export const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const getSnapshot = () => snapshot

// ── engine ───────────────────────────────────────────────────────────────────
// Browsers keep audio locked until the visitor clicks or presses a key (hovering
// doesn't count). On that first interaction, unlock it — it starts playing right
// away if they're hovering a button, and every later hover just works.
const unlock = () => {
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

function init() {
  // A closed context (e.g. left over from a dev-server hot reload) can never
  // play again — drop it and build a fresh one.
  if (ctx && ctx.state === 'closed') {
    ctx = null
    voice = null
  }
  if (ctx) return
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  ctx = new Ctx()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : VOLUME
  analyser = ctx.createAnalyser()
  analyser.fftSize = 128
  analyser.smoothingTimeConstant = 0.78
  analyser.connect(master) // measured before the volume, so bars show the music itself
  fader = ctx.createGain()
  master.connect(fader)
  fader.connect(ctx.destination)

  if (buffer) {
    // Already decoded earlier; buffers aren't tied to a context.
    if (wanted) startVoice(anchorPos)
  } else {
    const thisCtx = ctx
    fetch(trackUrl)
      .then((r) => r.arrayBuffer())
      .then((data) => thisCtx.decodeAudioData(data))
      .then((decoded) => {
        buffer = decoded
        if (wanted && ctx === thisCtx) startVoice(anchorPos)
        emit()
      })
      .catch((err) => console.warn('Music failed to load:', err))
  }

  ctx.onstatechange = emit
  window.addEventListener('pointerdown', unlock, { capture: true })
  window.addEventListener('keydown', unlock, { capture: true })
}

function startVoice(offset) {
  if (voice || !buffer) return
  const gain = ctx.createGain()
  gain.gain.value = 0
  const src = ctx.createBufferSource()
  src.buffer = buffer
  // Loop the part after the intro we skipped.
  src.loop = true
  src.loopStart = START_AT
  src.loopEnd = buffer.duration
  src.connect(gain)
  gain.connect(analyser)
  src.start(0, offset)
  gain.gain.setTargetAtTime(1, ctx.currentTime, FADE_IN)
  voice = { src, gain }
  anchorTime = ctx.currentTime
  anchorPos = offset
}

// Fade the current voice out and stop it, on the audio clock.
function releaseVoice() {
  if (!voice) return
  const { src, gain } = voice
  voice = null
  const now = ctx.currentTime
  try {
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0, now, FADE_OUT)
    src.stop(now + STOP_AFTER)
  } catch {
    // context already closed: nothing left to stop
  }
  src.onended = () => {
    src.disconnect()
    gain.disconnect()
  }
}

// Remember exactly where we are, then silence the music.
function pauseNow() {
  wanted = false
  anchorPos = getPosition()
  releaseVoice()
  emit()
}

// Load the track now so the first hover is instant.
export function preloadMusic() {
  init()
}

export function playMusic() {
  init()
  if (!ctx) return
  wanted = true
  ctx.resume().catch(() => {})
  startVoice(anchorPos) // from where it was paused (START_AT the first time)
  emit()
}

// Hover out: pause, so the music resumes from the same spot — unless the
// visitor has already moved on to the portfolio.
export function pauseMusic() {
  if (committed || !ctx) return
  pauseNow()
}

// Stop music that a hover started after the visitor had moved on (the contact
// buttons), keeping the spot for next time.
export function stopMusic() {
  if (ctx && wanted) pauseNow()
}

// Let the music gently finish as the portfolio intro comes into view.
export function fadeOutMusic(seconds = 2) {
  if (!ctx || !wanted) return
  if (!voice) {
    pauseNow() // Also cancel playback that is still waiting for the track to load.
    return
  }
  if (voice.fading) return
  const fadingVoice = voice
  const { src, gain } = fadingVoice
  fadingVoice.fading = true
  const now = ctx.currentTime
  gain.gain.cancelAndHoldAtTime(now)
  gain.gain.linearRampToValueAtTime(0, now + seconds)
  src.stop(now + seconds)
  src.onended = () => {
    if (voice === fadingVoice) {
      anchorPos = getPosition()
      voice = null
      wanted = false
      emit()
    }
    src.disconnect()
    gain.disconnect()
  }
}

// Scroll fade: `level` runs 1 → 0 as the Honest section scrolls into view.
// The music pauses once it reaches 0 (`pastEnd`) and picks up again if the
// visitor scrolls back above that point.
export function setScrollFade(level, pastEnd) {
  if (!ctx || !fader) return
  const now = ctx.currentTime
  const crossed = pastEnd && !wasPastEnd
  wasPastEnd = pastEnd
  if (pastEnd && !crossed) return // only act once, on the way out
  fader.gain.cancelScheduledValues(now)
  if (pastEnd) {
    if (wanted) {
      scrollFaded = true
      pauseNow()
    }
    fader.gain.setValueAtTime(1, now) // a manual play later is at full volume
    return
  }
  fader.gain.setTargetAtTime(level, now, 0.05)
  if (scrollFaded && level > 0) {
    scrollFaded = false
    playMusic()
  }
}

// "view my portfolio" was clicked: a click always unlocks audio, and from here
// on the music plays regardless of hovering (the player widget now owns it).
export function keepPlaying() {
  committed = true
  playMusic()
}

// "view my portfolio" with the sound switched off: move on in silence (the
// player widget shows, paused).
export function commitSilently() {
  committed = true
  if (ctx && wanted) pauseNow()
  emit()
}

// ── controls used by the MusicPlayer widget ─────────────────────────────────
export function togglePlayback() {
  if (!ctx) return
  scrollFaded = false
  if (wanted) pauseNow()
  else playMusic()
}

export function toggleMute() {
  muted = !muted
  if (ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.05)
  }
  emit()
}

// Current position in the track, in seconds.
export function getPosition() {
  if (!ctx || !buffer || !voice) return anchorPos
  const pos = anchorPos + (ctx.currentTime - anchorTime)
  if (pos < buffer.duration) return pos
  const loop = buffer.duration - START_AT
  return START_AT + ((pos - START_AT) % loop)
}

export function seekTo(seconds) {
  if (!ctx || !buffer) return
  const to = Math.min(Math.max(seconds, 0), buffer.duration - 0.05)
  anchorPos = to
  if (!wanted) return // paused: just move the resume point
  // Crossfade into a new voice at the new spot.
  releaseVoice()
  startVoice(to)
}

// Fills `out` (Uint8Array) with the current frequency levels, 0–255.
export function getLevels(out) {
  if (analyser && wanted) analyser.getByteFrequencyData(out)
  else out.fill(0)
}
export const LEVEL_BINS = 64 // analyser.frequencyBinCount for fftSize 128

// Dev server hot reloads replace this module while the old copy's audio keeps
// playing with nothing left to stop it. Shut the old copy down.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener('pointerdown', unlock, { capture: true })
    window.removeEventListener('keydown', unlock, { capture: true })
    ctx?.close().catch(() => {})
  })
}
