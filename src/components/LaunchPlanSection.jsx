import { useEffect, useRef, useState } from 'react'

/*
 * "Launch Game Plan": five quick questions on the left, and on the right a
 * tilted white card that follows along and shows the kind of support that fits
 * once all five are answered. Nothing is sent anywhere.
 * Laid out on a 1920px-wide artboard (Canva px; `--u` = one px); it stacks into
 * one column on narrow screens (see `.plan` in index.css).
 */
const u = (n) => `calc(${n} * var(--u))`
// Entrance delay for a piece marked data-reveal or data-step.
const after = (ms) => ({ '--delay': `${ms}ms` })

// TODO(copy): the questions, answers and plans below are drafts.
const QUESTIONS = [
  {
    key: 'offer',
    title: 'What are you launching?',
    options: [
      ['course', 'Course'],
      ['coaching', 'Coaching'],
      ['digital', 'Digital product'],
      ['membership', 'Membership'],
    ],
  },
  {
    key: 'stage',
    title: 'Where is your offer right now?',
    options: [
      ['idea', 'Just an idea'],
      ['ready', 'No funnel yet'],
      ['live', 'Not converting'],
      ['selling', 'Ready to grow'],
    ],
  },
  {
    key: 'blocker',
    title: 'What is slowing you down the most?',
    options: [
      ['start', 'Where to start'],
      ['time', 'No time'],
      ['tech', 'The tech'],
      ['visuals', 'Visuals'],
      ['convert', 'Conversions'],
    ],
  },
  {
    key: 'traffic',
    title: 'How do people find you?',
    options: [
      ['social', 'Social media'],
      ['ads', 'Paid ads'],
      ['email', 'My email list'],
      ['none', 'Not much yet'],
    ],
  },
  {
    key: 'timing',
    title: 'When do you want to launch?',
    options: [
      ['month', 'Within a month'],
      ['quarter', 'In 1–3 months'],
      ['open', 'No date yet'],
    ],
  },
]

const PLANS = {
  strategy: {
    name: 'Launch plan & strategy',
    why: 'Before anything gets built, your offer needs a clear path from “interested” to “paid”.',
    steps: ['Shape your offer and who it’s for', 'Map the funnel and launch timeline', 'Outline the pages and emails you need'],
    service: 'Strategy + funnel planning',
  },
  build: {
    name: 'Your entire funnel, built',
    why: 'Your offer is there. It needs the pages and emails that sell it, without you building them at midnight.',
    steps: ['Opt-in, sales, checkout and thank-you pages', 'Every email in between', 'Integrations, payments and testing'],
    service: 'Funnel design + build',
  },
  tuneup: {
    name: 'Funnel tune-up',
    why: 'People are arriving but not buying, so we find where they drop off and fix that first.',
    steps: ['Review your pages and numbers', 'Rework the copy and design where people leave', 'Test it and relaunch'],
    service: 'Funnel review + redesign',
  },
  tech: {
    name: 'The tech stuff, handled',
    why: 'You shouldn’t lose launch week to settings and error messages.',
    steps: ['Domains, integrations and payments', 'Email automations', 'Start-to-finish testing'],
    service: 'Tech setup + automations',
  },
  creatives: {
    name: 'Launch creatives & reels',
    why: 'A good offer still has to stop the scroll, with visuals that look like they belong together.',
    steps: ['Creative direction for your launch', 'Ad and social graphics', 'Short-form reels'],
    service: 'AI creatives + social reels',
  },
}

function planFor({ stage, blocker }) {
  if (stage === 'idea' || blocker === 'start') return PLANS.strategy
  if (blocker === 'visuals') return PLANS.creatives
  if (blocker === 'tech') return PLANS.tech
  if (stage === 'live' || blocker === 'convert') return PLANS.tuneup
  return PLANS.build
}

export default function LaunchPlanSection() {
  const [answers, setAnswers] = useState({})
  const answered = Object.keys(answers).length
  const plan = answered === QUESTIONS.length ? planFor(answers) : null
  const sectionRef = useRef(null)

  // Each piece blurs in as it scrolls into view, and again next time.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // In once a little of it shows; out only when it has fully gone.
          if (entry.intersectionRatio >= 0.15) entry.target.setAttribute('data-in', '')
          else if (!entry.isIntersecting) entry.target.removeAttribute('data-in')
        }
      },
      { threshold: [0, 0.15] },
    )
    for (const item of sectionRef.current.querySelectorAll('[data-reveal]')) observer.observe(item)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} id="plan" aria-labelledby="plan-heading" className="plan relative w-full">
      <div className="plan-grid">
        <div>
          <h2
            id="plan-heading"
            className="font-black uppercase"
            style={{ fontSize: u(101), letterSpacing: '-0.07em', lineHeight: 0.93 }}
          >
            <span data-reveal="" className="block" style={after(0)}>Launch</span>
            <span data-reveal="" className="block" style={after(120)}>
              Game Plan<span className="text-[#222222]">.</span>
            </span>
          </h2>
          <p data-reveal="" style={{ marginTop: u(22), maxWidth: u(690), fontSize: u(30), lineHeight: 1.05, letterSpacing: '-0.04em', ...after(240) }}>
            5 quick questions to find out what kind of support your business needs.
          </p>

          <div className="border-t border-white/45" style={{ marginTop: u(28) }}>
            {QUESTIONS.map((question, i) => (
              <fieldset key={question.key} data-reveal="" className="plan-question" style={after(i < 4 ? 340 + i * 100 : 80)}>
                <legend className="font-bold" style={{ fontSize: u(28), letterSpacing: '-0.03em' }}>
                  <span className="text-white/55" style={{ marginRight: u(14), fontSize: u(21) }}>{`0${i + 1}`}</span>
                  {question.title}
                </legend>
                <div className="flex flex-wrap" style={{ gap: u(10), marginTop: u(13) }}>
                  {question.options.map(([value, label]) => (
                    <label key={value} className="plan-option">
                      <input
                        type="radio"
                        name={`plan-${question.key}`}
                        checked={answers[question.key] === value}
                        onChange={() => setAnswers((current) => ({ ...current, [question.key]: value }))}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div data-reveal="card" className="plan-card" style={after(200)} aria-live="polite">
          <div data-step="" className="flex items-center justify-between" style={after(550)}>
            <p className="font-bold text-brand-red" style={{ fontSize: u(24) }}>your launch game plan</p>
            <span className="font-bestie leading-none text-brand-red" style={{ fontSize: u(34) }}>Launch Ready!</span>
          </div>

          {plan ? (
            <div key={plan.name} className="plan-result">
              <h3 className="font-black" style={{ marginTop: u(26), fontSize: u(58), lineHeight: 1, letterSpacing: '-0.05em' }}>
                {plan.name}
              </h3>
              <p className="text-[#5c5c5c]" style={{ marginTop: u(18), fontSize: u(24), lineHeight: 1.4 }}>{plan.why}</p>
              <ol className="border-t-2 border-[#222222]" style={{ marginTop: u(24) }}>
                {plan.steps.map((step, i) => (
                  <li key={step} className="flex border-b border-black/10" style={{ padding: `${u(13)} 0`, gap: u(22), fontSize: u(23) }}>
                    <b className="text-brand-red">{i + 1}</b>
                    {step}
                  </li>
                ))}
              </ol>
              <p style={{ marginTop: u(18), fontSize: u(22) }}>
                <b>Support:</b> {plan.service}
              </p>
              {answers.timing === 'month' && (
                <p style={{ marginTop: u(6), fontSize: u(22) }}>Tight timeline: we&rsquo;d start with the pages you need to sell.</p>
              )}
              {answers.traffic === 'none' && (
                <p style={{ marginTop: u(6), fontSize: u(22) }}>We&rsquo;ll also plan how people will find your offer.</p>
              )}
              <div className="flex flex-wrap items-center justify-between" style={{ marginTop: u(28), gap: u(16) }}>
                <a
                  href="#contact"
                  className="bg-brand-red font-bold text-white transition-colors hover:bg-brand-red-dark"
                  style={{ padding: `${u(18)} ${u(30)}`, borderRadius: u(13), fontSize: u(24) }}
                >
                  Talk to me about this plan &rarr;
                </a>
                <span className="font-smooth leading-none text-brand-red" style={{ fontSize: u(46), rotate: '-9deg' }}>
                  xoxo,jen
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="cursor-pointer text-[#6b6b6b] underline underline-offset-4"
                style={{ marginTop: u(18), fontSize: u(19) }}
              >
                Start over
              </button>
            </div>
          ) : (
            <div>
              <h3 data-step="" className="font-black" style={{ marginTop: u(70), fontSize: u(58), lineHeight: 1, letterSpacing: '-0.05em', ...after(650) }}>
                Your game plan shows up here.
              </h3>
              <p data-step="" className="text-[#5c5c5c]" style={{ marginTop: u(22), fontSize: u(25), lineHeight: 1.45, ...after(750) }}>
                Answer all five and I&rsquo;ll point you to the kind of support that fits where you are.
              </p>
              <div data-step="" className="flex" aria-hidden="true" style={{ marginTop: u(90), gap: u(10), ...after(850) }}>
                {QUESTIONS.map((question) => (
                  <span
                    key={question.key}
                    className="flex-1 rounded-full transition-colors duration-300"
                    style={{ height: u(10), background: answers[question.key] ? '#d62236' : '#e7e2e0' }}
                  />
                ))}
              </div>
              <p data-step="" className="text-[#6b6b6b]" style={{ marginTop: u(16), fontSize: u(21), ...after(920) }}>
                {answered} of {QUESTIONS.length} answered
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
