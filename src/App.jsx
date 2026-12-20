import { Compare } from './Compare.jsx'
import { previewFor, previewDetails } from './preview.mjs'
import { Book } from './Book.jsx'
import { Recolour } from './Recolour.jsx'
import { Cadet } from './Cadet.jsx'
import { Describe } from './Describe.jsx'
import { ImageImport, IconPack, isPicture } from './Import.jsx'
import { imageLayers } from './icons.mjs'
import React, { useEffect, useState, useRef, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Palette,
  BookOpen,
  ChevronDown,
  FilePlus,
  Feather,
  Copy,
  Clipboard,
  FolderOpen,
  History as Clock,
  Files,
  Undo2,
  Redo2,
  Trash2,
  Pencil,
  Check,
  Save,
  Settings,
  CircleHelp,
  ArrowUp,
  ArrowDown,
  Lock,
  Unlock,
  Replace,
  GitFork,
  Combine,
  ClipboardPaste,
  Group,
  Ungroup,
  CloudCheck,
  Shield,
  ImageDown,
  FileText,
  FolderSearch,
  RefreshCw,
  ChevronRight,
} from 'lucide-react'
import { Context, Btn, Item, Dropdown, Range, Modal, Thumb, useApp } from './ui.jsx'
import { Library, presets, AssetInfo, openTemplate } from './library.jsx'
import { Inspector } from './inspector.jsx'
import { Stage } from './stage.jsx'
import {
  design,
  ref,
  clone,
  uid,
  duplicate,
  symbol,
  at,
  project,
  unpack,
  gold,
  red,
  blue,
  cream,
  keyOf,
} from './model.mjs'
import { readScript, serialize, validate, definitions } from './script.mjs'
import { History, get, put, recover, save } from './store.mjs'
import { setAssets, failed, render, prepare, png, inputs, library } from './render.mjs'
import { merge, record, relative } from './catalog.mjs'
import { arrangements, replaceArrangement, combine, divisions } from './create.mjs'
const desktop = window.desktop
const readClipboard = () => (desktop ? desktop.paste() : navigator.clipboard.readText())
const writeClipboard = (s) => (desktop ? desktop.copy(s) : navigator.clipboard.writeText(s))
function download(filename, data) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }),
  )
  link.download = filename.replace(/[<>:"/\\|?*]/g, '_')
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
const defaults = {
  flat: false,
  game: undefined,
  gameShape: undefined,
  shape: 'Heater',
  snap: true,
  grid: false,
}
// Share untouched nested documents during a drag. Mutations are confined to
// scalar transforms in the active section until the gesture is committed.
function copyPath(doc, path) {
  const [head, ...rest] = path
  return {
    ...doc,
    layers: doc.layers.map((l) =>
      !head ? { ...l } : l.id === head ? { ...l, sub: copyPath(l.sub, rest) } : l,
    ),
  }
}
function App() {
  const [history] = useState(() => new History(recover()))
  const [root, setRoot] = useState(history.current),
    [hover, preview] = useState(null)
  const [path, route] = useState([]),
    [ids, setIds] = useState(() => (root.layers.length ? [root.layers.at(-1).id] : []))
  const [left, leftChange] = useState(innerWidth > 880),
    [right, rightChange] = useState(innerWidth > 880),
    [tab, setTab] = useState('Symbols')
  function setLeft(v) {
    leftChange(v)
    if (innerWidth <= 880 && v) rightChange(false)
  }
  function setRight(v) {
    rightChange(v)
    if (innerWidth <= 880 && v) leftChange(false)
  }
  useEffect(() => {
    const small = matchMedia('(max-width:880px)'),
      change = () => {
        leftChange(!small.matches)
        rightChange(!small.matches)
      }
    small.addEventListener('change', change)
    return () => small.removeEventListener('change', change)
  }, [])
  const [view, V] = useState(() => get('view', defaults)),
    [prefs, F] = useState(() =>
      get('prefs', { recent: [], tags: {}, stars: [], cols: 4, recentColors: [], favColors: [] }),
    )
  const [popup, modal] = useState(null),
    [menu, showMenu] = useState(null),
    [toast, msg] = useState(''),
    [saved, status] = useState('Saved')
  const [transient, display] = useState('hide'),
    [replacing, setReplacing] = useState(false)
  const [sources, sourcesSet] = useState([]),
    [indexing, busy] = useState(!!desktop),
    [playset, PS] = useState('')
  const [profile, chooseProfile] = useState(() => get('profile', 'current')),
    [mods, chooseMods] = useState(() => get('mods', []))
  const folder = useRef(),
    picker = useRef(),
    timer = useRef(),
    buffer = useRef([]),
    interaction = useRef(),
    pending = useRef(root)
  const d = at(root, path),
    focus = d.layers.find((x) => x.id === ids.at(-1))
  const db = useMemo(() => {
    const db = merge(sources, profile, mods)
    setAssets(db)
    return db
  }, [sources, profile, mods])
  const notice = (s) => {
    msg(s)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => msg(''), 3300)
  }
  const preference = (key, v) =>
    F((p) => {
      let next = { ...p, [key]: v }
      try {
        put('prefs', next)
      } catch {}
      return next
    })
  const setView = (partial) =>
    V((prev) => {
      const next = { ...prev, ...partial }
      try {
        put('view', next)
      } catch {}
      return next
    })
  const [moving, setMoving] = useState(false)
  function start() {
    setMoving(true)
    if (!interaction.current) interaction.current = history.current
  }
  function stop() {
    if (!interaction.current) return
    const base = interaction.current
    interaction.current = null
    setMoving(false)
    if (JSON.stringify(base) !== JSON.stringify(pending.current)) history.commit(pending.current, base)
    setRoot(history.current)
    pending.current = history.current
  }
  function cancel() {
    if (interaction.current) {
      interaction.current = null
      setMoving(false)
      pending.current = history.current
      setRoot(history.current)
    }
  }
  function commit(next) {
    preview(null)
    pending.current = next
    if (!interaction.current) history.commit(next)
    setRoot(next)
  }
  function update(change) {
    const next = interaction.current ? copyPath(pending.current, path) : clone(pending.current)
    change(at(next, path))
    commit(next)
  }
  function mutate(fn) {
    update((doc) => doc.layers.filter((l) => ids.includes(l.id) && !l.locked).forEach(fn))
  }
  function select(list, mode = 'handles', add = false, single = false) {
    let picked = [...list]
    const group = d.layers.find((l) => list.includes(l.id))?.group
    if (group && !single && list.length === 1)
      picked = d.layers.filter((l) => l.group === group).map((l) => l.id)
    if (add)
      picked = picked.every((id) => ids.includes(id))
        ? ids.filter((id) => !picked.includes(id))
        : [...new Set([...ids, ...picked])]
    setIds(picked)
    display(mode)
    setReplacing(false)
    return picked
  }
  const enter = (id) => {
    route([...path, id])
    select([])
    setTab('Symbols')
  }
  const back = () => {
    route(path.slice(0, -1))
    setIds([path.at(-1)])
    display('hide')
  }
  function persist(doc) {
    try {
      const c = document.createElement('canvas')
      c.width = c.height = 112
      render(c, doc, { thumb: true })
      save(doc, c.toDataURL())
      status('Saved')
    } catch {
      status('Save a copy')
    }
  }
  useEffect(() => {
    status('Saving…')
    const t = setTimeout(() => {
      if (!interaction.current) persist(root)
    }, 450)
    const end = () => {
      try {
        put('current', pending.current)
      } catch {}
    }
    window.addEventListener('pagehide', end)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pagehide', end)
    }
  }, [root, db, moving])
  function open(doc, settings) {
    persist(root)
    route([])
    const next = clone(doc)
    commit(next)
    display('hide')
    setIds(next.layers.length ? [next.layers.at(-1).id] : [])
    setReplacing(false)
    if (settings) setView({ ...defaults, ...settings })
    modal(null)
    showMenu(null)
  }
  function scan() {
    busy(true)
    sourcesSet([])
    desktop.scan().catch(() => {
      busy(false)
      notice('Game content could not be read.')
    })
  }
  useEffect(() => {
    if (!desktop) return
    desktop.listen((m) => {
      if (m.source) sourcesSet((s) => [...s, m.source])
      if (m.done) {
        busy(false)
        PS(m.playset)
      }
      if (m.error) {
        busy(false)
        notice('Some game content could not be read. Try locating the game again.')
      }
    })
    scan()
  }, [])
  async function locate() {
    if (desktop) {
      if (await desktop.choose()) scan()
    } else folder.current.click()
  }
  async function loadFolder(event) {
    const files = [...event.target.files]
    event.target.value = ''
    if (!files.length) return
    busy(true)
    const name = files[0].webkitRelativePath.split('/')[0],
      list = []
    const base = /^(game|crusader kings iii)$/i.test(name)
    for (const f of files) {
      const p = relative(f.webkitRelativePath)
      if (!p || f.size > 48e6) continue
      try {
        const data = record(p, /\.(txt|ya?ml)$/.test(p) ? await f.text() : '')
        const token = f.webkitRelativePath + f.size + f.lastModified
        if (data.asset) inputs.set(token, f)
        list.push({ ...data, p, token, stamp: token })
      } catch {}
      if (list.length % 200 === 0) await new Promise((r) => setTimeout(r, 0))
    }
    if (list.length)
      sourcesSet((s) => [
        ...s.filter((v) => v.id !== name),
        { name: base ? 'Base game' : name, base, enabled: true, id: name, files: list },
      ])
    else notice('No coat of arms content found. Select the game or mod folder.')
    busy(false)
  }
  function insert(item, point) {
    if (innerWidth <= 880) setLeft(false)
    const asset = db.catalog.get(item.id) || item
    if (failed.has(asset.id)) {
      notice('This image could not be opened. Choose another asset.')
      return
    }
    if (item.kind === 'design') {
      try {
        const next = openTemplate(item, db)
        open(item.source === 'My projects' ? next : duplicate(next, next.name))
      } catch {
        notice('This design could not be read. Check its mod dependencies.')
        return
      }
    } else if (item.kind === 'pattern') {
      if (d.onlySubs) {
        notice('Open a section to edit its background.')
        return
      }
      update((doc) => {
        doc.bg = {
          ...ref(asset),
          colors: Array.from(
            { length: asset.slots || 3 },
            (_, i) => doc.bg.colors[i] || [blue, red, gold][i],
          ),
        }
        for (const l of doc.layers) if (l.mask) l.mask = l.mask.filter((i) => i <= doc.bg.colors.length)
      })
      select([])
    } else if (replacing && focus) {
      mutate((l) => {
        if (!l.sub)
          Object.assign(l, ref(asset), {
            icon: undefined,
            colors: Array.from(
              { length: asset.slots ?? 3 },
              (_, i) => l.colors[i] || [gold, cream, red][i],
            ),
          })
      })
      setReplacing(false)
    } else {
      let l = symbol(
        { ...asset, slots: asset.slots ?? 3 },
        point?.x ?? 0.5,
        point?.y ?? 0.46,
        d.layers.length ? 0.36 : 0.72,
      )
      update((doc) => doc.layers.push(l))
      select([l.id])
    }
    preference('recent', [item.id, ...prefs.recent.filter((v) => v !== item.id)].slice(0, 100))
  }
  function moveHistory(redo) {
    cancel()
    const next = history.move(redo)
    setRoot(next)
    pending.current = next
    preview(null)
    let dest = next,
      valid = []
    for (const id of path) {
      const section = dest.layers.find((l) => l.id === id)?.sub
      if (!section) break
      valid.push(id)
      dest = section
    }
    route(valid)
    setIds(ids.filter((id) => dest.layers.some((l) => l.id === id)))
  }
  function action(key) {
    showMenu(null)
    const picked = d.layers.filter((l) => ids.includes(l.id))
    if (key === 'save') {
      persist(root)
      download(root.name + '.shieldsmith', project(root, view))
      return
    }
    if (key === 'open') {
      picker.current.click()
      return
    }
    if (key === 'undo' || key === 'redo') {
      moveHistory(key === 'redo')
      return
    }
    if (key === 'replace') {
      setTab('Symbols')
      setLeft(true)
      setReplacing(true)
      return
    }
    if (key === 'copy') {
      buffer.current = clone(picked)
      notice('Selection copied')
      return
    }
    if (key === 'duplicate' || key === 'paste') {
      const items = clone(key === 'paste' ? buffer.current : picked.filter((l) => !l.locked))
      if (!items.length) {
        if (key === 'paste')
          readClipboard()
            .then(openText)
            .catch(() => modal('import'))
        return
      }
      if (path.length && items.some((l) => l.sub)) {
        notice('Sections can only be pasted into the main design.')
        return
      }
      const groups = new Map()
      for (const l of items) {
        l.id = uid()
        l.x += 0.045
        l.y += 0.045
        delete l.depth
        if (l.group) {
          if (!groups.has(l.group)) groups.set(l.group, uid())
          l.group = groups.get(l.group)
        }
      }
      update((doc) => doc.layers.push(...items))
      select(items.map((l) => l.id))
      return
    }
    if (!picked.length) return
    if (key === 'group') {
      const g = focus?.group ? null : uid()
      mutate((l) => (l.group = g))
      return
    }
    if (key === 'lock') {
      update((doc) =>
        doc.layers.filter((l) => ids.includes(l.id)).forEach((l) => (l.locked = !focus.locked)),
      )
      return
    }
    if (key === 'delete') {
      update((doc) => (doc.layers = doc.layers.filter((l) => !ids.includes(l.id) || l.locked)))
      select([])
      return
    }
    if (key === 'up' || key === 'down')
      update((doc) => {
        const list = doc.layers,
          step = key === 'up' ? 1 : -1
        for (
          let i = step === 1 ? list.length - 2 : 1;
          i >= 0 && i < list.length && list[i + step];
          i -= step
        ) {
          if (ids.includes(list[i].id) && !list[i].locked && !ids.includes(list[i + step].id))
            [list[i], list[i + step]] = [list[i + step], list[i]]
        }
        list.forEach((l) => delete l.depth)
      })
  }
  function openText(raw) {
    try {
      if (raw.trim().startsWith('{') && raw.includes('"app"')) {
        let p = unpack(raw)
        open(p.design, p.view)
      } else {
        const group = definitions(raw)
        if (group.size > 1) {
          modal({ type: 'choose', group, raw })
          return true
        }
        open(readScript(raw, undefined, db.defs, db.catalog))
      }
      notice('Opened an editable copy')
      return true
    } catch {
      notice('Could not open this design. Use a ShieldSmith project or CK3 coat of arms text.')
      return false
    }
  }
  async function readFile(f) {
    if (!f) return
    if (isPicture(f)) return modal({ type: 'image', file: f })
    if (f.size > 32e6) {
      notice('Choose a design file under 32 MB.')
      return
    }
    try {
      openText(await f.text())
    } catch {
      notice('The selected file could not be read.')
    }
  }
  useEffect(() => {
    function press(e) {
      if (popup || e.target.closest('input,select,textarea,[contenteditable]')) return
      let k = e.key.toLowerCase(),
        cmd = e.metaKey || e.ctrlKey
      if (k === 'escape') {
        showMenu(null)
        cancel()
        if (replacing) setReplacing(false)
        else if (ids.length) select([])
        else if (path.length) back()
        return
      }
      if (cmd && ['d', 'o', 's', 'z', 'y', 'c', 'v', 'g', 'a'].includes(k)) {
        e.preventDefault()
        if (k === 'a')
          select(
            d.layers.filter((l) => !l.locked).map((l) => l.id),
            'handles',
            false,
            true,
          )
        else
          action(
            {
              d: 'duplicate',
              o: 'open',
              s: 'save',
              z: e.shiftKey ? 'redo' : 'undo',
              y: 'redo',
              c: 'copy',
              v: 'paste',
              g: 'group',
            }[k],
          )
        return
      }
      if (k === 'delete' || k === 'backspace') action('delete')
      if (k.startsWith('arrow') && ids.length) {
        e.preventDefault()
        let step = e.shiftKey ? 0.025 : 0.0025
        mutate((l) => {
          l.x += step * ((k === 'arrowright') - (k === 'arrowleft'))
          l.y += step * ((k === 'arrowdown') - (k === 'arrowup'))
        })
      }
    }
    const outside = (e) => {
      if (!e.target.closest('.menu,.file')) showMenu(null)
    }
    window.addEventListener('keydown', press)
    window.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('pointerdown', outside)
    }
  })
  const context = (e) =>
    showMenu({
      x: Math.min(e.clientX, innerWidth - 225),
      y: Math.max(8, Math.min(e.clientY, innerHeight - 324)),
    })
  const api = {
    moving,
    goTo: (path, id) => {
      route(path)
      setLeft(true)
      setTab(id ? 'Symbols' : 'Backgrounds')
      setIds(id ? [id] : [])
      setReplacing(!!id)
    },
    root,
    d,
    hover: hover ? at(hover, path) : null,
    path,
    enter,
    back,
    preview,
    clearPreview: () => preview(null),
    commit,
    open,
    openText,
    ids,
    focus,
    select,
    action,
    update,
    mutate,
    stop,
    start,
    cancel,
    view,
    previewMode: previewFor(view, db),
    setView,
    prefs,
    preference,
    db,
    history,
    notice,
    popup,
    modal,
    menu,
    showMenu,
    context,
    transient,
    replacing,
    setReplacing,
    left,
    right,
    setLeft,
    setRight,
    insert,
    tab,
    setTab,
    saved,
    indexing,
    sources,
    scan,
    locate,
    playset,
    profile,
    setProfile: (p) => {
      put('profile', p)
      chooseProfile(p)
    },
    mods,
    setMods: (m) => {
      put('mods', m)
      chooseMods(m)
    },
  }
  // The library has no animated state during a gesture. A stable nested
  // context keeps hundreds of tiles out of rotation and pointer updates.
  const libraryPanel = useMemo(
    () => (
      <Context.Provider value={api}>
        <Library />
      </Context.Provider>
    ),
    [left, tab, db, prefs, replacing, root.id, moving, moving ? null : root, ids, indexing, path],
  )
  return (
    <Context.Provider value={api}>
      <div
        className="app"
        onDrop={(e) => {
          e.preventDefault()
          if (popup !== 'compare') readFile(e.dataTransfer.files[0])
        }}
        onDragOver={(e) => e.preventDefault()}
      >
        <input
          hidden
          type="file"
          accept=".txt,.shieldsmith,.json,.coa,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.svg"
          ref={picker}
          onChange={(e) => {
            readFile(e.target.files[0])
            e.target.value = ''
          }}
        />
        <input hidden type="file" multiple webkitdirectory="" ref={folder} onChange={loadFolder} />
        <Top />
        <div className="layout">
          {left && libraryPanel}
          <Stage />
          {right && <Inspector />}
        </div>
        {menu && <Menu />}
        {popup && <Dialogs />}
        {toast && !popup && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
function Top() {
  const { root, action, history, menu, showMenu, modal, commit, saved } = useApp()
  const [editing, E] = useState(false)
  function name(e) {
    const n = e.target.value.trim()
    if (n && n !== root.name) commit({ ...root, name: n })
    E(false)
  }
  return (
    <header className="top">
      <div className="brand">
        <svg viewBox="0 0 40 44" className="crest">
          <path
            d="M3 5 Q12 6 20 2 Q28 6 37 5 L36 21 Q35 33 20 41 Q5 33 4 21Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <path
            d="M7 9L16 11L20 6L24 11L33 9L29 19H11ZM11 21H29L27 24H22V34L20 36L18 34V24H13Z"
            fill="currentColor"
          />
        </svg>
        <span>ShieldSmith</span>
      </div>
      <i />
      <button
        className="file"
        onClick={(e) => showMenu(menu ? null : { file: true, x: e.currentTarget.offsetLeft, y: 55 })}
      >
        File <ChevronDown size={14} />
      </button>
      <i />
      <Btn
        label="Undo (Ctrl+Z)"
        icon={Undo2}
        disabled={!history.past.length}
        onClick={() => action('undo')}
      />
      <Btn
        label="Redo (Ctrl+Y)"
        icon={Redo2}
        disabled={!history.future.length}
        onClick={() => action('redo')}
      />
      <Btn label="House colours" icon={Palette} className="houseTool" onClick={() => modal('colours')}>
        <span>Recolour</span>
      </Btn>
      <div className="title">
        {editing ? (
          <input
            autoFocus
            defaultValue={root.name}
            onFocus={(e) => e.target.select()}
            onBlur={name}
            maxLength={96}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.target.blur()
              if (e.key === 'Escape') {
                e.target.value = root.name
                e.target.blur()
              }
            }}
          />
        ) : (
          <button title="Rename design" onClick={() => E(true)}>
            <span>{root.name}</span>
            <Pencil size={13} />
          </button>
        )}
      </div>
      <div className="spacer" />
      <Btn label="Roll of arms" icon={BookOpen} className="houseTool" onClick={() => modal('book')}>
        <span>Roll of arms</span>
      </Btn>
      <button
        className="saved"
        title="Local autosave and previous versions"
        onClick={() => (saved === 'Save a copy' ? action('save') : modal('recent'))}
      >
        <CloudCheck size={16} />
        {saved}
      </button>
      <Btn label="Help and shortcuts" icon={CircleHelp} size={18} onClick={() => modal('help')} />
      <button className="primary use" onClick={() => modal('export')}>
        <Clipboard size={16} />
        Use in CK3
      </button>
    </header>
  )
}
function Menu() {
  const { menu, showMenu, action, focus, open, modal, root, ids } = useApp()
  const show = (key) => {
    showMenu(null)
    modal(key)
  }
  return (
    <div className="pop menu" style={{ left: menu.x, top: menu.y }}>
      {menu.file ? (
        <>
          <Item icon={FilePlus} onClick={() => open(design())}>
            New design
          </Item>
          <Item icon={FolderOpen} shortcut="Ctrl O" onClick={() => action('open')}>
            Open file
          </Item>
          <Item icon={ClipboardPaste} onClick={() => show('import')}>
            Paste from CK3
          </Item>
          <Item icon={Clock} onClick={() => show('recent')}>
            Projects & versions
          </Item>
          <hr />
          <Item icon={Save} shortcut="Ctrl S" onClick={() => action('save')}>
            Save project as…
          </Item>
          <Item icon={Files} onClick={() => open(duplicate(root))}>
            Duplicate project
          </Item>
          <Item icon={ImageDown} onClick={() => show('export')}>
            Export…
          </Item>
          {root.original && (
            <Item
              icon={FileText}
              onClick={() => {
                showMenu(null)
                download(root.name + ' original.txt', root.original)
              }}
            >
              Save original text
            </Item>
          )}
          <hr />
          <Item icon={Feather} onClick={() => show('describe')}>
            Describe your house
          </Item>
          <Item icon={GitFork} onClick={() => show('cadet')}>
            Create cadet branch
          </Item>
          <Item icon={Combine} onClick={() => show('combine')}>
            Combine houses
          </Item>
          <hr />
          <Item icon={Settings} onClick={() => show('content')}>
            Game content
          </Item>
          <Item icon={CircleHelp} onClick={() => show('help')}>
            Help & shortcuts
          </Item>
        </>
      ) : (
        [
          ['Duplicate', Copy, 'duplicate', 'Ctrl D'],
          ['Copy', Clipboard, 'copy', 'Ctrl C'],
          ['Paste', ClipboardPaste, 'paste', 'Ctrl V'],
          ['Move forward', ArrowUp, 'up'],
          ['Move backward', ArrowDown, 'down'],
          [focus?.locked ? 'Unlock' : 'Lock', Lock, 'lock'],
          ...(ids.length > 1
            ? [[focus?.group ? 'Ungroup' : 'Group', Group, 'group']]
            : focus?.sub
              ? []
              : [['Replace symbol', Replace, 'replace']]),
          ['Delete', Trash2, 'delete', 'Del'],
        ].map(([label, I, key, short]) => (
          <Item key={key} icon={I} shortcut={short} onClick={() => action(key)}>
            {label}
          </Item>
        ))
      )}
    </div>
  )
}
function Dialogs() {
  const a = useApp(),
    {
      popup,
      modal,
      db,
      root,
      d,
      path,
      open,
      openText,
      commit,
      action,
      ids,
      select,
      focus,
      notice,
      setTab,
      setLeft,
    } = a
  const close = () => modal(null)
  const style = a.previewMode
  const status = previewDetails(db, failed, style.shape)
  const [text, T] = useState(''),
    [err, E] = useState(''),
    [which, W] = useState(0),
    [mode, M] = useState(0),
    [qty, Q] = useState(6),
    [gap, G] = useState(100),
    [copied, C] = useState(false)
  const [enabled, confirmPack] = useState(false)
  const [ready, R] = useState(false)
  const [modKey, K] = useState(root.key || '')
  const [resolution, setResolution] = useState('2048')
  const [projects] = useState(() => get('projects', []))
  useEffect(() => {
    if (popup === 'export')
      prepare(root, style.shape)
        .then(() => R(true))
        .catch(() => E('An image failed to load. Check game content.'))
  }, [popup, db, style.shape])
  const wrap = (title, children, cls = '') => (
    <Modal title={title} onClose={close} className={cls}>
      {children}
      {err && <p className="error">{err}</p>}
    </Modal>
  )
  if (popup === 'compare') return <Compare close={close} style={style} />
  if (popup === 'book') return <Book close={close} projects={projects} download={download} />
  if (popup === 'colours') return <Recolour close={close} />
  if (popup === 'describe') return <Describe close={close} projects={projects} />
  if (popup.type === 'image') return <ImageImport close={close} file={popup.file} />
  if (popup.type === 'asset') return <AssetInfo item={popup.item} close={close} />
  if (popup === 'import')
    return wrap(
      'Paste from CK3',
      <>
        <p>Choose Copy to Clipboard in the CK3 coat of arms editor, then paste your design here.</p>
        <textarea
          aria-label="CK3 definition"
          placeholder="Paste your coat of arms here…"
          autoFocus
          value={text}
          onChange={(e) => T(e.target.value)}
        />
        <div className="row">
          <button
            onClick={() =>
              readClipboard()
                .then(T)
                .catch(() => E('Press Ctrl+V in the text box to paste.'))
            }
          >
            <ClipboardPaste />
            Read clipboard
          </button>
          <button
            className="primary"
            disabled={!text.trim()}
            onClick={() => {
              if (!openText(text))
                E('No readable coat of arms found. Copy the whole design, including the outer braces.')
            }}
          >
            Open design
          </button>
        </div>
      </>,
    )
  if (popup.type === 'choose')
    return wrap(
      'Choose a design',
      <>
        <input placeholder="Search designs" value={text} onChange={(e) => T(e.target.value)} />
        <div className="projectlist">
          {[...popup.group.keys()]
            .filter((k) => k.toLowerCase().includes(text.toLowerCase()))
            .slice(0, 200)
            .map((key) => (
              <Item
                key={key}
                icon={Shield}
                onClick={() => {
                  try {
                    open(readScript(popup.raw, key, db.defs, db.catalog))
                  } catch {
                    E('This definition could not be read.')
                  }
                }}
              >
                {key}
              </Item>
            ))}
        </div>
      </>,
    )
  if (popup === 'content')
    return wrap(
      'Game content',
      <>
        <p>
          {a.indexing
            ? 'Reading local content…'
            : db.local
              ? 'Game folder connected. ' +
                db.catalog.size +
                ' assets and ' +
                db.designs.length +
                ' designs indexed.'
              : 'Using the starter library. Locate your game to preview the actual CK3 artwork.'}
        </p>
        {style.game && (
          <div className="assetFacts">
            <div>
              <small>Outline</small>
              {status.frame}
            </div>
            <div>
              <small>Cloth</small>
              {status.cloth}
            </div>
          </div>
        )}
        <button className="primary" onClick={a.locate}>
          <FolderSearch />
          Locate Crusader Kings III
        </button>
        {!desktop && (
          <small>
            The browser can read a selected game or mod folder for this session. Use the Windows app for
            automatic discovery.
          </small>
        )}
        <label>
          Content profile
          <Dropdown
            wide
            label="Content profile"
            value={a.profile}
            onChange={a.setProfile}
            items={[
              { value: 'current', label: a.playset || 'Current playset' },
              { value: 'base', label: 'Base game only' },
              { value: 'all', label: 'All installed content' },
              { value: 'custom', label: 'Choose mods' },
            ]}
          >
            {
              {
                current: a.playset || 'Current playset',
                base: 'Base game only',
                all: 'All installed content',
                custom: 'Choose mods',
              }[a.profile]
            }
          </Dropdown>
        </label>
        <div className="projectlist">
          {a.sources
            .filter((s) => !s.base)
            .map((s) => (
              <label className="check" key={s.id}>
                <input
                  type="checkbox"
                  disabled={a.profile !== 'custom' || s.dlc}
                  checked={
                    a.profile === 'custom'
                      ? s.dlc || a.mods.includes(s.id)
                      : a.profile === 'all' || (s.enabled && a.profile === 'current')
                  }
                  onChange={(e) =>
                    a.setMods(e.target.checked ? [...a.mods, s.id] : a.mods.filter((k) => k !== s.id))
                  }
                />
                {s.name}
                <small>{s.files.filter((f) => f.asset).length}</small>
              </label>
            ))}
        </div>
        {a.profile === 'custom' && !a.sources.some((s) => !s.base && !s.dlc) && (
          <p>No mods found. Use Locate to add a mod folder.</p>
        )}
        {db.messages.map((m, i) => (
          <small key={i}>{m}</small>
        ))}
        <div className="row">
          {desktop && (
            <button onClick={a.scan}>
              <RefreshCw />
              Rescan
            </button>
          )}
          <button className="outline" onClick={close}>
            Done
          </button>
        </div>
      </>,
    )
  if (popup === 'recent') {
    const list = mode ? projects.find((r) => r.d.id === root.id)?.versions || [] : projects
    return wrap(
      'Projects & versions',
      <>
        <div className="mode">
          <button className={!mode ? 'active' : ''} onClick={() => M(0)}>
            Recent projects
          </button>
          <button className={mode ? 'active' : ''} onClick={() => M(1)}>
            Previous versions
          </button>
        </div>
        <div className="projectlist">
          {!list.length && <p>Saved versions appear here as you edit.</p>}
          {list.map(({ d, when, thumb }, i) => (
            <button className="project" key={i} onClick={() => open(d)}>
              {thumb ? <img src={thumb} /> : <Thumb design={d} />}
              <div>
                <b>{d.name}</b>
                <small>{new Date(when).toLocaleString()}</small>
              </div>
              <ChevronRight />
            </button>
          ))}
        </div>
        <small>Automatic saves stay on this device. Save a project file for a permanent copy.</small>
      </>,
    )
  }
  if (popup === 'help')
    return wrap(
      'Using ShieldSmith',
      <>
        <p>
          Click a symbol to add it, or drag it onto the shield. Select it on the canvas to resize and
          rotate. Use Shift to select several and Alt to bypass snapping or select a group member.
        </p>
        <p>
          Choose Game to see the installed textures without the decorative frame. Select Compare to line
          up a CK3 screenshot. Flat shows artwork outside the shield.
        </p>
        <p>
          Use the palette in the top bar to recolour the whole shield. Open Roll of arms to give your
          house a motto, keep a copy or export a collection.
        </p>
        <p>
          Try a new field under Backgrounds. Open Designs to combine houses or create a cadet branch.
          Right-click library tiles to rename and tag them.
        </p>
        <div className="shortcuts">
          {[
            ['Undo / redo', 'Ctrl Z / Ctrl Y'],
            ['Copy / paste / duplicate', 'Ctrl C / V / D'],
            ['Save as / open', 'Ctrl S / O'],
            ['Group / ungroup', 'Ctrl G'],
            ['Nudge / larger steps', 'Arrows / Shift'],
            ['Pan / zoom', 'Space + drag / wheel'],
            ['Cancel / remove', 'Esc / Delete'],
          ].map(([title, k]) => (
            <div key={k}>
              {title}
              <kbd>{k}</kbd>
            </div>
          ))}
        </div>
        <small>
          ShieldSmith 1.0.0 Preview 6 · Unofficial fan tool. Starter illustrations from WappenWiki and
          Azgaar via Armoria, including CC BY-NC-SA 3.0 art. See the bundled credits for individual
          licences. Frame and lighting are previews only.
        </small>
      </>,
    )
  if (popup === 'export') {
    const { errors, warnings } = validate(root, db.catalog, db.colors, failed, db.local)
    const images = imageLayers(root)
    const disabled = !!errors.length || !ready || a.indexing || (images.size > 0 && !enabled)
    async function copy() {
      try {
        await writeClipboard(serialize(root))
        C(true)
      } catch {
        T(serialize(root))
        E('Select the text and press Ctrl+C to copy it.')
      }
    }
    function fix() {
      let found = false
      function walk(doc, path) {
        const missing = (l) =>
          !l.icon?.png &&
          (!db.catalog.has(keyOf(l)) ||
            failed.has(keyOf(l)) ||
            (l.source && db.catalog.get(keyOf(l))?.source !== l.source))
        for (const l of doc.layers) {
          if (l.sub) {
            walk(l.sub, [...path, l.id])
            if (found) return
          } else if (missing(l)) {
            a.goTo(path, l.id)
            found = true
            return
          }
        }
        if (missing(doc.bg)) {
          a.goTo(path)
          found = true
        }
      }
      walk(root, [])
      if (!found) modal('content')
      else close()
    }
    return wrap(
      'Use in CK3',
      <>
        <div className="exportInfo">
          <Thumb design={root} {...style} />
          <div>
            <b>{root.name}</b>
            <p>
              {images.size
                ? 'Enable the icon mod before you paste this design in CK3.'
                : 'Open your coat of arms editor in CK3 and select Paste from Clipboard.'}
            </p>
          </div>
        </div>
        {images.size > 0 && (
          <IconPack images={images} download={download} enabled={enabled} onConfirm={confirmPack} />
        )}
        {errors.length > 0 && (
          <div className="errors">
            {errors.map((m) => (
              <p key={m}>{m}</p>
            ))}
            <div className="row">
              <button onClick={() => modal('content')}>Game content</button>
              <button onClick={fix}>Find replacements</button>
            </div>
          </div>
        )}
        {warnings.concat(db.messages).map((w) => (
          <small key={w}>{w}</small>
        ))}
        <button className="primary" disabled={disabled} onClick={copy}>
          {copied ? <Check /> : <Clipboard />}
          {copied ? 'Copied to clipboard' : !ready || a.indexing ? 'Checking content…' : 'Copy to CK3'}
        </button>
        {text && <textarea readOnly value={text} onFocus={(e) => e.target.select()} />}
        <div className="row">
          <small>PNG resolution</small>
          <div className="spacer" />
          <Dropdown
            value={resolution}
            label="PNG resolution"
            items={['128', '256', '512', '1024', '2048'].map((n) => ({
              value: n,
              label: n + ' × ' + n,
            }))}
            onChange={setResolution}
          >
            {resolution} × {resolution}
          </Dropdown>
        </div>
        <div className="exportRows">
          <Item
            icon={FileText}
            disabled={disabled}
            onClick={() => download(root.name + '.txt', serialize(root))}
          >
            Save CK3 file
          </Item>
          <Item icon={Save} onClick={() => action('save')}>
            Save editable project
          </Item>
          <Item
            icon={ImageDown}
            disabled={!ready || errors.some((s) => s.startsWith('Missing '))}
            onClick={async () =>
              download(
                root.name + ' transparent.png',
                await png(root, { shape: style.shape, plain: true }, Number(resolution)),
              )
            }
          >
            Transparent PNG
          </Item>
          <Item
            icon={Shield}
            disabled={!ready || errors.some((s) => s.startsWith('Missing '))}
            onClick={async () =>
              download(
                root.name + (style.game ? ' game' : ' shield') + '.png',
                await png(root, { shape: style.shape, game: style.game }, Number(resolution)),
              )
            }
          >
            {style.game ? 'Game preview PNG' : 'Shield preview PNG'}
          </Item>
        </div>
        <details>
          <summary>Applying to an existing campaign</summary>
          <p>
            Load your campaign, open a house, dynasty or title you can customise, and choose the edit
            button beside its arms. Paste, check the result and confirm in CK3. Permissions vary by
            campaign. To use a saved text file, copy its full contents first.
          </p>
        </details>
        <details>
          <summary>Mod definition</summary>
          <div className="row">
            <input placeholder="Title or house key" value={modKey} onChange={(e) => K(e.target.value)} />
            <button
              disabled={disabled || !/^\w[\w.-]*$/.test(modKey)}
              onClick={() => download(modKey + '.txt', '\uFEFF' + serialize(root, modKey))}
            >
              Save
            </button>
          </div>
        </details>
      </>,
      'export',
    )
  }
  if (popup === 'arrange') {
    const next = replaceArrangement(d, focus.id, arrangements[mode], qty, gap)
    return wrap(
      'Arrange & mirror',
      <>
        <div className="bigpreview">
          <Thumb design={next} px={520} />
        </div>
        <Dropdown
          label="Arrangement"
          value={arrangements[mode]}
          onChange={(v) => M(arrangements.indexOf(v))}
          items={arrangements}
          wide
        />
        {mode >= 4 && mode <= 7 && <Range label="Quantity" min={2} max={32} value={qty} onChange={Q} />}
        <Range label="Spacing" min={25} max={135} value={gap} unit="%" onChange={G} />
        <button
          className="primary"
          onClick={() => {
            const added = next.layers.filter((l) => !d.layers.some((old) => old.id === l.id))
            a.update((doc) => (doc.layers = next.layers))
            select(added.map((l) => l.id))
            close()
          }}
        >
          Apply arrangement
        </button>
      </>,
    )
  }
  if (popup === 'cadet') return <Cadet close={close} />
  if (popup === 'combine') {
    const candidates = [...projects.map((x) => x.d), ...presets].filter(
      (s, i, list) =>
        s.id !== root.id &&
        s.name !== root.name &&
        !s.layers.some((l) => l.sub) &&
        list.findIndex((o) => o.name === s.name) === i,
    )
    let next = combine(root, candidates[which], divisions[mode])
    return wrap(
      'Combine houses',
      root.layers.some((l) => l.sub) ? (
        <p>Choose a house without sections first. CK3 supports one level of divided designs.</p>
      ) : (
        <>
          <div className="bigpreview">
            <Thumb design={next} px={520} />
          </div>
          <label>
            Second house
            <Dropdown
              wide
              label="Second house"
              items={candidates.map((s, i) => ({ value: i, label: s.name }))}
              value={which}
              onChange={(v) => W(+v)}
            >
              {candidates[which].name}
            </Dropdown>
          </label>
          <Dropdown
            wide
            label="Division"
            value={divisions[mode]}
            items={divisions}
            onChange={(v) => M(divisions.indexOf(v))}
          />
          <small>Double-click a section to edit it. CK3 may simplify sections when pasted.</small>
          <button className="primary" onClick={() => open(next)}>
            Create combined design
          </button>
        </>
      ),
    )
  }
  return null
}
createRoot(document.getElementById('root')).render(<App />)
