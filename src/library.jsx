import { roll, usable } from './houses.mjs'
import React, { useMemo, useState, useRef, useEffect } from 'react'
import {
  ImagePlus,
  Feather,
  ChevronRight,
  Search,
  Star,
  SlidersHorizontal,
  PanelLeftClose,
  Settings2,
  X,
  GitFork,
  Combine,
  Clock3,
  Database,
} from 'lucide-react'
import { useApp, Btn, Thumb, Dropdown, Modal } from './ui.jsx'
import { match, examples, keyOf, gold, red, blue } from './model.mjs'
import { fromBlock } from './script.mjs'
import { get } from './store.mjs'

export const presets = examples().map((design, i) => ({ ...design, id: 'example-' + i }))
export function openTemplate(item, db) {
  if (item.design) return item.design
  const d = fromBlock(item.key, db.defs.get(item.key), db.defs, db.catalog)
  d.name = item.name
  return d
}
function Tile({ item }) {
  const { db, insert, prefs, preference, focus, modal } = useApp()
  const favor = prefs.stars.includes(item.id)
  const design = useMemo(() => {
    if (item.kind === 'design')
      try {
        return openTemplate(item, db)
      } catch {}
  }, [item, db])
  const toggle = () =>
    preference('stars', favor ? prefs.stars.filter((i) => i !== item.id) : [item.id, ...prefs.stars])
  const name = prefs.tags[item.id]?.name || item.name
  return (
    <div
      className={
        'tile ' +
        (focus && !focus.sub && keyOf(focus) === item.id ? 'selected' : '') +
        (item.kind === 'design' ? ' design' : '')
      }
      onContextMenu={(e) => {
        e.preventDefault()
        modal({ type: 'asset', item })
      }}
    >
      <button
        draggable={item.kind !== 'design'}
        onDragStart={(e) => {
          e.dataTransfer.setData('application/shieldsmith', item.id)
          e.dataTransfer.effectAllowed = 'copy'
        }}
        onClick={() => insert(item)}
        title={name + ' · ' + item.source + '\nRight-click for details'}
        aria-label={name}
      >
        <Thumb
          a={item.kind === 'design' ? null : item}
          design={design}
          colors={item.kind === 'pattern' ? [blue, red, gold] : undefined}
        />
        {item.kind === 'design' && <span>{name}</span>}
      </button>
      <button
        className={'fav ' + (favor ? 'chosen' : '')}
        title={favor ? 'Remove from favourites' : 'Add to favourites'}
        onClick={toggle}
      >
        <Star size={12} fill={favor ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}
function Grid({ items, columns, empty }) {
  const el = useRef()
  const [bounds, set] = useState([280, 510, 0])
  useEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      set([e.contentRect.width, e.contentRect.height, e.target.scrollTop]),
    )
    obs.observe(el.current)
    return () => obs.disconnect()
  }, [])
  useEffect(() => {
    el.current.scrollTop = 0
  }, [items, columns])
  const [w, h, top] = bounds,
    gap = 8,
    row = (w + gap) / columns + (columns === 2 ? 23 : 0)
  const start = Math.max(0, Math.floor(top / row) - 1),
    end = Math.ceil((top + h) / row) + 1
  return (
    <div className="gridscroll" ref={el} onScroll={(e) => set([w, h, e.currentTarget.scrollTop])}>
      {!items.length ? (
        empty
      ) : (
        <div style={{ height: Math.ceil(items.length / columns) * row, position: 'relative' }}>
          <div
            className="tiles"
            style={{ top: start * row, gridTemplateColumns: 'repeat(' + columns + ',1fr)' }}
          >
            {items.slice(start * columns, end * columns).map((item) => (
              <Tile key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
export function Library() {
  const {
    tab,
    setTab,
    prefs,
    preference,
    db,
    modal,
    setLeft,
    indexing,
    replacing,
    setReplacing,
    root,
    notice,
  } = useApp()
  const [query, Q] = useState(''),
    [cat, C] = useState('All categories'),
    [source, S] = useState('All sources'),
    [filters, F] = useState(false),
    [mode, M] = useState('all')
  const designs = tab === 'Designs',
    kind = tab === 'Symbols' ? 'symbol' : designs ? 'design' : 'pattern'
  function reset() {
    C('All categories')
    S('All sources')
    Q('')
    M('all')
  }
  useEffect(() => {
    reset()
  }, [tab, replacing])
  const all = useMemo(
    () =>
      designs
        ? [
            ...get('projects', [])
              .filter((r) => r.d.id !== root.id)
              .map((r) => ({
                id: r.d.id,
                name: r.d.name,
                kind: 'design',
                design: r.d,
                source: 'My projects',
                category: 'My projects',
              })),
            ...presets.map((d) => ({
              id: d.id,
              name: d.name,
              kind: 'design',
              design: d,
              source: 'Examples',
              category: 'Examples',
            })),
            ...roll
              .filter((d) => usable(d, db))
              .map((d) => ({
                id: d.id,
                name: d.name,
                kind: 'design',
                design: d,
                source: 'Examples',
                category: 'House sigils',
                keywords: d.layers.map((l) => db.catalog.get(keyOf(l))?.name).join(' '),
              })),
            ...db.designs,
          ]
        : [...db.catalog.values()].filter((a) =>
            kind === 'symbol' ? ['colored', 'textured'].includes(a.kind) : a.kind === kind,
          ),
    [db, kind, root.id],
  )
  const categories = ['All categories', ...new Set(all.map((a) => a.category).sort())]
  const sources = ['All sources', ...new Set(all.map((a) => a.source))]
  const items = useMemo(() => {
    let result = all.filter(
      (a) =>
        (cat === categories[0] || a.category === cat) &&
        (source === sources[0] || a.source === source) &&
        (mode === 'all' || (mode === 'star' ? prefs.stars : prefs.recent).includes(a.id)) &&
        match(a, query, [a.keywords, ...Object.values(prefs.tags[a.id] || {})].join(' ')),
    )
    if (mode === 'recent') result.sort((a, b) => prefs.recent.indexOf(a.id) - prefs.recent.indexOf(b.id))
    return result
  }, [all, cat, source, mode, prefs, query])
  return (
    <aside className="left">
      <div className="panel-title">
        <h2>Library</h2>
        <button className="imageAction" onClick={() => modal({ type: 'image' })}>
          <ImagePlus />
          Import image
        </button>
        <Btn label="Collapse library" icon={PanelLeftClose} onClick={() => setLeft(false)} />
      </div>
      <div className="tabs">
        {['Symbols', 'Backgrounds', 'Designs'].map((t) => (
          <button
            key={t}
            className={tab === t ? 'on' : ''}
            onClick={() => {
              setTab(t)
              setReplacing(false)
              reset()
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="filter">
        <div className="search">
          <Search size={16} />
          <input
            aria-label="Search library"
            placeholder={'Search ' + tab.toLowerCase() + '…'}
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {query ? (
            <Btn icon={X} size={14} label="Clear search" onClick={() => Q('')} />
          ) : (
            <Btn
              active={filters || source !== 'All sources'}
              label="Source and thumbnail size"
              icon={SlidersHorizontal}
              size={16}
              onClick={() => F(!filters)}
            />
          )}
        </div>
        {filters && (
          <div className="row">
            <Dropdown label="Source" items={sources} value={source} onChange={S} wide />
            {!designs && (
              <Dropdown
                label="Columns"
                items={['3', '4', '5', '6']}
                value={String(prefs.cols)}
                onChange={(v) => preference('cols', +v)}
              >
                {prefs.cols} cols
              </Dropdown>
            )}
          </div>
        )}
        <div className="row filters">
          <Dropdown label="Category" wide value={cat} items={categories} onChange={C} />
          <Btn
            icon={Star}
            label="Favourites"
            active={mode === 'star'}
            onClick={() => M(mode === 'star' ? 'all' : 'star')}
          />
          <Btn
            label="Recently used"
            icon={Clock3}
            active={mode === 'recent'}
            onClick={() => M(mode === 'recent' ? 'all' : 'recent')}
          />
        </div>
        {replacing && (
          <button className="replace" onClick={() => setReplacing(false)}>
            Choose a replacement <X size={14} />
          </button>
        )}
        {designs && categories.includes('House sigils') && (
          <button
            className="sigilFilter"
            aria-pressed={cat === 'House sigils'}
            onClick={() => {
              reset()
              if (cat !== 'House sigils') C('House sigils')
            }}
          >
            <Feather /> {cat === 'House sigils' ? 'Show all designs' : 'Browse house sigils'}
            <ChevronRight />
          </button>
        )}
        {designs && (
          <div className="row">
            <button onClick={() => modal('cadet')}>
              <GitFork />
              Cadet branch
            </button>
            <button onClick={() => modal('combine')}>
              <Combine />
              Combine
            </button>
          </div>
        )}
      </div>
      <Grid
        items={items}
        columns={designs ? 2 : prefs.cols}
        empty={
          <div className="empty">
            <Search />
            <p>
              {mode === 'star'
                ? 'Use the star on a tile to save it here.'
                : mode === 'recent'
                  ? 'Recently used items will appear here.'
                  : 'No matches in this library.'}
            </p>
            <button onClick={reset}>Show all {tab.toLowerCase()}</button>
          </div>
        }
      />
      <button className="describeAction" onClick={() => modal('describe')}>
        <Feather />
        Describe your house
        <ChevronRight />
      </button>
      <button
        className="sources"
        aria-label={indexing ? 'Indexing content' : 'Game content'}
        title={db.local ? 'Manage game content' : 'Starter art · locate CK3 to use your game textures'}
        onClick={() => modal('content')}
      >
        <Database size={16} />
        <span>{indexing ? 'Indexing content…' : 'Game content'}</span>
        {!indexing && <small>{db.local ? 'Linked' : 'Starter'}</small>}
        <Settings2 size={17} />
      </button>
    </aside>
  )
}
export function AssetInfo({ item, close }) {
  const { prefs, preference } = useApp(),
    info = prefs.tags[item.id]
  const [name, N] = useState(info?.name || item.name),
    [tags, T] = useState(info?.tags || '')
  return (
    <Modal title="Library details" onClose={close}>
      <p>
        {item.source} · {item.category}
      </p>
      <label>
        Display name
        <input value={name} onChange={(e) => N(e.target.value)} />
      </label>
      <label>
        Search tags
        <input value={tags} placeholder="dragon, wyvern…" onChange={(e) => T(e.target.value)} />
      </label>
      <button
        className="primary"
        onClick={() => {
          preference('tags', { ...prefs.tags, [item.id]: { name: name.trim() || item.name, tags } })
          close()
        }}
      >
        Save details
      </button>
    </Modal>
  )
}
