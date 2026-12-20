import React, { useRef, useLayoutEffect, useState, useEffect, useContext, createContext } from 'react'
import { X, ChevronDown, ChevronRight } from 'lucide-react'
import { tile, subscribe, render, failed } from './render.mjs'
import { thumbnail } from './store.mjs'
export const Context = createContext(null)
export const useApp = () => useContext(Context)
export function Btn({ icon: I, label, children, active = false, className = '', size = 17, ...rest }) {
  return (
    <button
      title={label}
      aria-label={label}
      className={className + (active ? ' active' : '') + (!children ? ' icon' : '')}
      {...rest}
    >
      {I && <I size={size} />}
      {children}
    </button>
  )
}
export function Dropdown({ value, items, onChange, icon: I, wide = false, label, children }) {
  return (
    <label className={'dropdown ' + (wide ? 'wide' : '')}>
      {I && <I size={16} />}
      <span>{children || value}</span>
      <ChevronDown size={14} />
      <select
        aria-label={label || value}
        title={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {items.map((t) => (
          <option key={t.value ?? t} value={t.value ?? t}>
            {t.label ?? t}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Modal({ title, onClose, children, className = '' }) {
  const ref = useRef()
  useEffect(() => {
    const element = ref.current
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="modal">
        <header>
          <h2>{title}</h2>
          <Btn label="Close" icon={X} onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Item({ icon: I, children, shortcut, ...props }) {
  return (
    <button className="item" aria-label={typeof children === 'string' ? children : undefined} {...props}>
      {I && <I size={16} />}
      <span>{children}</span>
      {shortcut && <small>{shortcut}</small>}
    </button>
  )
}
export function Thumb({ a, colors, design, shape = 'Heater', flat = false, game = false, px = 120 }) {
  const ref = useRef(),
    [bad, setBad] = useState(false)
  const { db } = useApp()
  useLayoutEffect(() => {
    let cancel = false,
      done = false
    const c = ref.current
    if (!c) return
    const key = a?.stamp && a.stamp + ':v2:' + (colors || []).join('')
    const paint = () => {
      if (cancel || done) return
      if (design) {
        render(c, design, { shape, flat, game, thumb: !game && px < 400 })
        return
      }
      if (!a || failed.has(a.id)) {
        setBad(true)
        return
      }
      done = tile(c, a, colors)
      if (done) {
        setBad(false)
        if (key) thumbnail(key, { png: c.toDataURL(), slots: a.slots, bounds: a.bounds })
      }
    }
    const off = subscribe(paint)
    if (key)
      thumbnail(key).then((data) => {
        if (!data) return paint()
        if (done || cancel) return
        const img = new Image()
        img.onload = () => {
          if (cancel || done) return
          done = true
          a.slots ??= data.slots
          a.bounds ??= data.bounds
          c.getContext('2d').drawImage(img, 0, 0, px, px)
          setBad(false)
        }
        img.src = data.png
      })
    else paint()
    return () => {
      cancel = true
      off()
    }
  }, [a, design, colors?.join(), db, shape, flat, game, px])
  return (
    <>
      <canvas style={bad ? { display: 'none' } : undefined} ref={ref} width={px} height={px} />
      {bad && <span className="missing">?</span>}
    </>
  )
}
export function Numeric({ value, min = -500, max = 500, unit = '', label, onChange, step = 1 }) {
  const [text, setText] = useState(null)
  const ignore = useRef(false)
  const finish = () => {
    if (!ignore.current && text !== null && text.trim() && Number.isFinite(+text))
      onChange(Math.max(min, Math.min(max, +text)))
    setText(null)
  }
  return (
    <label className="num">
      <input
        aria-label={label}
        type="number"
        step={step}
        value={text ?? +value.toFixed(2)}
        min={min}
        max={max}
        onChange={(e) => {
          ignore.current = false
          setText(e.target.value)
        }}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.target.blur()
          if (e.key === 'Escape') {
            ignore.current = true
            setText(null)
            e.target.blur()
          }
        }}
      />
      {unit}
    </label>
  )
}
export function Range({ label, min = 0, max, value, onChange, unit = '', start, stop, step = 1 }) {
  return (
    <div className="range">
      <span>{label}</span>
      <input
        aria-label={label + ' slider'}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--progress': 100 * Math.min(1, Math.max(0, (value - min) / (max - min))) + '%' }}
        onPointerDown={start}
        onPointerUp={stop}
        onLostPointerCapture={stop}
        onChange={(e) => onChange(+e.target.value)}
      />
      <Numeric {...{ label, min, max, unit, value, onChange, step }} />
    </div>
  )
}
export function Disclosure({ label, icon: I, children, start = false }) {
  const [open, set] = useState(start)
  return (
    <div className="disclosure">
      <button aria-expanded={open} onClick={() => set(!open)}>
        {I && <I size={16} />}
        {label}
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </button>
      {open && <div>{children}</div>}
    </div>
  )
}
