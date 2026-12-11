import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'

/*
 * FAQ: a column of question pills that fades away at the top and bottom and
 * scrolls for the rest. Picking one blurs the column and shows the answer on
 * a glass card; a click anywhere (or Esc) goes back. Colours live in the
 * `.faq` rule in index.css. Sized in Canva px (`--u`).
 */
const u = (n) => `calc(${n} * var(--u))`

// TODO(copy): placeholders only. Replace with the real questions and answers.
const QUESTIONS = [
  'What services do you offer?',
  'What platforms do you work with?',
  'Do you currently have room for new projects?',
  'When can you start?',
  'How much does a project cost?',
  'Are you open to working with agencies?',
  'How do you handle client requests and manage your work?',
  'What happens when you’re busy or unavailable?',
  'Which communication tools do you use?',
  'How do I send tasks to you?',
  'How long have you been building funnels?',
  'How far ahead should I prepare before launching?',
  'How long does it take to see results?',
  'Do you offer revisions?',
]

export default function FaqSection() {
  const [sectionRef, inView] = useInView({ threshold: 0.3 })
  const [open, setOpen] = useState(null)
  const listRef = useRef(null)
  const backRef = useRef(null)
  const pickedRef = useRef(null)

  // Start in the middle of the list, so it fades off in both directions.
  useEffect(() => {
    const list = listRef.current
    list.scrollTop = (list.scrollHeight - list.clientHeight) / 2
  }, [])

  const close = () => {
    setOpen(null)
    // once the list is usable again
    requestAnimationFrame(() => pickedRef.current?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    if (open === null) return
    backRef.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-labelledby="faq-heading"
      className="faq relative flex w-full flex-col items-center overflow-hidden"
      data-in={inView || undefined}
      data-open={open !== null || undefined}
      style={{ '--u': 'calc(0.8 * 100cqw / 1920)', height: 'max(100vh, 640px)', padding: `${u(90)} 0 ${u(60)}` }}
    >
      <div className="faq-body flex min-h-0 w-full flex-1 flex-col items-center" inert={open !== null}>
        <h2 id="faq-heading" className="leading-none font-bold" style={{ fontSize: u(78) }}>FAQ</h2>
        <ul
          ref={listRef}
          className="faq-list no-scrollbar flex min-h-0 flex-1 flex-col items-center overflow-y-auto"
          style={{ marginTop: u(40), gap: u(18), padding: `${u(120)} ${u(60)}` }}
        >
          {QUESTIONS.map((question, i) => (
            <li key={question} className="faq-item shrink-0" style={{ '--d': `${Math.min(i, 9) * 60}ms` }}>
              <button
                type="button"
                className="faq-pill"
                style={{ fontSize: u(27), padding: `${u(16)} ${u(38)}` }}
                onClick={(e) => {
                  pickedRef.current = e.currentTarget
                  setOpen(i)
                }}
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
        <p className="faq-hint" style={{ marginTop: u(30), fontSize: u(19) }}>Click a question for the answer ›</p>
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={QUESTIONS[open]}
          className="faq-answer absolute inset-0 flex cursor-pointer flex-col items-center justify-center"
          onClick={close}
        >
          <div className="faq-card text-center" style={{ width: u(1100), padding: `${u(64)} ${u(80)}`, borderRadius: u(30) }}>
            <h3 className="font-bold" style={{ fontSize: u(36), lineHeight: 1.3 }}>{QUESTIONS[open]}</h3>
            <p style={{ marginTop: u(26), fontSize: u(30), lineHeight: 1.55 }}>
              Placeholder answer: write the real reply to this question here, in two or three short sentences.
            </p>
          </div>
          <button
            ref={backRef}
            type="button"
            className="faq-hint absolute cursor-pointer"
            style={{ bottom: u(60), fontSize: u(19) }}
          >
            Click anywhere to go back ›
          </button>
        </div>
      )}
    </section>
  )
}
