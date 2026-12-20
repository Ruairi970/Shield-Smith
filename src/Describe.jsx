import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Feather, Lock, RefreshCw } from 'lucide-react'
import { Modal, Thumb, useApp } from './ui.jsx'
import { localDesigner } from './suggest.mjs'
import { validate } from './script.mjs'
import { prepare, failed } from './render.mjs'

const stories = [
  [
    'Northern explorer',
    'A northern explorer found a blue dragon. The house studies ancient magic and distant stars. Midnight blue, silver and pale gold, with a prominent star.',
  ],
  [
    'Coastal guardians',
    'Our family guarded a harbour for generations. A silver ship with a gold anchor on a dark blue field. No swords.',
  ],
  [
    'Forest hunters',
    'Forest hunters who took an oath to protect the old woods. A stag and a tree, forest green and gold. Keep it simple.',
  ],
]
export function Describe({ close }) {
  const { db, root, prefs, view, open, indexing } = useApp()
  const [text, T] = useState(''),
    [change, C] = useState(''),
    [keep, K] = useState(false)
  const [result, R] = useState(null),
    [selected, S] = useState(0),
    [busy, B] = useState(false),
    [error, E] = useState('')
  const [prior, P] = useState([])
  const item = result?.candidates[selected]
  const locks = root.layers.filter((l) => l.locked).length
  async function suggest(refine) {
    B(true)
    E('')
    try {
      const previous = refine ? { ...result.request, focus: item.focus } : null
      const parent = refine ? item.design : root
      const req = localDesigner.interpret(refine ? change : text, parent, db, {
        tags: prefs.tags,
        failed,
        lockBackground: keep,
        previous,
      })
      const next = localDesigner.generate(req, db, { failed })
      await Promise.all(next.candidates.map((c) => prepare(c.design, view.shape)))
      next.candidates = next.candidates.filter(
        (c) => !validate(c.design, db.catalog, db.colors, failed, db.local).errors.length,
      )
      if (!next.candidates.length) {
        E(
          next.warnings.join(' ') ||
            'These assets could not be loaded. Check Game content or try another motif.',
        )
        return
      }
      P(refine ? [...prior, { result, selected }].slice(-8) : [])
      R(next)
      S(0)
      C('')
    } catch {
      E('Unable to build a preview. Check game content or try a shorter description.')
    } finally {
      B(false)
    }
  }
  const status = indexing ? 'Indexing…' : busy ? 'Checking designs…' : 'Suggest designs'
  return (
    <Modal
      title="Describe your house"
      onClose={close}
      className={'describe ' + (item ? 'withChoices' : '')}
    >
      {!item ? (
        <>
          <p>Tell the story behind your arms. Include any symbols, colours or details to avoid.</p>
          <textarea
            autoFocus
            aria-label="House description"
            value={text}
            maxLength={2400}
            onChange={(e) => {
              T(e.target.value)
              E('')
            }}
            placeholder="Our ancestors sailed the northern seas. I want a silver ship under a single star, with no crown…"
          />
          <div className="storyIdeas">
            <h3>Try a story</h3>
            {stories.map(([title, value]) => (
              <button
                className="outline"
                key={title}
                onClick={() => {
                  T(value)
                  E('')
                }}
              >
                {title}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="check">
              <input
                type="checkbox"
                disabled={root.onlySubs}
                checked={keep}
                onChange={(e) => K(e.target.checked)}
              />
              Keep current background
            </label>
            {locks > 0 && (
              <small className="lockNote">
                <Lock />
                {locks} locked {locks === 1 ? 'layer' : 'layers'} kept
              </small>
            )}
          </div>
          <button
            className="primary"
            disabled={busy || indexing || !text.trim()}
            onClick={() => suggest(false)}
          >
            <Feather />
            {status}
          </button>
          <small>
            Offline suggestions use English keywords, story themes and your library tags.{' '}
            {db.local
              ? 'Only active game content is considered.'
              : 'Starter artwork is approximate. Link CK3 for your installed symbols.'}
          </small>
        </>
      ) : (
        <>
          <div className="choiceHead">
            <button
              disabled={busy}
              onClick={() => {
                R(null)
                C('')
                E('')
                K(false)
              }}
            >
              <ArrowLeft />
              Edit story
            </button>
            <span>{item.details}</span>
            {result.symbolism && <small className="meaning">{result.symbolism}</small>}
            <small>{db.local ? 'Linked library' : 'Starter artwork'}</small>
          </div>
          <div className="choiceGrid">
            {result.candidates.map((c, i) => (
              <button
                className={'choice ' + (selected === i ? 'picked' : '')}
                key={c.design.id}
                aria-pressed={selected === i}
                aria-label={c.title}
                disabled={busy}
                onClick={() => S(i)}
              >
                <div className="choiceArt">
                  <Thumb design={c.design} shape={view.shape} px={352} />
                  <span>
                    <Thumb design={c.design} shape={view.shape} px={36} />
                  </span>
                </div>
                <b>
                  {c.title}
                  {selected === i && <Check />}
                </b>
                <small>{c.reason}</small>
              </button>
            ))}
          </div>
          {result.warnings.map((w) => (
            <small className="caution" key={w}>
              {w}
            </small>
          ))}
          <div className="row revise">
            <input
              className="wide"
              aria-label="Refine the selected design"
              value={change}
              maxLength={600}
              placeholder="Try “make it darker”, “add a crown” or “remove the star”…"
              onChange={(e) => C(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && change.trim() && !busy) suggest(true)
              }}
            />
            <button className="outline" disabled={busy || !change.trim()} onClick={() => suggest(true)}>
              <RefreshCw />
              {busy ? 'Checking…' : 'Refine'}
            </button>
          </div>
          <div className="choiceActions">
            <label className="check">
              <input type="checkbox" checked={keep} onChange={(e) => K(e.target.checked)} />
              Keep this background when refining
            </label>
            {prior.length > 0 && (
              <button
                disabled={busy}
                onClick={() => {
                  R(prior.at(-1).result)
                  S(prior.at(-1).selected)
                  P(prior.slice(0, -1))
                  E('')
                  C('')
                }}
              >
                Undo refinement
              </button>
            )}
            <button className="primary" disabled={busy} onClick={() => open(item.design)}>
              Use this design
              <ArrowRight />
            </button>
          </div>
        </>
      )}
      {error && (
        <small role="alert" className="error">
          {error}
        </small>
      )}
    </Modal>
  )
}
