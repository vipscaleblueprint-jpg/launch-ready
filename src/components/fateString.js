/*
 * The red string of fate, shared by "Let's be honest..." and the section
 * after it ("Here's everything I'm taking off your plate..."): it runs down
 * the right of the first and ends with its tassel level with the second's
 * heading. Each section draws its own part (split at SPLIT), so the tail
 * moves with the second section natively when that one pins.
 *
 * Artboard y is the first section's (1920 wide, Canva px).
 */
export const STRING = [
  [1799, -24], [1799, -7], [1797, 11], [1794, 34], [1788, 61], [1785, 84],
  [1784, 106], [1785, 124], [1791, 142], [1800, 160], [1805, 175], [1804, 189],
  // the loop: round to the right and back, overlapping the cord where it closes
  [1808, 200], [1819, 205], [1829, 212], [1832, 224], [1826, 234], [1814, 236],
  [1804, 229], [1801, 217], [1806, 203], [1798, 197], [1785, 197], [1772, 203],
  [1761, 214], [1753, 230], [1750, 250], [1749, 267], [1752, 284], [1761, 296], [1770, 302], [1779, 311],
  [1790, 320], [1799, 329], [1808, 338], [1814, 347], [1818, 359], [1820, 377],
  [1818, 395], [1815, 410], [1809, 425], [1803, 443], [1803, 459], [1806, 477],
  [1814, 495], [1821, 513], [1829, 531], [1830, 553], [1829, 576], [1824, 594],
  [1818, 618], [1812, 639], [1806, 663], [1803, 689], [1805, 712], [1809, 727],
  [1815, 745], [1822, 770], [1826, 800], [1824, 835], [1816, 870], [1808, 905],
  [1805, 945], [1810, 985], [1819, 1025], [1826, 1065], [1827, 1105],
  [1820, 1150], [1811, 1195], [1806, 1240], [1809, 1285], [1817, 1330],
  [1824, 1375], [1825, 1420], [1820, 1465], [1816, 1500],
  // …on into the next section, so the tassel hangs level with the bottom of
  // its heading ("Here's everything / I'm taking off your plate...")
  [1812, 1545], [1810, 1600], [1813, 1652], [1816, 1697],
]
export const STRING_TOP = -24
export const STRING_BOTTOM = 1697
// Where the first section ends and the second begins.
export const SPLIT = 1500
// The string's tip follows this point of the screen (0 = top, 1 = bottom).
export const STRING_ANCHOR = 0.72

// Artboard y the tip has grown to, given where the first section's artboard
// top would be (px, as if it weren't pinned) and px per artboard px.
export const stringTip = (originTop, unit) =>
  STRING_TOP + (window.innerHeight * STRING_ANCHOR - originTop) / unit
