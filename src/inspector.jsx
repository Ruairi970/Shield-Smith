import { visitEditable } from './colours.mjs'
import React, { useState, useEffect, useRef } from 'react'
import {
  PanelRightClose,
  ChevronDown,
  ChevronRight,
  Trash2,
  Copy,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyCenter,
  FlipHorizontal2,
  FlipVertical2,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Layers,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Star,
  Check,
  Group,
  Ungroup,
  Replace,
  LayoutGrid,
  Move,
  AlignHorizontalSpaceBetween,
  AlignVerticalSpaceBetween,
  RotateCcw,
} from 'lucide-react'
import { Btn, Thumb, Dropdown, Disclosure, Range, Numeric, useApp } from './ui.jsx'
import { assetFor, clone, keyOf, allColors, palettes, bounds, clean } from './model.mjs'
import { resolve, hex } from './script.mjs'
import { subscribe, colours } from './render.mjs'
export const display = (l, db, prefs) =>
  l?.sub
    ? l.sub.name
    : l.icon?.name || prefs.tags[keyOf(l)]?.name || assetFor(l, db.catalog)?.name || clean(l.file)
function Picker({ index, close }) {
  const { d, root, db, focus, ids, prefs, preference, preview, clearPreview, commit, notice } = useApp()
  const l = focus || d.bg
  const original = l.colors[index] || 'red'
  const actual = resolve(original, db.colors, d.bg.colors) || '#808080'
  const [custom, C] = useState(actual),
    [all, A] = useState(false),
    [palette, P] = useState('Royal')
  const ref = useRef()
  const options = Object.keys(palettes).concat(['CK3 colours', 'Favourites'])
  const paletteList =
    palette === 'CK3 colours'
      ? Object.keys(db.colors)
      : palette === 'Favourites'
        ? prefs.favColors
        : palettes[palette]
  function change(c, live = false) {
    const next = clone(root)
    const doc = aPath(next)
    if (all)
      visitEditable(next, (layer) => {
        layer.colors = layer.colors.map((v) => (v === original ? c : v))
      })
    else
      for (const target of focus
        ? doc.layers.filter((x) => ids.includes(x.id) && !x.locked && !x.sub)
        : [doc.bg]) {
        if (target.kind !== 'textured' && (!target.icon || index < target.colors.length))
          target.colors[index] = c
      }
    if (live) preview(next)
    else {
      commit(next)
      preference('recentColors', [c, ...prefs.recentColors.filter((s) => s !== c)].slice(0, 12))
      close()
    }
  }
  const path = useApp().path
  function aPath(doc) {
    for (const id of path) doc = doc.layers.find((x) => x.id === id).sub
    return doc
  }
  useEffect(() => {
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) close()
    }
    const esc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    window.addEventListener('keydown', esc, true)
    window.addEventListener('pointerdown', outside, true)
    return () => {
      window.removeEventListener('keydown', esc, true)
      window.removeEventListener('pointerdown', outside, true)
      clearPreview()
    }
  }, [])
  const fav = prefs.favColors.includes(original)
  function swatches(list) {
    return (
      <div className="swatches" onMouseLeave={clearPreview}>
        {list.filter(Boolean).map((c) => {
          const color = resolve(c, db.colors, d.bg.colors)
          return (
            color && (
              <button
                key={c}
                aria-label={c}
                title={c}
                style={{ background: color }}
                onPointerEnter={() => change(c, true)}
                onFocus={() => change(c, true)}
                onBlur={clearPreview}
                onClick={() => change(c)}
              >
                {actual === color && <Check size={15} />}
              </button>
            )
          )
        })}
      </div>
    )
  }
  return (
    <div ref={ref} className="picker pop">
      <div className="row">
        <Dropdown value={palette} label="Palette" items={options} wide onChange={P} />
        <Btn
          icon={Star}
          label="Favourite this colour"
          active={fav}
          onClick={() =>
            preference(
              'favColors',
              fav ? prefs.favColors.filter((v) => v !== original) : [original, ...prefs.favColors],
            )
          }
        />
      </div>
      {swatches(paletteList)}
      {!paletteList.length && <small>Star a colour to keep it here.</small>}
      <small>In this design</small>
      {swatches(allColors(root))}
      {!!prefs.recentColors.length && (
        <>
          <small>Recently used</small>
          {swatches(prefs.recentColors)}
        </>
      )}
      <div className="row">
        <input
          aria-label="Custom colour"
          type="color"
          value={/^#[a-f0-9]{6}$/i.test(custom) ? custom : actual}
          onChange={(e) => {
            C(e.target.value)
            change(e.target.value, true)
          }}
        />
        <input
          aria-label="Hex colour"
          className="hex"
          value={custom}
          onChange={(e) => C(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && /^#[a-f0-9]{6}$/i.test(custom)) change(custom)
          }}
        />
        <Btn
          className="primary"
          icon={Check}
          label="Apply colour"
          disabled={!/^#[a-f0-9]{6}$/i.test(custom)}
          onClick={() => change(custom)}
        />
      </div>
      <label className="check">
        <input type="checkbox" checked={all} onChange={(e) => A(e.target.checked)} />
        Replace throughout design
      </label>
    </div>
  )
}
function Colors() {
  const { focus, d, db, ids } = useApp(),
    l = focus || d.bg
  const [picker, set] = useState(null),
    [, bump] = useState(0)
  useEffect(() => subscribe(() => bump((x) => x + 1)), [])
  const a = assetFor(l, db.catalog)
  const count = Math.min(5, a?.slots ?? (l.colors.length || 1))
  if (!count || l.sub) return null
  const names = ['Primary', 'Secondary', 'Third', 'Fourth', 'Fifth']
  return (
    <section className="colors">
      <h3>Colours</h3>
      <div className="row">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            aria-label={names[i] + ' colour'}
            title={names[i] + ' colour'}
            className="swatch"
            onClick={() => set(i)}
          >
            <i style={{ background: resolve(l.colors[i] || 'red', db.colors, d.bg.colors) || '#888' }} />
            <span>{names[i]}</span>
            <ChevronDown size={13} />
          </button>
        ))}
      </div>
      {picker !== null && <Picker index={picker} close={() => set(null)} />}
    </section>
  )
}
const aligns = [
  ['Align left', AlignHorizontalJustifyStart],
  ['Centre horizontally', AlignHorizontalJustifyCenter],
  ['Align right', AlignHorizontalJustifyEnd],
  ['Align top', AlignVerticalJustifyStart],
  ['Centre vertically', AlignVerticalJustifyCenter],
  ['Align bottom', AlignVerticalJustifyEnd],
]
function Transform() {
  const { d, db, focus: f, ids, mutate, update, start, stop, modal, action } = useApp()
  const multi = ids.length > 1
  const align = (idx, relative = false) => {
    const axis = idx < 3 ? 'x' : 'y',
      sz = idx < 3 ? 'w' : 'h',
      r = idx % 3
    const edge = (b) => b[axis] + ((r - 1) * b[sz]) / 2
    const bs = d.layers.filter((l) => ids.includes(l.id)).map((l) => bounds(l, db.catalog))
    const n =
      r === 1
        ? (Math.min(...bs.map((b) => b[axis] - b[sz] / 2)) +
            Math.max(...bs.map((b) => b[axis] + b[sz] / 2))) /
          2
        : r === 0
          ? Math.min(...bs.map(edge))
          : Math.max(...bs.map(edge))
    mutate((l) => {
      l[axis] += (relative ? n : r / 2) - edge(bounds(l, db.catalog))
    })
  }
  function spread(axis) {
    update((doc) => {
      const items = doc.layers
        .filter((l) => ids.includes(l.id) && !l.locked)
        .map((l) => ({ l, box: bounds(l, db.catalog) }))
        .sort((a, b) => a.box[axis] - b.box[axis])
      if (items.length < 3) return
      const size = axis === 'x' ? 'w' : 'h'
      const begin = items[0].box[axis] - items[0].box[size] / 2
      const end = items.at(-1).box[axis] + items.at(-1).box[size] / 2
      const gap =
        (end - begin - items.reduce((sum, item) => sum + item.box[size], 0)) / (items.length - 1)
      let edge = begin
      for (const { l, box } of items) {
        l[axis] += edge + box[size] / 2 - box[axis]
        edge += box[size] + gap
      }
    })
  }
  const [target, T] = useState('Shield')
  const slider = { start, stop }
  const size = Math.abs(f.w) * 100
  const count = db.catalog.get(keyOf(d.bg))?.slots || d.bg.colors.length
  return (
    <section className="transform">
      <h3>
        Transform
        <Btn
          label="Reset transform"
          size={14}
          icon={RotateCcw}
          onClick={() =>
            mutate((l) =>
              Object.assign(l, { x: 0.5, y: 0.5, w: l.sub ? l.w : 0.5, h: l.sub ? l.h : 0.5, angle: 0 }),
            )
          }
        />
      </h3>
      <Range
        {...slider}
        label="Size"
        value={size}
        unit="%"
        min={1}
        max={150}
        onChange={(n) =>
          mutate((l) => {
            const ratio = n / (Math.abs(f.w) * 100 || 1)
            l.w *= ratio
            l.h *= ratio
          })
        }
      />
      {!f.sub && (
        <Range
          {...slider}
          label="Rotation"
          value={f.angle === 360 ? 360 : ((f.angle % 360) + 360) % 360}
          unit="°"
          min={0}
          max={360}
          onChange={(n) =>
            mutate((l) => {
              if (!l.sub) l.angle = n
            })
          }
        />
      )}
      {!f.sub && (
        <div className="control">
          <span>Flip</span>
          <div className="actions">
            <Btn
              label="Flip horizontally"
              icon={FlipHorizontal2}
              active={f.w < 0}
              onClick={() => mutate((l) => (l.w *= -1))}
            />
            <Btn
              label="Flip vertically"
              icon={FlipVertical2}
              active={f.h < 0}
              onClick={() => mutate((l) => (l.h *= -1))}
            />
          </div>
        </div>
      )}
      {multi && (
        <Dropdown wide items={['Shield', 'Selection']} value={target} label="Align to" onChange={T}>
          Align to {target.toLowerCase()}
        </Dropdown>
      )}
      <div className="control">
        <span>Align</span>
        <div className="actions align">
          {aligns.map(([label, I], i) => (
            <Btn
              key={i}
              icon={I}
              label={label}
              onClick={() => align(i, multi && target === 'Selection')}
            />
          ))}
        </div>
      </div>
      {ids.length >= 3 && (
        <div className="control">
          <span>Distribute</span>
          <div className="actions">
            <Btn
              icon={AlignHorizontalSpaceBetween}
              label="Space horizontally"
              onClick={() => spread('x')}
            />
            <Btn icon={AlignVerticalSpaceBetween} label="Space vertically" onClick={() => spread('y')} />
          </div>
        </div>
      )}
      {multi ? (
        <button className="outline" onClick={() => action('group')}>
          {f.group ? <Ungroup /> : <Group />}
          {f.group ? 'Ungroup' : 'Group selection'}
        </button>
      ) : (
        !f.sub && (
          <button className="outline" onClick={() => modal('arrange')}>
            <LayoutGrid size={16} />
            Arrange & mirror
            <ChevronRight size={14} />
          </button>
        )
      )}
      <Disclosure label="More options">
        <div className="precision">
          {[
            ['x', 'X'],
            ['y', 'Y'],
            ['w', 'Width'],
            ['h', 'Height'],
          ].map(([key, title]) => (
            <label key={key}>
              {title}
              <Numeric
                value={(key === 'x' || key === 'y' ? f[key] : Math.abs(f[key])) * 100}
                label={title}
                min={'wh'.includes(key) ? 0.1 : -300}
                max={500}
                unit="%"
                onChange={(n) =>
                  mutate((l) => (l[key] = (n / 100) * ('wh'.includes(key) ? Math.sign(l[key]) : 1)))
                }
              />
            </label>
          ))}
        </div>
        {!f.sub && count > 1 && (
          <div className="control">
            <span>Show on</span>
            <div className="actions">
              <button
                className={!f.mask?.length ? 'active' : ''}
                onClick={() => mutate((l) => (l.mask = []))}
              >
                All
              </button>
              {Array.from({ length: Math.min(3, count) }, (_, i) => (
                <button
                  key={i}
                  aria-label={'Area ' + (i + 1)}
                  className={f.mask?.includes(i + 1) ? 'active' : ''}
                  onClick={() =>
                    mutate((l) => {
                      l.mask = l.mask.includes(i + 1)
                        ? l.mask.filter((n) => n !== i + 1)
                        : [...l.mask, i + 1]
                    })
                  }
                >
                  <i className="dot" style={{ background: colours(d.bg, d)[i] }} />
                </button>
              ))}
            </div>
          </div>
        )}
        {!f.sub && (
          <button className="outline" onClick={() => action('replace')}>
            <Replace />
            Replace symbol
          </button>
        )}
      </Disclosure>
    </section>
  )
}
function LayerList() {
  const { d, ids, db, select, update, action, enter, prefs, context, focus } = useApp()
  const preview = (l) => (
    <div className="layerpic">
      <Thumb design={l.sub} a={assetFor(l, db.catalog)} colors={colours(l, d)} />
    </div>
  )
  function reorder(e, id) {
    e.preventDefault()
    const source = e.dataTransfer.getData('application/layer')
    if (!source || source === id) return
    update((doc) => {
      let from = doc.layers.findIndex((l) => l.id === source),
        to = doc.layers.findIndex((l) => l.id === id)
      if (from < 0 || to < 0) return
      doc.layers.splice(to, 0, ...doc.layers.splice(from, 1))
      doc.layers.forEach((l) => delete l.depth)
    })
  }
  return (
    <div className="layers">
      <div className="layer-head">
        <h2>Layers</h2>
        <span className="count">{d.layers.length + (!d.onlySubs ? 1 : 0)}</span>
        <div className="spacer" />
        <Btn
          size={16}
          label="Move forward"
          icon={ArrowUp}
          disabled={!focus || focus.locked || focus === d.layers.at(-1)}
          onClick={() => action('up')}
        />
        <Btn
          size={16}
          label="Move backward"
          icon={ArrowDown}
          disabled={!focus || focus.locked || focus === d.layers[0]}
          onClick={() => action('down')}
        />
      </div>
      <div className="layer-scroll">
        {[...d.layers].reverse().map((l) => (
          <div
            key={l.id}
            className={'layer ' + (ids.includes(l.id) ? 'selected ' : '') + (l.hidden ? 'muted' : '')}
            draggable={!l.locked}
            onDragStart={(e) => e.dataTransfer.setData('application/layer', l.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => reorder(e, l.id)}
            onContextMenu={(e) => {
              e.preventDefault()
              select([l.id])
              context(e)
            }}
          >
            <button
              onClick={(e) => select([l.id], 'handles', e.shiftKey || e.ctrlKey, e.altKey)}
              onDoubleClick={() => l.sub && enter(l.id)}
            >
              <GripVertical size={14} />
              {preview(l)}
              <span>{display(l, db, prefs)}</span>
              {l.group && <Group size={13} />}
            </button>
            <Btn
              size={14}
              icon={l.locked ? Lock : LockOpen}
              label={l.locked ? 'Unlock layer' : 'Lock layer'}
              active={l.locked}
              onClick={() =>
                update((doc) => {
                  doc.layers.find((x) => x.id === l.id).locked = !l.locked
                })
              }
            />
            <Btn
              size={16}
              icon={l.hidden ? EyeOff : Eye}
              label={l.hidden ? 'Show layer' : 'Hide layer'}
              onClick={() =>
                update((doc) => {
                  doc.layers.find((x) => x.id === l.id).hidden = !l.hidden
                })
              }
            />
          </div>
        ))}
        {!d.onlySubs && (
          <div className={'layer ' + (!focus ? 'selected' : '')}>
            <button onClick={() => select([])}>
              <GripVertical size={14} />
              {preview(d.bg)}
              <span>Background</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
export function Inspector() {
  const {
    d,
    db,
    ids,
    focus: f,
    action,
    setRight,
    prefs,
    setTab,
    setLeft,
    enter,
    context,
    modal,
  } = useApp()
  const l = f || d.bg
  return (
    <aside className="right">
      <div className="panel-title">
        <h2>Properties</h2>
        <Btn icon={PanelRightClose} label="Collapse properties" onClick={() => setRight(false)} />
      </div>
      <div className="props" key={ids.join()}>
        {d.onlySubs && !f ? (
          <section>
            <h3>Combined design</h3>
            <p>Select a section to edit its background and symbols.</p>
          </section>
        ) : (
          <>
            <div className="current">
              <div className="mini">
                <Thumb design={l.sub} a={assetFor(l, db.catalog)} colors={colours(l, d)} />
              </div>
              <div className="spacer">
                <b title={display(l, db, prefs)}>
                  {ids.length > 1 ? ids.length + ' selected' : f ? display(l, db, prefs) : 'Background'}
                </b>
                <small>
                  {l.locked
                    ? 'Locked'
                    : !f
                      ? display(l, db, prefs)
                      : l.sub
                        ? 'Section'
                        : l.source || 'Symbol'}
                </small>
              </div>
              {f && (
                <>
                  <Btn
                    label="Duplicate"
                    disabled={l.locked}
                    icon={Copy}
                    size={16}
                    onClick={() => action('duplicate')}
                  />
                  <Btn
                    label="Delete"
                    disabled={l.locked}
                    icon={Trash2}
                    size={16}
                    onClick={() => action('delete')}
                  />
                </>
              )}
            </div>
            {l.locked ? (
              <button className="outline" onClick={() => action('lock')}>
                <LockOpen />
                Unlock to edit
              </button>
            ) : (
              <>
                {l.sub && (
                  <button className="outline" onClick={() => enter(l.id)}>
                    Edit section
                    <ChevronRight />
                  </button>
                )}
                {!l.sub && <Colors />}
                {f ? (
                  <Transform />
                ) : (
                  <section>
                    <h3>Pattern</h3>
                    <button
                      className="outline"
                      onClick={() => {
                        setLeft(true)
                        setTab('Backgrounds')
                      }}
                    >
                      <LayoutGrid />
                      Choose background
                      <ChevronRight />
                    </button>
                    <button className="outline" onClick={() => modal('combine')}>
                      <Layers />
                      Combine houses
                    </button>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
      <LayerList />
    </aside>
  )
}
