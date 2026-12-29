import { useEffect, useRef, useState } from 'react'
import { QUESTIONS, recommendationFor } from './launchPlan'

const number = (value) => String(value).padStart(2, '0')

function Recommendation({ plan, onRestart }) {
  return (
    <div className="plan-result">
      <h3 id="plan-recommendation" className="plan-card-title plan-advance-target" tabIndex={-1}>{plan.title}</h3>
      <h4 className="plan-deliverables-heading">Recommended deliverables</h4>
      <ol className="plan-deliverables">
        {plan.deliverables.map((deliverable) => <li key={deliverable}>{deliverable}</li>)}
      </ol>
      <div className="plan-service">
        <p><strong>{plan.service}</strong></p>
        <p>{plan.timeline}</p>
      </div>
      <p>You’ve identified what your business needs. Let’s talk about your project, refine the plan, and figure out how we can work together.</p>
      <a href="#contact" className="plan-contact">LET’S GET THIS STARTED →</a>
      <div className="plan-result-actions">
        <button type="button" onClick={onRestart}>Start over</button>
      </div>
    </div>
  )
}

export default function LaunchPlanSection() {
  const [answers, setAnswers] = useState({})
  const sectionRef = useRef(null)
  const headingRef = useRef(null)
  const browsingRadioOptions = useRef(false)

  const answered = QUESTIONS.filter(({ key }) => answers[key]?.length).length
  const plan = recommendationFor(answers)

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.15) entry.target.setAttribute('data-in', '')
        else if (!entry.isIntersecting) entry.target.removeAttribute('data-in')
      }
    }, { threshold: [0, 0.15] })

    for (const item of sectionRef.current.querySelectorAll('[data-reveal]')) observer.observe(item)
    return () => observer.disconnect()
  }, [])

  const selectAnswer = ({ key, multiple }, value, checked) => {
    setAnswers((current) => {
      if (!multiple) return { ...current, [key]: [value] }
      const previous = current[key] ?? []
      const next = checked ? [...previous, value] : previous.filter((answer) => answer !== value)
      return { ...current, [key]: next }
    })
  }

  const handleRadioKeyDown = (event) => {
    if (!event.key.startsWith('Arrow')) return

    // Native radio groups dispatch a click when an arrow key selects a new option.
    browsingRadioOptions.current = true
    requestAnimationFrame(() => { browsingRadioOptions.current = false })
  }

  const advanceFrom = (index) => {
    if (browsingRadioOptions.current) {
      browsingRadioOptions.current = false
      return
    }

    const nextQuestion = QUESTIONS[index + 1]
    const targetId = nextQuestion ? `plan-question-${nextQuestion.key}` : 'plan-recommendation'

    // The recommendation heading is rendered after the last answer is saved.
    requestAnimationFrame(() => {
      const target = sectionRef.current?.querySelector(`#${targetId}`)
      if (!target) return

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.focus({ preventScroll: true })
      // For the result, line up the whole card, not just its title.
      const view = nextQuestion ? target : target.closest('.plan-card')
      view.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'instant' : 'smooth' })
    })
  }

  const restart = () => {
    setAnswers({})
    headingRef.current.focus({ preventScroll: true })
    sectionRef.current.scrollIntoView({ block: 'start' })
  }

  return (
    <section ref={sectionRef} id="plan" aria-labelledby="plan-heading" className="plan relative w-full">
      <div className="plan-grid">
        <div>
          <header data-reveal="" className="plan-intro">
            <h2 id="plan-heading" ref={headingRef} tabIndex={-1}>Launch<br />Game Plan<span aria-hidden="true" className="dot-square" /></h2>
            <p>4 quick questions to find out what kind of support your business needs.</p>
          </header>

          {QUESTIONS.map((question, index) => (
            <div key={question.key} className="plan-interaction">
              <div className="plan-question-heading">
                <span className="plan-counter">{number(index + 1)}</span>
                <h3 id={`plan-question-${question.key}`} className="plan-advance-target" tabIndex={-1}>{question.title}</h3>
              </div>
              {question.multiple && (
                <p id={`plan-instruction-${question.key}`} className="plan-instruction">
                  {question.key === 'support' ? 'Choose one or more types of support.' : 'Select all that apply.'}
                </p>
              )}
              <fieldset
                className="plan-options"
                aria-labelledby={`plan-question-${question.key}`}
                aria-describedby={question.multiple ? `plan-instruction-${question.key}` : undefined}
              >
                {question.options.map(([value, label]) => (
                  <label key={value} className="plan-option">
                    <input
                      type={question.multiple ? 'checkbox' : 'radio'}
                      name={`plan-${question.key}`}
                      value={value}
                      checked={answers[question.key]?.includes(value) ?? false}
                      onChange={(event) => selectAnswer(question, value, event.target.checked)}
                      onClick={question.multiple ? undefined : () => advanceFrom(index)}
                      onKeyDown={question.multiple ? undefined : handleRadioKeyDown}
                      onKeyUp={question.multiple ? undefined : (event) => {
                        if (event.key !== ' ') return
                        event.preventDefault()
                        event.currentTarget.click()
                      }}
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
            </div>
          ))}
        </div>

        <div data-reveal="card" className="plan-card plan-advance-target">
          <div className="plan-card-header">
            <p>{plan ? 'YOUR RECOMMENDED SUPPORT' : 'your launch game plan'}</p>
            <span className="font-bestie">Launch Ready!</span>
          </div>
          <p role="status" className="sr-only">
            {plan ? `Your recommendation is ready. ${plan.title}.` : `${answered} of ${QUESTIONS.length} answered`}
          </p>
          {plan ? (
            <Recommendation plan={plan} onRestart={restart} />
          ) : (
            <div className="plan-preview">
              <h3 className="plan-card-title">Your recommendation shows up here.</h3>
              <p>Answer all four questions to find the support that fits where you are.</p>
              <div className="plan-progress" aria-hidden="true">
                {QUESTIONS.map(({ key }) => <span key={key} data-answered={answers[key]?.length ? '' : undefined} />)}
              </div>
              <p className="plan-progress-label">{answered} of {QUESTIONS.length} answered</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
