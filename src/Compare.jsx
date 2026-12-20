import React, { useRef, useEffect, useState, useLayoutEffect } from 'react'
import { ImagePlus, MoveHorizontal, RotateCcw, ZoomIn, ZoomOut, Scan } from 'lucide-react'
import { Btn, Modal, Thumb, useApp } from './ui.jsx'
import { clamp } from './model.mjs'
import { failed, subscribe } from './render.mjs'
import { previewDetails, differenceMap } from './preview.mjs'

function Differences({ source, position }) {
  const target = useRef(),
    [mean, setMean] = useState(null)
  useLayoutEffect(() => {
    const canvas = target.current
    const preview = canvas.parentNode.querySelector('canvas')
    const n = canvas.width
    const g = canvas.getContext('2d', { willReadFrequently: true })
    const compare = () => {
      const w = n * position.zoom * Math.min(source.aspect, 1),
        h = w / source.aspect
      g.clearRect(0, 0, n, n)
      g.drawImage(
        source.image,
        (n - w) / 2 + (position.x * n) / 100,
        (n - h) / 2 + (position.y * n) / 100,
        w,
        h,
      )
      const photo = g.getImageData(0, 0, n, n)
      g.clearRect(0, 0, n, n)
      g.drawImage(preview, 0, 0, n, n)
      const { map, mean } = differenceMap(g.getImageData(0, 0, n, n).data, photo.data)
      g.putImageData(new ImageData(map, n, n), 0, 0)
      setMean(mean)
    }
    compare()
    return subscribe(compare)
  }, [source, position])
  return (
    <>
      <canvas
        width={384}
        height={384}
        className="differenceMap"
        ref={target}
        aria-label="Colour differences inside the shield"
      />
      <output className="meanError" title="Mean absolute RGB difference over overlapping opaque pixels">
        {mean === null
          ? 'No overlap • Drag to align'
          : 'Mean colour difference  ' + mean.toFixed(1) + ' / 255'}
      </output>
    </>
  )
}
const centred = { x: 0, y: 0, zoom: 1 }
export function Compare({ style, close }) {
  const { db, d } = useApp()
  const status = previewDetails(db, failed, style.shape)
  const picker = useRef(),
    drag = useRef(),
    generation = useRef(0)
  const [source, setSource] = useState(null),
    [error, report] = useState(''),
    [position, move] = useState(centred),
    [split, slide] = useState(50),
    [diff, showDiff] = useState(false)
  function reset() {
    move(centred)
    slide(50)
  }
  async function read(file) {
    if (!file) return
    const id = ++generation.current
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type) || file.size > 32e6) {
      report('Choose a PNG, JPEG or WebP under 32 MB.')
      return
    }
    const url = URL.createObjectURL(file)
    let loaded = false
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      if (id !== generation.current) return
      if (image.naturalWidth * image.naturalHeight > 40e6) throw Error()
      report('')
      loaded = true
      showDiff(false)
      setSource({ image, url, aspect: image.naturalWidth / image.naturalHeight })
      reset()
    } catch {
      if (id === generation.current) report('Cannot open this screenshot. Try a smaller crop or a PNG.')
    } finally {
      if (!loaded) URL.revokeObjectURL(url)
    }
  }
  useEffect(() => {
    const paste = (e) => {
      if (e.clipboardData.files.length) {
        e.preventDefault()
        read(e.clipboardData.files[0])
      }
    }
    window.addEventListener('paste', paste)
    return () => {
      generation.current++
      window.removeEventListener('paste', paste)
    }
  }, [])
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url)
    },
    [source],
  )
  const zoomBy = (factor) =>
    move((p) => {
      const zoom = clamp(p.zoom * factor, 0.5, 64)
      return { zoom, x: (p.x * zoom) / p.zoom, y: (p.y * zoom) / p.zoom }
    })
  const nudge = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const step = e.shiftKey ? 2 : 0.2
    move((p) => ({
      ...p,
      x: p.x + step * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
      y: p.y + step * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
    }))
  }
  return (
    <Modal className="comparison" title="Compare with CK3" onClose={close}>
      <div
        className="compareBody"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          read(e.dataTransfer.files[0])
        }}
      >
        <div className="proofWrap">
          <div className="proofLabels">
            {diff ? (
              <>
                <span>Similar</span>
                <i />
                <span>Different</span>
              </>
            ) : (
              <>
                <span>ShieldSmith</span>
                <span>{source ? 'Screenshot' : 'Game preview'}</span>
              </>
            )}
          </div>
          <div
            className={'proofSquare' + (source ? ' aligning' : '')}
            style={{ '--split': split + '%' }}
            tabIndex={source ? 0 : undefined}
            aria-label="Align screenshot"
            onKeyDown={nudge}
            onPointerDown={(e) => {
              if (!source || e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              e.currentTarget.focus()
              drag.current = {
                slide: !!e.target.closest('.divider'),
                x: e.clientX,
                y: e.clientY,
                position,
                split,
              }
            }}
            onPointerMove={(e) => {
              const start = drag.current
              if (!start) return
              const unit = 100 / e.currentTarget.getBoundingClientRect().width
              const x = unit * (e.clientX - start.x),
                y = unit * (e.clientY - start.y)
              if (start.slide) slide(clamp(Math.round(start.split + x), 0, 100))
              else move({ ...start.position, x: start.position.x + x, y: start.position.y + y })
            }}
            onLostPointerCapture={() => {
              drag.current = null
            }}
            onWheel={(e) => {
              if (source) zoomBy(Math.exp(-e.deltaY * 0.0015))
            }}
          >
            <Thumb design={d} shape={style.shape} game px={768} />
            {source && diff && <Differences source={source} position={position} />}
            {source && !diff && (
              <>
                <div className="referenceClip">
                  <img
                    src={source.url}
                    alt="Local CK3 reference"
                    draggable={false}
                    style={{
                      width: 100 * position.zoom * Math.min(source.aspect, 1) + '%',
                      left: 50 + position.x + '%',
                      top: 50 + position.y + '%',
                    }}
                  />
                </div>
                <div className="divider">
                  <MoveHorizontal />
                </div>
              </>
            )}
          </div>
          {source && !diff && (
            <input
              type="range"
              min={0}
              max={100}
              value={split}
              aria-label="Comparison split"
              onChange={(e) => slide(+e.target.value)}
            />
          )}
        </div>
        <div className="compareControls">
          <div>
            {source ? (
              <div className="mode">
                <button
                  className={!diff ? 'active' : ''}
                  aria-pressed={!diff}
                  onClick={() => showDiff(false)}
                >
                  Split view
                </button>
                <button
                  className={diff ? 'active' : ''}
                  aria-pressed={diff}
                  onClick={() => showDiff(true)}
                >
                  Differences
                </button>
              </div>
            ) : (
              <h3>Match the same design</h3>
            )}
            <p>
              {diff
                ? 'Brighter areas differ more. Check the alignment first. Lighting and borders can also change the colours.'
                : source
                  ? 'Drag the image or use arrow keys to align it. Scroll to zoom. Slide the gold line to compare.'
                  : 'Open this design in CK3 and capture the shield. Drop or paste a screenshot here, or choose one from your device.'}
            </p>
          </div>
          <input
            type="file"
            hidden
            aria-label="CK3 screenshot"
            accept="image/png,image/jpeg,image/webp"
            ref={picker}
            onChange={(e) => {
              read(e.target.files[0])
              e.target.value = ''
            }}
          />
          <button className={source ? 'outline' : 'primary'} onClick={() => picker.current.click()}>
            <ImagePlus />
            {source ? 'Replace screenshot' : 'Choose screenshot'}
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {source && (
            <div className="row alignTools">
              <Btn label="Zoom screenshot out" icon={ZoomOut} onClick={() => zoomBy(1 / 1.15)} />
              <span>{Math.round(position.zoom * 100)}%</span>
              <Btn label="Zoom screenshot in" icon={ZoomIn} onClick={() => zoomBy(1.15)} />
              <Btn label="Reset alignment" icon={RotateCcw} onClick={reset} />
            </div>
          )}
          <div className="sourceNotes">
            <strong>
              <Scan />
              {!db.local ? 'Starter artwork' : 'Local artwork'}
            </strong>
            <p>
              {db.local
                ? 'Outline • ' + status.frame + '\nCloth • ' + status.cloth
                : 'Link your game folder in Game content to load the original artwork.'}
            </p>
          </div>
          <small>Screenshots stay on this device and are discarded when you close this window.</small>
        </div>
      </div>
    </Modal>
  )
}
