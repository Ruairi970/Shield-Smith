import React, { useEffect, useLayoutEffect, useState, useRef } from 'react'
import {
  PanelLeftOpen,
  PanelRightOpen,
  Maximize,
  Minus,
  Plus,
  Magnet,
  Grid3X3,
  MousePointer2,
  Hand,
  RotateCw,
  Shield,
  Square,
  Crown,
  Columns2,
  Database,
  X,
  ChevronLeft,
  AlertTriangle,
  ScanEye,
} from 'lucide-react'
import { Btn, Dropdown, useApp } from './ui.jsx'
import { clamp, bounds } from './model.mjs'
import { render, subscribe, hit, failed } from './render.mjs'
import { previewDetails, shapes, clothKey } from './preview.mjs'
import { checkContent } from './script.mjs'

const modes = [
  ['Shield', Shield, 'Display with a decorative frame and lighting'],
  ['Game', Crown, 'Preview the game artwork, cloth and outline'],
  ['Flat', Square, 'Show the entire square texture without shading'],
]
const pct = (n) => 100 * n + '%'
function snapEdge(b, axis, targets, threshold) {
  let delta = threshold,
    guide
  const size = b[axis === 'x' ? 'w' : 'h']
  for (const t of targets)
    for (const off of [0, -0.5, 0.5]) {
      const diff = t - b[axis] - size * off
      if (Math.abs(diff) < Math.abs(delta)) {
        delta = diff
        guide = t
      }
    }
  return guide == null ? [0, null] : [delta, guide]
}
export function Stage() {
  const a = useApp()
  const {
    root,
    d,
    path,
    enter,
    back,
    db,
    view,
    setView,
    ids,
    select,
    focus,
    insert,
    update,
    start,
    stop,
    cancel,
    context,
    left,
    right,
    setLeft,
    setRight,
    transient,
    modal,
  } = a
  const [zoom, Z] = useState(1),
    [pan, P] = useState([0, 0]),
    [tool, H] = useState(false),
    [space, S] = useState(false),
    [guides, G] = useState([]),
    [small, T] = useState(false),
    [show, B] = useState(false),
    [, V] = useState(0)
  const can = useRef(),
    box = useRef(),
    drag = useRef(),
    scene = useRef(),
    mini = useRef(),
    iconButton = useRef()
  const hide = () => {
    B(false)
    G([])
  }
  const fit = () => {
    Z(1)
    P([0, 0])
  }
  const style = a.previewMode
  const status = previewDetails(db, failed, style.shape)
  const shapeItems = React.useMemo(
    () => [
      ...shapes,
      ...[...db.catalog.values()]
        .filter((v) => v.kind === 'shape')
        .map((v) => ({ value: v.id, label: v.name })),
    ],
    [db],
  )

  const boxes = ids
    .map((id) => d.layers.find((l) => l.id === id))
    .filter((l) => l && !l.hidden && !l.locked)
  useLayoutEffect(() => {
    const draw = () => {
      const c = can.current
      if (!c) return
      const size = a.moving
        ? Math.min(1024, Math.max(480, Math.round(c.clientWidth * devicePixelRatio)))
        : Math.min(
            2304,
            Math.max(
              720,
              Math.ceil((c.getBoundingClientRect().width * devicePixelRatio * 1.35) / 32) * 32,
            ),
          )
      // Keep the cloth pass responsive during gestures. Restore the full
      // sampling resolution immediately after the interaction completes.
      const dragLimit = db.catalog.has(clothKey) && zoom <= 1 ? 384 : 512
      const resolution = style.game ? Math.min(size, a.moving ? dragLimit : 1024) : size
      if (c.width !== resolution) c.width = c.height = resolution
      render(c, a.hover || d, { ...style, moving: a.moving })
      // Downsample the visible artwork itself. This includes the selected
      // outline and material, and keeps the small icons in sync on hover.
      for (const icon of mini.current?.querySelectorAll('canvas') || []) {
        const g = icon.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.clearRect(0, 0, icon.width, icon.height)
        g.drawImage(c, 0, 0, icon.width, icon.height)
      }
    }
    draw()
    const off = subscribe(() => {
      draw()
      V((n) => n + 1)
    })
    let resized = false
    const obs = new ResizeObserver(() => {
      if (resized) draw()
      resized = true
    })
    obs.observe(can.current)
    return () => {
      off()
      obs.disconnect()
    }
  }, [d, db, view, zoom, a.hover, a.moving, small])
  useEffect(() => {
    if (!small) return
    const outside = (e) => {
      if (!mini.current?.contains(e.target) && !iconButton.current?.contains(e.target)) T(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [small])
  useEffect(() => {
    B(false)
    fit()
  }, [root.id, path.join()])
  useEffect(() => {
    if (transient === 'handles') B(true)
    else if (transient === 'hide') hide()
  }, [transient, ids])
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') {
        if (drag.current) {
          if (drag.current.pan) P(drag.current.pan)
          drag.current = null
          cancel()
        }
        hide()
        H(false)
        T(false)
      }
      if (e.code === 'Space' && !e.target.closest('input,textarea,select,button,dialog')) {
        e.preventDefault()
        S(e.type === 'keydown')
      }
    }
    const clear = () => S(false)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', clear)
    }
  }, [cancel])
  const point = (e) => {
    const r = can.current.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  const here = (p) => p.x >= 0 && p.y >= 0 && p.x <= 1 && p.y <= 1
  function down(e, action = 'move') {
    if (e.button === 2) return
    e.preventDefault()
    const p = point(e)
    if (innerWidth <= 880) {
      setLeft(false)
      setRight(false)
    }
    scene.current.setPointerCapture(e.pointerId)
    if (space || tool || e.button === 1) {
      drag.current = { pan, x: e.clientX, y: e.clientY }
      return
    }
    const l = action === 'move' ? here(p) && hit(d, p.x, p.y, style) : focus
    if (!l) {
      hide()
      select([], 'hide')
      return
    }
    let selected = ids
    if (action === 'move' && (!ids.includes(l.id) || e.shiftKey || e.ctrlKey || e.altKey))
      selected = select([l.id], 'handles', e.shiftKey || e.ctrlKey, e.altKey)
    if (!selected.includes(l.id)) return
    B(true)
    start()
    const b = bounds(l, db.catalog)
    drag.current = {
      action,
      p,
      selected,
      original: d,
      l,
      b,
      theta: Math.atan2(p.y - l.y, p.x - l.x),
      dist: Math.hypot(p.y - l.y, p.x - l.x),
    }
  }
  function move(e) {
    const state = drag.current
    if (!state) return
    if (state.pan) {
      P([state.pan[0] + e.clientX - state.x, state.pan[1] + e.clientY - state.y])
      return
    }
    const p = point(e),
      { action, selected, original, l, b } = state
    let dx = p.x - state.p.x,
      dy = p.y - state.p.y
    if (action === 'move' && view.snap && !e.altKey) {
      const targetX = [0.5, 0.25, 0.75, 0, 1, 1 - b.x],
        targetY = [0.5, 0.25, 0.75, 0, 1, 1 - b.y]
      for (const o of original.layers)
        if (!selected.includes(o.id) && !o.hidden) {
          const k = bounds(o, db.catalog)
          targetX.push(k.x, k.x - k.w / 2, k.x + k.w / 2, 1 - k.x)
          targetY.push(k.y, k.y - k.h / 2, k.y + k.h / 2, 1 - k.y)
        }
      const limit = 5 / can.current.getBoundingClientRect().width
      const [ox, gx] = snapEdge({ ...b, x: b.x + dx }, 'x', targetX, limit),
        [oy, gy] = snapEdge({ ...b, y: b.y + dy }, 'y', targetY, limit)
      dx += ox
      dy += oy
      G([gx, gy])
    } else G([])
    update((doc) => {
      for (const item of doc.layers) {
        const old = original.layers.find((t) => t.id === item.id)
        if (!selected.includes(item.id) || !old || old.locked) continue
        if (action === 'scale') {
          const ratio = clamp(Math.hypot(p.y - l.y, p.x - l.x) / (state.dist || 1), 0.02, 10)
          item.w = old.w * ratio
          item.h = old.h * ratio
        } else if (action === 'rotate' && !item.sub) {
          const delta = ((Math.atan2(p.y - l.y, p.x - l.x) - state.theta) * 180) / Math.PI
          let angle = old.angle + delta
          if (e.shiftKey) angle = Math.round(angle / 15) * 15
          item.angle = +(((angle % 360) + 360) % 360).toFixed(2)
        } else {
          item.x = clamp(old.x + dx, -3, 4)
          item.y = clamp(old.y + dy, -3, 4)
        }
      }
    })
  }
  function up() {
    if (drag.current && !drag.current.pan) stop()
    drag.current = null
    G([])
  }
  function zoomBy(factor) {
    Z((v) => clamp(Math.round(v * factor * 100) / 100, 0.3, 5))
  }
  const invalid =
    !a.indexing && checkContent(d, db.catalog, db.colors, failed, db.local).errors.length > 0
  return (
    <main className={'stage' + (style.game ? ' game-view' : '')}>
      <div className="stage-top">
        <div className="row">
          {!left && <Btn icon={PanelLeftOpen} label="Open library" onClick={() => setLeft(true)} />}
          {path.length ? (
            <button onClick={back}>
              <ChevronLeft />
              Return to design
            </button>
          ) : (
            <div className="mode" role="group" aria-label="Preview mode">
              {modes.map(([name, Icon, title]) => {
                const active = name === (style.flat ? 'Flat' : style.game ? 'Game' : 'Shield')
                return (
                  <button
                    key={name}
                    className={active ? 'active' : ''}
                    title={title}
                    aria-pressed={active}
                    onClick={() => setView({ flat: name === 'Flat', game: name === 'Game' })}
                  >
                    <Icon />
                    {name}
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="row">
          {!view.flat && (
            <Dropdown
              label="Preview shape"
              value={style.shape}
              items={shapeItems}
              onChange={(shape) => setView(style.game ? { gameShape: shape } : { shape })}
            >
              {db.catalog.get(style.shape)?.name || style.shape}
            </Dropdown>
          )}
          <span ref={iconButton} className="sizeToggle">
            <Btn
              label="Preview at icon sizes"
              icon={ScanEye}
              active={small}
              aria-expanded={small}
              onClick={() => T(!small)}
            />
          </span>
          {!right && (
            <Btn label="Open properties" icon={PanelRightOpen} onClick={() => setRight(true)} />
          )}
        </div>
      </div>
      <div
        className={'workspace ' + (space || tool ? 'pan' : '')}
        ref={scene}
        onPointerDown={(e) => down(e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null
          cancel()
          G([])
        }}
        onWheel={(e) => zoomBy(Math.exp(-e.deltaY * 0.0013))}
        onDoubleClick={(e) => {
          const p = point(e),
            l = hit(d, p.x, p.y, style)
          if (l?.sub) enter(l.id)
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          let p = point(e),
            l = hit(d, p.x, p.y, style)
          if (l) {
            if (!ids.includes(l.id)) select([l.id])
            context(e)
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          let item = db.catalog.get(e.dataTransfer.getData('application/shieldsmith'))
          if (item) {
            e.preventDefault()
            insert(item, point(e))
          }
        }}
      >
        <div
          className={a.moving ? 'artboard moving' : 'artboard'}
          ref={box}
          style={{
            width: 'min(' + zoom * 88 + 'cqw,' + zoom * 94 + 'cqh)',
            transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px)',
          }}
        >
          <canvas
            className={'canvas ' + (view.flat ? 'flat' : '')}
            ref={can}
            aria-label="Editable coat of arms"
          />
          {view.grid && <div className="lines" />}
          {guides[0] != null && <i className="guide-x" style={{ left: pct(guides[0]) }} />}
          {guides[1] != null && <i className="guide-y" style={{ top: pct(guides[1]) }} />}
          {show &&
            boxes.map((l) => {
              const r = bounds(l, db.catalog)
              return (
                <div
                  className="selection"
                  key={l.id}
                  style={{
                    left: pct(r.x - r.w / 2),
                    top: pct(r.y - r.h / 2),
                    width: pct(r.w),
                    height: pct(r.h),
                  }}
                >
                  {boxes.length === 1 && (
                    <>
                      {['tl', 'tr', 'bl', 'br'].map((pos) => (
                        <span
                          title="Resize"
                          className={pos}
                          key={pos}
                          onPointerDown={(e) => {
                            e.stopPropagation()
                            down(e, 'scale')
                          }}
                        />
                      ))}
                      {!l.sub && (
                        <span
                          title="Rotate"
                          className="rotate"
                          onPointerDown={(e) => {
                            e.stopPropagation()
                            down(e, 'rotate')
                          }}
                        >
                          <RotateCw size={13} />
                        </span>
                      )}
                    </>
                  )}
                </div>
              )
            })}
        </div>
      </div>
      {small && (
        <section className="sizes" ref={mini} aria-label="Icon sizes">
          <div className="row">
            <strong>Icon sizes</strong>
            <Btn label="Close icon sizes" icon={X} onClick={() => T(false)} />
          </div>
          <div className="sizeStrip">
            {[24, 48, 96].map((k) => (
              <div key={k} style={{ width: k }}>
                <canvas width={k} height={k} />
                {k}px
              </div>
            ))}
          </div>
        </section>
      )}
      {style.game ? (
        <div className="game-info">
          {invalid ? (
            <button onClick={() => modal('export')}>
              <AlertTriangle />
              Check design
            </button>
          ) : (
            <button title={status.frame + ' • ' + status.cloth} onClick={() => modal('content')}>
              <Database />
              {a.indexing ? 'Reading files…' : status.label}
            </button>
          )}
          <i />
          <button
            onClick={() => modal('compare')}
            aria-label="Compare with CK3"
            title="Compare with a CK3 screenshot"
          >
            <Columns2 />
            Compare
          </button>
        </div>
      ) : invalid ? (
        <button className="warning" onClick={() => modal('export')}>
          <AlertTriangle />
          Check design
        </button>
      ) : null}
      <div className="toolbar">
        <Btn
          icon={MousePointer2}
          label="Select and move"
          active={!tool && !space}
          onClick={() => H(false)}
        />
        <Btn icon={Hand} label="Pan (Space)" active={space || tool} onClick={() => H(true)} />
        <i />
        <Btn icon={Minus} label="Zoom out" onClick={() => zoomBy(0.8)} />
        <button className="zoom" onClick={fit} title="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <Btn icon={Plus} label="Zoom in" onClick={() => zoomBy(1.25)} />
        <Btn icon={Maximize} label="Fit to window" onClick={fit} />
        <i />
        <Btn
          icon={Magnet}
          active={view.snap}
          label="Snap to guides (hold Alt to bypass)"
          onClick={() => setView({ snap: !view.snap })}
        />
        <Btn
          icon={Grid3X3}
          active={view.grid}
          label="Show grid"
          onClick={() => setView({ grid: !view.grid })}
        />
      </div>
    </main>
  )
}
