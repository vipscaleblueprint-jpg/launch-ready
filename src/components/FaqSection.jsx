import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import useHistoryBack from '../hooks/useHistoryBack'
import useInView from '../hooks/useInView'
import useMagnet from '../hooks/useMagnet'
import { MOBILE_QUERY } from '../hooks/useMobile'
import { bookCall, HIRE_URL } from '../booking'
import { FAQS } from './faqData'

/*
 * FAQ: a column of question pills that fades away at the top and bottom and
 * loops through every question. Picking one blurs the column and shows the answer on
 * its own over the blur; a click anywhere (or Esc) goes back. The featured question
 * starts centred and highlighted until the visitor hovers or picks another.
 * Colours live in the `.faq-testimonials` rule in index.css. Sized in Canva px (`--u`).
 * Phones use this same component, resized by the `.mobile-root .faq` rules in
 * mobile/mobile.css. There only a middle strip of the column scrolls the
 * questions; swipes on either side of it scroll the page (`.faq-side`).
 */
const u = (n) => `calc(${n} * var(--u))`

const QUESTIONS = FAQS.map((faq) => faq.q)
// The featured question: centred in the list and highlighted there until
// the visitor hovers or picks another.
const FEATURED = QUESTIONS.indexOf('When can you start?')

// The hero's "Hire me" button: same size ratio, outline ring, hover colour and
// magnet pull, fading up when the answer opens. Own component so the magnet
// binds when it mounts.
const MAGNET = { padding: 100, strength: 8, stiffness: 170, damping: 16, tilt: 6 }

function HireCta() {
  const ref = useMagnet(MAGNET)
  return (
    <a
      ref={ref}
      href={HIRE_URL}
      target="_blank"
      rel="noreferrer"
      className="faq-cta cta-ring inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
      style={{
        marginTop: u(60),
        padding: '0 1.2em',
        height: '2.6em',
        borderRadius: u(10),
        // Inter's capitals sit high in the line; this centres them.
        paddingTop: u(3.15),
        fontSize: 'var(--fs-button)',
        letterSpacing: '-0.02em',
        boxShadow: `0 ${u(6)} ${u(21)} rgba(0,0,0,0.12)`,
      }}
      // Open the calendar without the click-anywhere-to-go-back.
      onClick={(event) => {
        event.stopPropagation()
        bookCall(event)
      }}
    >
      HIRE ME. LET&apos;S TALK!
    </a>
  )
}

export default function FaqSection() {
  const [sectionRef, inView] = useInView({ threshold: 0.3 })
  const [open, setOpen] = useState(null)
  const prevOpenRef = useRef(null)
  const [copies, setCopies] = useState(1)
  const listRef = useRef(null)
  const questionsRef = useRef(null)
  const backRef = useRef(null)
  const hintRef = useRef(null)

  // Keep enough repeated questions on both sides to fill the scroll window.
  useLayoutEffect(() => {
    const list = listRef.current
    const questions = questionsRef.current
    const update = () => {
      const height = questions.getBoundingClientRect().height
      if (!height || !list.clientHeight) return
      const needed = Math.ceil(list.clientHeight / height) + 1
      if (copies !== needed) {
        setCopies(needed)
        return
      }

      const featured = questions.children[FEATURED]
      // offsetTop excludes the question's entrance animation.
      const pill = featured.firstElementChild.getBoundingClientRect()
      const inset = pill.top - featured.getBoundingClientRect().top
      list.scrollTop = featured.offsetTop + inset + (pill.height - list.clientHeight) / 2
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(list)
    observer.observe(questions)
    return () => observer.disconnect()
  }, [copies])

  const wrapScroll = ({ currentTarget: list }) => {
    const questions = questionsRef.current
    const top = questions.offsetTop
    const height = questions.getBoundingClientRect().height
    const { scrollTop, clientHeight } = list
    if (!height || !clientHeight) return

    // Rebase an identical view once the main list has scrolled out of sight.
    if (scrollTop >= top + height || scrollTop + clientHeight <= top) {
      const cycles = Math.floor((scrollTop + clientHeight / 2 - top) / height)
      list.scrollTop = scrollTop - cycles * height
    }
  }

  const openAnswer = (event, index) => {
    const clickedList = event.currentTarget.closest('ul')
    const questions = questionsRef.current
    // Align the original question with the clicked copy for focus restoration.
    listRef.current.scrollTop += questions.getBoundingClientRect().top - clickedList.getBoundingClientRect().top
    setOpen(index)
    // On phones, give the answer the whole screen (the section may be only
    // partly scrolled into view).
    if (window.matchMedia(MOBILE_QUERY).matches) sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const close = () => setOpen(null)

  // The side layers sit over the questions, so hand a tap on to the one under it.
  const tapThrough = ({ clientX, clientY }) => {
    const under = document.elementsFromPoint(clientX, clientY)
    under.map((el) => el.closest('.faq-pill')).find(Boolean)?.click()
  }

  useHistoryBack(open !== null, close)

  useEffect(() => {
    if (open !== null) {
      prevOpenRef.current = open
      const back = window.matchMedia(MOBILE_QUERY).matches ? backRef.current : hintRef.current
      back?.focus({ preventScroll: true })
    } else if (prevOpenRef.current !== null) {
      const pill = questionsRef.current?.children[prevOpenRef.current]?.firstElementChild
      prevOpenRef.current = null
      requestAnimationFrame(() => pill?.focus({ preventScroll: true }))
    }
  }, [open])

  // On phones the answer fills the screen, so freeze the page behind it: scrolling
  // would slide the next section in under the answer. (scrollIntoView above still
  // works on a frozen scroller.)
  useEffect(() => {
    if (open === null || !window.matchMedia(MOBILE_QUERY).matches) return
    let scroller = sectionRef.current?.parentElement
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
    if (!scroller) return
    const previous = scroller.style.overflowY
    scroller.style.overflowY = 'hidden'
    return () => {
      scroller.style.overflowY = previous
    }
  }, [open, sectionRef])

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-labelledby="faq-heading"
      className="faq relative flex w-full flex-col items-center overflow-hidden"
      data-in={inView || undefined}
      data-open={open !== null || undefined}
      onKeyDown={(e) => e.key === 'Escape' && open !== null && close()}
      style={{ paddingBottom: u(10) }}
    >
      <div className="faq-body relative flex min-h-0 w-full flex-1 flex-col items-center" inert={open !== null}>
        <div className="faq-head text-center">
          <h2
            id="faq-heading"
            className="faq-title inline-block font-black uppercase"
            style={{ fontSize: 'var(--fs-title)', letterSpacing: '-0.07em', lineHeight: 1 }}
          >
            <span aria-hidden="true" className="faq-title-script font-smooth font-normal normal-case tracking-normal">
              questions
            </span>
            Let&apos;s clear
            <br />
            a few things up<span aria-hidden="true" className="dot-square text-brand-red-dark" />
          </h2>
          <p style={{ marginTop: u(40), fontSize: 'var(--fs-lead)', letterSpacing: '-0.045em', lineHeight: 1.03 }}>
            I know you&apos;ve got questions. I&apos;ve probably been asked them before, too!{' '}
            <br />
            Here&apos;s everything you might want to know about working with me.
          </p>
        </div>
        <div className="faq-window relative flex min-h-0 w-full flex-1 flex-col items-center">
          <div
            ref={listRef}
            className="faq-list no-scrollbar relative min-h-0 max-w-full flex-1 self-center overflow-y-auto"
            style={{ marginTop: u(40), marginBottom: u(30), paddingInline: u(28) }}
            onScroll={wrapScroll}
          >
            {Array.from({ length: 2 * copies + 1 }, (_, index) => {
              const cycle = index - copies
              const original = cycle === 0
              return (
                <ul
                  key={cycle}
                  ref={original ? questionsRef : undefined}
                  aria-hidden={!original || undefined}
                  className="flex flex-col items-center"
                  style={{ gap: 0 }}
                >
                  {QUESTIONS.map((question, i) => (
                    <li key={question} className="faq-item shrink-0" style={{ '--d': `${Math.min(i, 9) * 60}ms`, paddingBlock: u(9) }}>
                      <button
                        type="button"
                        className="faq-pill"
                        tabIndex={original ? undefined : -1}
                        data-featured={i === FEATURED || undefined}
                        style={{ fontSize: 'var(--fs-body)', padding: `${u(16)} ${u(38)}` }}
                        onClick={(event) => openAnswer(event, i)}
                      >
                        <span className="relative">{question}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            })}
          </div>
          <div aria-hidden="true" className="faq-side faq-side-left" onClick={tapThrough} />
          <div aria-hidden="true" className="faq-side faq-side-right" onClick={tapThrough} />
        </div>
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-label={QUESTIONS[open]}
          className="faq-answer absolute inset-0 flex cursor-pointer flex-col items-center justify-center"
          onClick={close}
        >
          <button
            ref={backRef}
            type="button"
            aria-label="Back to FAQ questions"
            className="faq-back hidden cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
            onClick={(event) => {
              event.stopPropagation()
              close()
            }}
          >
            <svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12H3m0 0 8-8m-8 8 8 8" />
            </svg>
          </button>
          <div className="faq-card text-center" style={{ width: u(1080), maxWidth: '100%', padding: `${u(17)} ${u(56)}` }}>
            <h3 className="font-bold" style={{ fontSize: 'var(--fs-h3)', lineHeight: 1.25, textWrap: 'balance' }}>{QUESTIONS[open]}</h3>
            {FAQS[open].a.split('\n\n').map((paragraph, i) => (
              <p
                key={paragraph}
                style={{ marginTop: i === 0 ? u(34) : u(26), fontSize: 'var(--fs-body)', lineHeight: 1.6, textWrap: 'pretty' }}
              >
                {paragraph}
              </p>
            ))}
            <HireCta />
          </div>
          <button
            ref={hintRef}
            type="button"
            className="faq-hint absolute cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          >
            click anywhere to go back &gt;
          </button>
        </div>
      )}
    </section>
  )
}
