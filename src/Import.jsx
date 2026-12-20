import { modArchive } from './pack.mjs'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Package, Check } from 'lucide-react'
import { Modal, Thumb, Dropdown, useApp } from './ui.jsx'
import { symbol, uid } from './model.mjs'
import { blockFile, iconFile, size, checkIcon, mosaic, designerMask } from './icons.mjs'
import { iconPixels } from './render.mjs'

const makeCanvas = (n) => Object.assign(document.createElement('canvas'), { width: n, height: n })
export const isPicture = (f) =>
  /\.(png|webp|jpe?g|bmp|gif|avif|svg)$/i.test(f.name) ||
  /^image\/(png|jpeg|webp|bmp|gif|avif)$/.test(f.type)

function convert(src, mode, n, limit, remove, block, scale) {
  const c = makeCanvas(size),
    g = c.getContext('2d')
  g.drawImage(src.canvas, 0, 0)
  if (remove) {
    const pixels = g.getImageData(0, 0, size, size),
      data = pixels.data
    const top = data.findIndex((v, i) => i % 4 === 3 && v >= 128) - 3
    if (top >= 0)
      for (let i = 0; i < data.length; i += 4)
        if (Math.max(...[0, 1, 2].map((j) => Math.abs(data[i + j] - data[top + j]))) <= 28)
          data[i + 3] = 0
    if (!data.some((v, i) => i % 4 === 3 && v > 0))
      throw Error('This removed the entire image. Keep the background or use a transparent PNG.')
    g.putImageData(pixels, 0, 0)
  }
  const token = uid().replaceAll('-', '').slice(0, 16),
    name = src.name
  let l
  if (mode !== 'blocks') {
    const tintable = mode === 'designer'
    let colors = []
    if (tintable) {
      const grid = makeCanvas(48).getContext('2d')
      grid.imageSmoothingQuality = 'high'
      grid.drawImage(c, 0, 0, 48, 48)
      colors = mosaic(grid.getImageData(0, 0, 48, 48).data, 48, limit).colors
      const mask = g.getImageData(0, 0, size, size)
      designerMask(mask.data, colors)
      g.putImageData(mask, 0, 0)
    }
    l = symbol(
      {
        kind: tintable ? 'colored' : 'textured',
        file: iconFile(token, tintable),
        slots: colors.length,
        source: 'ShieldSmith Icons',
      },
      0.5,
      0.45,
      scale,
      colors,
    )
    l.icon = { name, token, png: c.toDataURL() }
  } else {
    if (!block || block.file !== blockFile)
      throw Error(
        'Solid block is missing from your active game content. Try full colour or change the playset.',
      )
    const grid = makeCanvas(n).getContext('2d')
    grid.imageSmoothingQuality = 'high'
    grid.drawImage(c, 0, 0, n, n)
    const { tiles, colors } = mosaic(grid.getImageData(0, 0, n, n).data, n, limit)
    l = symbol({ ...block, slots: colors.length }, 0.5, 0.45, scale, colors)
    l.icon = { name, token, n, tiles }
  }
  checkIcon(l)
  return l
}
export function ImageImport({ close, file }) {
  const { db, d, select, update, view } = useApp()
  const [src, S] = useState(),
    [error, E] = useState(''),
    [busy, B] = useState(false),
    [mode, F] = useState('blocks'),
    [inks, I] = useState(3),
    [n, N] = useState(32),
    [limit, L] = useState(5),
    [remove, R] = useState(false)
  const designer = mode === 'designer',
    full = mode === 'full'
  const input = useRef(),
    job = useRef(0)
  async function read(f) {
    if (!f) return
    const ticket = ++job.current
    E('')
    B(true)
    S(null)
    R(false)
    let img, url
    try {
      if (!isPicture(f) || f.size > 20 * 1024 * 1024)
        throw Error('Choose a supported image up to 20 MB.')
      try {
        if (/\.svg$/i.test(f.name) || f.type === 'image/svg+xml') {
          // Rasterise only in the browser's inert image context. Never inject SVG markup.
          img = new Image()
          url = URL.createObjectURL(new Blob([f], { type: 'image/svg+xml' }))
          img.src = url
          await img.decode()
        } else img = await createImageBitmap(f)
      } catch {
        throw Error('Could not decode this image. Try saving it as a PNG.')
      }
      if (ticket !== job.current) return
      if (img.width * img.height > 40000000) throw Error('Reduce the image to 40 megapixels or less.')
      const canvas = makeCanvas(size),
        g = canvas.getContext('2d')
      const k = size / Math.max(img.width, img.height),
        w = k * img.width,
        h = k * img.height
      g.imageSmoothingQuality = 'high'
      g.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
      if (!g.getImageData(0, 0, size, size).data.some((v, i) => i % 4 === 3 && v))
        throw Error('This image is transparent.')
      S({ name: f.name.replace(/\.[^.]*$/, '').slice(0, 96) || 'Imported image', canvas })
    } catch (e) {
      if (ticket === job.current) E(e.message)
    } finally {
      img?.close?.()
      if (url) URL.revokeObjectURL(url)
      if (ticket === job.current) B(false)
    }
  }
  useEffect(() => {
    read(file)
  }, [file])
  useEffect(() => {
    const paste = (e) => {
      if (e.clipboardData.files[0]) {
        e.preventDefault()
        read(e.clipboardData.files[0])
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [])
  const result = useMemo(() => {
    if (!src) return {}
    try {
      const layer = convert(
        src,
        mode,
        n,
        designer ? inks : limit,
        remove,
        db.catalog.get('colored:ce_block_02'),
        d.layers.length ? 0.49 : 0.7,
      )
      return { layer, design: { ...d, layers: [...d.layers, layer] } }
    } catch (e) {
      return { error: e.message }
    }
  }, [src, mode, inks, n, limit, remove, db, d])
  return (
    <Modal title="Import image" onClose={close} className="imageModal">
      <input
        ref={input}
        type="file"
        hidden
        accept=".png,.jpg,.jpeg,.webp,.bmp,.gif,.avif,.svg"
        onChange={(e) => {
          read(e.target.files[0])
          e.target.value = ''
        }}
      />
      <button className={'dropImage ' + (src ? 'loaded' : '')} onClick={() => input.current.click()}>
        <ImagePlus />
        {src ? (
          <>
            <span>{src.name}</span>
            <small>Change image</small>
          </>
        ) : busy ? (
          'Reading image…'
        ) : (
          'Choose, drop or paste an image'
        )}
      </button>
      {!src && (
        <small>
          PNG, JPEG, WebP, BMP, SVG, AVIF or the first frame of a GIF. Up to 20 MB. Your image stays on
          this device.
        </small>
      )}
      <div className="row toggleImport">
        <button
          className={mode === 'blocks' ? 'active' : ''}
          aria-pressed={mode === 'blocks'}
          onClick={() => F('blocks')}
        >
          Blocks · No mod
        </button>
        <button
          className={designer ? 'active' : ''}
          aria-pressed={designer}
          onClick={() => F('designer')}
        >
          Tintable · Mod
        </button>
        <button className={full ? 'active' : ''} aria-pressed={full} onClick={() => F('full')}>
          Full colour · Mod
        </button>
      </div>
      {src && (
        <div className="iconProof">
          <div>
            <img alt="Original image" src={src.canvas.toDataURL()} />
            <small>Original</small>
          </div>
          <div>
            {result.design ? (
              <Thumb design={result.design} shape={view.shape} px={320} />
            ) : (
              <span>—</span>
            )}
            <small>
              {full
                ? 'Texture preview'
                : designer
                  ? 'Designer emblem'
                  : (result.layer?.icon.tiles.length ?? 0) + ' blocks'}
            </small>
          </div>
        </div>
      )}
      {src && designer && (
        <Dropdown
          wide
          label="Designer colours"
          items={[
            { value: '1', label: 'Silhouette' },
            { value: '2', label: '2 colours' },
            { value: '3', label: '3 colours' },
          ]}
          value={String(inks)}
          onChange={(v) => I(+v)}
        >
          {inks === 1 ? 'Silhouette' : 'Up to ' + inks + ' editable colours'}
        </Dropdown>
      )}
      {src && mode === 'blocks' && (
        <div className="row">
          <Dropdown
            wide
            label="Grid detail"
            items={['16', '24', '32', '48']}
            value={String(n)}
            onChange={(v) => N(+v)}
          >
            {n} × {n} grid
          </Dropdown>
          <Dropdown
            wide
            label="Image colours"
            items={[
              { value: '1', label: 'Silhouette' },
              { value: '3', label: '3 colours' },
              { value: '5', label: '5 colours' },
            ]}
            value={String(limit)}
            onChange={(v) => L(+v)}
          >
            {limit === 1 ? 'Silhouette' : limit + ' colours'}
          </Dropdown>
        </div>
      )}
      {src && (
        <label className="check">
          <input type="checkbox" checked={remove} onChange={(e) => R(e.target.checked)} />
          Remove the first solid colour and similar shades
        </label>
      )}
      <small>
        {designer
          ? 'Creates a single 256 × 256 emblem with up to three editable colours and a designer entry under Manmade. Requires the local mod from Use in CK3.'
          : full
            ? 'Keeps transparency in a 256 × 256 texture. Download and enable its local mod from Use in CK3. Designer paste support is unverified.'
            : 'Rebuilds the icon with base game blocks. Simple shapes work best. Edges may show seams and large designs can slow CK3. Recolour blocks in Properties.'}
      </small>
      {(error || result.error) && (
        <p className="error" role="alert">
          {error || result.error}
        </p>
      )}
      <button
        className="primary"
        disabled={!result.layer || busy}
        onClick={() => {
          update((doc) => doc.layers.push(result.layer))
          select([result.layer.id])
          close()
        }}
      >
        Add icon to shield
      </button>
    </Modal>
  )
}
export function IconPack({ images, download, enabled, onConfirm }) {
  const [v, V] = useState(''),
    [name, N] = useState(''),
    [err, E] = useState(''),
    [busy, B] = useState(false)
  return (
    <div className="pack">
      <b>Local icon mod required</b>
      <small>
        CK3 needs {images.size === 1 ? 'this texture' : 'these ' + images.size + ' textures'} on disk.
        Enter your game version for the launcher descriptor.
      </small>
      <div className="row">
        <input
          aria-label="CK3 version"
          value={v}
          onChange={(e) => {
            V(e.target.value)
            E('')
            N('')
          }}
          placeholder="e.g. 1.20.1.2"
        />
        <button
          className="outline"
          disabled={busy || !v.trim()}
          onClick={async () => {
            B(true)
            E('')
            try {
              const pack = await modArchive(images, v.trim(), iconPixels)
              download(pack.filename, new Blob([pack.bytes], { type: 'application/zip' }))
              N(pack.name)
            } catch (e) {
              E(e.message)
            } finally {
              B(false)
            }
          }}
        >
          {name ? <Check /> : <Package />}Download mod
        </button>
      </div>
      {err && (
        <small className="error" role="alert">
          {err}
        </small>
      )}
      <small>
        Extract the .mod file and its matching folder together into Documents/Paradox
        Interactive/Crusader Kings III/mod. Enable {name || 'ShieldSmith Icons'} in your playset, then
        restart CK3. Keep it enabled for this save.
      </small>
      <small>
        Experimental.{' '}
        {[...images.values()].some((l) => l.kind === 'textured')
          ? 'The designer may discard full-colour emblems. If so, try Tintable or Blocks.'
          : 'Look under Manmade in the designer. If the symbol is missing, try Blocks.'}
      </small>
      <label className="check">
        <input type="checkbox" checked={enabled} onChange={(e) => onConfirm(e.target.checked)} />
        I’ll use the matching mod with this design
      </label>
    </div>
  )
}
