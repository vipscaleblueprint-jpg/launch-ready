/*
 * English lyrics for "Dito Ang Tingin (Remix)", shown one line at a time in
 * the lower left while the music plays on the landing page.
 *
 * Each line: `at` = when it starts being sung (seconds into the track, the
 * same clock as the player). A line shows until the next one starts, or for
 * `for` seconds if given. Add a line with empty text to clear the screen.
 */
const t = (m, s) => m * 60 + s

export const LYRICS = [
  { at: t(0, 4.6), text: 'Keep your eyes right here, right here’s where you look.' },
  { at: t(0, 7.02), text: 'Baby, keep your eyes right here, right here’s where you look.' },
  { at: t(0, 9.78), text: 'Baby, don’t look at anyone else, don’t you dare let go.' },
  { at: t(0, 13.19), text: 'Just watch how I’m making my move.' },
  { at: t(0, 15.43), text: 'Two, three, four, five, six, yeah.' },
  { at: t(0, 18.41), text: 'Keep your eyes right here so there’re no other chicks.' },
  { at: t(0, 21.17), text: 'Keep your eyes right here, right here’s where you look.' },
  { at: t(0, 23.59), text: 'Baby, keep your eyes right here, right here’s where you look.' },
  { at: t(0, 26.35), text: 'Baby, don’t look at anyone else, don’t you dare let go.' },
  { at: t(0, 29.77), text: 'Just watch how I’m making my move.' },
  { at: t(0, 32.17), text: 'Keep your eyes right here, don’t look at anyone else.' },
  { at: t(0, 35.09), text: 'I bring a different vibe whenever I walk by.' },
  { at: t(0, 37.67), text: 'Baby, I’m nothing like the ones from your past.' },
  { at: t(0, 40.48), text: 'Keep your eyes right here, I’m never gonna hurt you.' },
  { at: t(0, 42.76), text: 'Just making my moves to win.' },
  { at: t(0, 44.24), text: 'I’m betting it all, going all-in.' },
  { at: t(0, 45.58), text: 'Let’s make all our plans come true together,' },
  { at: t(0, 47.0), text: 'You’re mine and mine alone, no one else to share you with, so' },
  { at: t(0, 48.7), text: 'Keep your eyes right here, right here’s where you look.' },
  { at: t(0, 51.1), text: 'Baby, keep your eyes right here, right here’s where you look.' },
  { at: t(0, 53.86), text: 'Baby, don’t look at anyone else, don’t you dare let go.' },
  { at: t(0, 57.28), text: 'Just watch how I’m making my move.', for: 3 },
]
