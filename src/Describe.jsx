import { quotedMotto } from './armorial.mjs'
import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Feather, Lock, RefreshCw } from 'lucide-react'
import { Modal, Thumb, useApp } from './ui.jsx'
import { localDesigner } from './suggest.mjs'
import { failed } from './render.mjs'
import { roll, usable } from './houses.mjs'
import { suggestShields, pageOf } from './proofs.mjs'

const styles = [
  ['sigil', 'House sigil', 0],
  ['classic', 'Traditional', 8],
  ['ornate', 'Ornate', 2],
  ['minimal', 'Minimal', 3],
]
const stories = [
  [
    'Bellwater',
    'House Bellwater, keepers of the river crossing. Our ancestors guided travellers through the mist.',
  ],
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
export function Describe({ close, projects }) {
  const { db, root, prefs, previewMode, open, indexing, modal } = useApp()
  const [text, T] = useState(''),
    [change, C] = useState(''),
    [keep, K] = useState(false)
  const [result, R] = useState(null),
    [selected, S] = useState(0),
    [busy, B] = useState(false),
    [error, E] = useState('')
  const [prior, P] = useState([])
  const [keepColours, setKeepColours] = useState(false)
  const [style, setStyle] = useState('sigil')
  const previews = styles.every(([, , i]) => usable(roll[i], db, failed))
  const [pages, setPages] = useState([])
  const [page, setPage] = useState(0)
  const [picks, setPicks] = useState([])
  const used = new Set(pages.flatMap((batch) => batch.map((c) => c.key)))
  const more = result?.pool.filter((c) => !used.has(c.key)) || []
  async function browse(delta) {
    E('')
    const target = page + delta
    let batch = pages[target]
    if (!batch) {
      B(true)
      try {
        batch = await pageOf(more, db, previewMode.shape)
        if (!batch.length) throw Error('unavailable')
        setPages([...pages, batch])
      } catch {
        E('No further designs could be loaded. Check the active game content.')
        return
      } finally {
        B(false)
      }
    }
    R({ ...result, candidates: batch })
    setPage(target)
    const remembered = picks.slice()
    remembered[page] = selected
    setPicks(remembered)
    S(remembered[target] ?? 0)
  }
  const item = result?.candidates[selected]
  const locks = root.layers.filter((l) => l.locked).length
  async function suggest(refine) {
    B(true)
    E('')
    try {
      const previous = refine ? { ...(item.brief || result.request), focus: item.focus } : null
      const parent = refine ? item.design : root
      const req = localDesigner.interpret(refine ? change : text, parent, db, {
        tags: prefs.tags,
        exactColours: keepColours,
        failed,
        lockBackground: keep,
        previous,
        style: refine ? previous.style : style,
        shape: previewMode.shape,
      })
      const next = await suggestShields(req, db, previewMode.shape, projects)
      if (!next.candidates.length) {
        E(
          next.warnings.join(' ') ||
            'These assets could not be loaded. Check Game content or try another motif.',
        )
        return
      }
      P(refine ? [...prior, { result, selected, pages, page, keep, picks, keepColours }].slice(-8) : [])
      setPicks([])
      setPages([next.candidates])
      setPage(0)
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
          <p>
            Give a house name, homeland or founding deed. Include the figures and colours you want to
            keep or avoid.
          </p>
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
          <div className="styleChooser">
            <h3>Design style</h3>
            <div role="group" aria-label="Design style">
              {styles.map(([id, label, index]) => (
                <button
                  key={id}
                  aria-pressed={style === id}
                  onClick={() => setStyle(id)}
                  disabled={busy}
                >
                  {previews && <Thumb design={roll[index]} px={124} {...previewMode} />}
                  {label}
                </button>
              ))}
            </div>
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
            <label className="check">
              <input
                type="checkbox"
                checked={keepColours}
                onChange={(e) => setKeepColours(e.target.checked)}
              />
              Keep named colours
            </label>
            {locks > 0 && (
              <small className="lockNote">
                <Lock />
                {locks} locked {locks === 1 ? 'layer' : 'layers'} kept
              </small>
            )}
          </div>
          {!root.onlySubs &&
            /\b(?:cadet|branch|inherit\w*|younger (?:son|daughter)|(?:second|third) (?:son|daughter|child)|father’s|mother’s)\b/i.test(
              text,
            ) && (
              <button className="outline" disabled={busy || indexing} onClick={() => modal('cadet')}>
                Create a branch of {root.name}
              </button>
            )}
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
            {item.reading ? (
              <small className="meaning">{item.design.name}</small>
            ) : (
              result.symbolism && <small className="meaning">{result.symbolism}</small>
            )}
            <small>{db.local ? 'Linked library' : 'Starter artwork'}</small>
          </div>
          <div className="choiceGrid" style={{ '--options': result.candidates.length }}>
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
                  <Thumb design={c.design} {...previewMode} px={352} />
                  <span>
                    <Thumb design={c.design} {...previewMode} px={36} />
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
          {(pages.length > 1 || more.length > 0) && (
            <div className="browseDesigns">
              <button disabled={busy || !page} onClick={() => browse(-1)}>
                <ArrowLeft />
                Previous
              </button>
              <span>Set {page + 1}</span>
              <button
                disabled={busy || (!more.length && page === pages.length - 1)}
                onClick={() => browse(1)}
              >
                More designs
                <ArrowRight />
              </button>
            </div>
          )}
          {item.similar && (
            <small className="caution">
              At map size this looks close to “{item.similar}” in recent projects. A different field can
              set the houses apart.
            </small>
          )}
          {item.faint && (
            <small className="caution">
              The figure is hard to distinguish at map size. Try a lighter or darker field.
            </small>
          )}
          {item.adjusted && (
            <small className="caution">
              Some colours changed for contrast. Select Edit story → Keep named colours to preserve them.
            </small>
          )}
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
              placeholder="Try “add three stars”, “use a chevron” or “make it darker”…"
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
                  setKeepColours(prior.at(-1).keepColours)
                  setPicks(prior.at(-1).picks)
                  setPages(prior.at(-1).pages)
                  setPage(prior.at(-1).page)
                  K(prior.at(-1).keep)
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
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                const motto = quotedMotto(text)
                open(motto ? { ...item.design, motto } : item.design)
              }}
            >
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
