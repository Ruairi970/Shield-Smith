import React, { useState, useMemo, useEffect, useRef } from 'react'
import { ArrowUpRight, BookOpen, Check, Download, FileArchive, Bookmark, Trash2 } from 'lucide-react'
import { useApp, Modal, Btn, Thumb, Dropdown } from './ui.jsx'
import { roll, usable } from './houses.mjs'
import { failed } from './render.mjs'
import { duplicate } from './model.mjs'
import { houseWords, projectBundle, snapshots } from './armorial.mjs'
import { sheet } from './sheet.mjs'

function Plate({ houses, title, paper, shape, db, report }) {
  const canvas = useRef()
  useEffect(() => {
    let cancelled = false
    report('')
    const target = canvas.current
    if (!houses.length) return
    const timer = setTimeout(async () => {
      try {
        const { out, warnings } = await sheet(houses, title, paper, shape, db, true)
        if (cancelled) return
        target.width = out.width
        target.height = out.height
        target.getContext('2d').drawImage(out, 0, 0)
        if (warnings.length)
          report(
            'Check game content for ' +
              warnings.join(', ') +
              '. Incomplete artwork cannot be exported to PNG.',
          )
      } catch {
        if (!cancelled) report('This preview could not be drawn. Check game content.')
      }
    }, 100)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [houses, title, paper, shape, db, report])
  return (
    <div className="sheetArt">
      {houses.length ? (
        <canvas ref={canvas} aria-label="Printable arms" />
      ) : (
        <p>Select houses to include on your sheet.</p>
      )}
    </div>
  )
}

export function Book({ close, projects, download }) {
  const { root, view, db, commit, open, notice, indexing } = useApp()
  const [gallery, setGallery] = useState(false)
  const [name, setName] = useState(root.name)
  const [words, setWords] = useState(root.motto || '')
  const [paper, setPaper] = useState('Vellum')
  const [title, setTitle] = useState('Roll of arms')
  const [saved, setSaved] = useState([])
  const [source, setSource] = useState('My houses')
  const [chosen, setChosen] = useState(['current'])
  const [removed, setRemoved] = useState(null)
  const [message, report] = useState('')
  const [error, fail] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const draft = useMemo(
    () => ({ ...root, name: name.trim() || root.name, motto: words.trim() }),
    [root, name, words],
  )
  const suggestions = useMemo(() => houseWords(root), [root])
  const data = useMemo(() => {
    const original = saved.find((s) => s.id === draft.id)
    const identical = original && JSON.stringify(original.d) === JSON.stringify(draft)
    const entries = [
      {
        key: 'current',
        d: draft,
        group: 'My houses',
        note: identical ? 'Current · saved' : 'Current design',
        snapshot: identical ? original : null,
      },
    ]
    const ids = new Set([root.id])
    for (const item of saved) {
      if (identical && item.id === root.id) continue
      ids.add(item.id)
      entries.push({
        key: 'saved-' + item.id,
        d: item.d,
        group: 'My houses',
        note: 'Saved copy',
        snapshot: item,
      })
    }
    for (const { d } of projects) {
      if (!ids.has(d.id))
        entries.push({ key: 'recent-' + d.id, d, group: 'My houses', note: 'Recent project' })
    }
    for (const d of roll)
      if (usable(d, db, failed))
        entries.push({ key: 'starter-' + d.id, d, group: 'Starter houses', note: 'Starter house' })
    return entries
  }, [draft, projects, saved, db])
  // Drop a previously selected saved copy if it now matches the draft.
  useEffect(() => {
    setChosen((keys) =>
      keys.every((k) => data.some((row) => row.key === k))
        ? keys
        : keys.filter((k) => data.some((row) => row.key === k)),
    )
  }, [data])
  const houses = useMemo(
    () => (gallery ? chosen.map((k) => data.find((x) => x.key === k)?.d).filter(Boolean) : [draft]),
    [gallery, data, chosen, draft],
  )
  const visible = data.filter((x) => x.group === source)
  const existing = saved.find((s) => s.id === root.id)
  useEffect(() => {
    let live = true
    snapshots()
      .then((rows) => {
        if (!live) return
        setSaved(rows)
        setChosen([
          'current',
          ...rows
            .filter((r) => r.id !== root.id)
            .slice(0, 11)
            .map((r) => 'saved-' + r.id),
        ])
      })
      .catch(() => {
        if (live) fail('Local storage is unavailable. Download a project archive to keep these arms.')
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [root.id])
  function toggle(key) {
    setChosen((list) =>
      list.includes(key) ? list.filter((k) => k !== key) : list.length < 12 ? [...list, key] : list,
    )
  }
  function apply() {
    if (draft.name !== root.name || draft.motto !== (root.motto || '')) commit(draft)
  }
  async function run(task) {
    setBusy(true)
    fail('')
    try {
      await task()
    } catch (e) {
      fail(e?.message || 'Could not finish this action. Check local storage.')
    } finally {
      setBusy(false)
    }
  }
  async function pin() {
    const rows = await snapshots('save', { id: root.id, when: Date.now(), d: draft })
    setSaved(rows)
    setRemoved(null)
    setChosen((list) =>
      ['current', ...list.filter((k) => k !== 'current' && k !== 'saved-' + root.id)].slice(0, 12),
    )
    apply()
    setSource('My houses')
    setGallery(true)
  }
  async function remove(row) {
    setSaved(await snapshots('remove', row.snapshot.id))
    if (row.key !== 'current') setChosen((keys) => keys.filter((k) => k !== row.key))
    setRemoved(row.snapshot)
  }
  async function png() {
    const { out, warnings } = await sheet(houses, title, paper, view.shape, db)
    if (warnings.length) throw Error('Check game content for ' + warnings.join(', ') + '.')
    const blob = await new Promise((ok) => out.toBlob(ok, 'image/png'))
    if (!blob) throw Error('The image could not be saved. Try fewer houses.')
    download((houses.length === 1 ? houses[0].name : title.trim() || 'Roll of arms') + '.png', blob)
  }
  return (
    <Modal title="Roll of arms" className="bookDialog" onClose={close}>
      <div className="row bookModes">
        <div className="mode">
          <button className={!gallery ? 'active' : ''} onClick={() => setGallery(false)}>
            House card
          </button>
          <button className={gallery ? 'active' : ''} onClick={() => setGallery(true)}>
            <BookOpen />
            Collection
          </button>
        </div>
        <div className="spacer" />
        <Dropdown value={paper} items={['Vellum', 'Midnight']} onChange={setPaper} label="Paper" />
      </div>
      <div className="bookPanels">
        <Plate {...{ houses, title, paper, shape: view.shape, db, report }} />
        <div className="bookEditor">
          {!gallery ? (
            <>
              <label>
                House name
                <input value={name} maxLength={96} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                House words
                <input
                  value={words}
                  maxLength={100}
                  placeholder="Write a motto or choose one below"
                  onChange={(e) => setWords(e.target.value)}
                />
              </label>
              <div className="wordIdeas">
                <h3>Inspired by your arms</h3>
                {suggestions.map((s) => (
                  <button key={s} aria-pressed={words === s} onClick={() => setWords(s)}>
                    {s}
                    {words === s && <Check />}
                  </button>
                ))}
              </div>
              <small>
                The name and words stay in your project and printed card. CK3 receives the shield
                artwork.
              </small>
              <div className="spacer" />
              <button
                className="outline"
                disabled={loading || busy || !name.trim()}
                onClick={() => run(pin)}
              >
                <Bookmark />
                {existing ? 'Update saved copy' : 'Save to collection'}
              </button>
            </>
          ) : (
            <>
              <label>
                Roll title
                <input
                  maxLength={60}
                  value={title}
                  placeholder="Roll of arms"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <div className="row">
                <Dropdown
                  items={['My houses', 'Starter houses']}
                  value={source}
                  onChange={setSource}
                  label="Choose houses"
                />
                <div className="spacer" />
                <small>{houses.length} / 12</small>
                <button className="quiet" onClick={() => setChosen([])}>
                  Clear
                </button>
              </div>
              <div className="bookList">
                {visible.map((row) => {
                  const { key, d, note, snapshot } = row
                  const number = chosen.indexOf(key) + 1
                  return (
                    <div key={key} className="bookEntry">
                      <button
                        className="pickHouse"
                        aria-label={'Include ' + d.name + ' · ' + note}
                        aria-pressed={!!number}
                        disabled={loading || busy || (!number && houses.length >= 12)}
                        onClick={() => toggle(key)}
                      >
                        <Thumb design={d} shape={view.shape} px={78} />
                        <span>
                          <b>{d.name}</b>
                          <small>{note}</small>
                        </span>
                        <i>{number || ''}</i>
                      </button>
                      {snapshot && (
                        <>
                          <Btn
                            icon={ArrowUpRight}
                            size={15}
                            label={'Open copy of ' + d.name}
                            disabled={busy}
                            onClick={() => {
                              open(duplicate(d, d.name))
                              notice('Opened an editable copy.')
                            }}
                          />
                          <Btn
                            icon={Trash2}
                            size={14}
                            disabled={busy}
                            label={'Remove ' + d.name + ' from collection'}
                            onClick={() => run(() => remove(row))}
                          />
                        </>
                      )}
                    </div>
                  )
                })}
                {!visible.length && <small>No starter houses are available for this library.</small>}
              </div>
              {removed ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      setSaved(await snapshots('save', removed))
                      setRemoved(null)
                    })
                  }
                >
                  Undo removal of {removed.d.name}
                </button>
              ) : (
                <small>
                  Select in display order. Save a house from its card to keep a copy on this device.
                </small>
              )}
            </>
          )}
        </div>
      </div>
      {message && <small className="caution">{message}</small>}
      {error && (
        <small role="alert" className="error">
          {error}
        </small>
      )}
      <div className="row bookActions">
        <button
          className={gallery ? 'primary' : 'outline'}
          disabled={!houses.length || busy || indexing || !!message}
          onClick={() => run(png)}
        >
          <Download />
          {gallery ? 'Download roll PNG' : 'Download card PNG'}
        </button>
        <div className="spacer" />
        {gallery ? (
          <button
            className="outline"
            disabled={busy || !houses.length}
            onClick={() =>
              run(() => download((title.trim() || 'Houses') + '.zip', projectBundle(houses, view.shape)))
            }
          >
            <FileArchive />
            Editable projects ZIP
          </button>
        ) : (
          <button
            className="primary"
            disabled={!name.trim() || busy}
            onClick={() => {
              apply()
              close()
            }}
          >
            <Check />
            Save details
          </button>
        )}
      </div>
    </Modal>
  )
}
