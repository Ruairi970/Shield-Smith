import React, { useState, useMemo } from 'react'
import { RotateCcw, ArrowRight, ArrowLeftRight, Check } from 'lucide-react'
import { Modal, Thumb, useApp, Btn } from './ui.jsx'
import { themes, colourMap, projectInks, recolour } from './colours.mjs'

export function Recolour({ close }) {
  const { root, db, previewMode, commit } = useApp()
  const [keep, setKeep] = useState(false)
  const [active, choose] = useState('Original')
  const [custom, setCustom] = useState({})
  const keys = useMemo(() => projectInks(root, db.colors, keep), [root, db, keep])
  const choices = useMemo(
    () => [
      { name: 'Original', design: root, map: {} },
      ...Object.entries(themes).map(([name, palette]) => {
        const map = colourMap(keys, palette)
        return { name, map, design: recolour(root, map, db.colors, keep) }
      }),
    ],
    [keys, db, root, keep],
  )
  const selected = choices.find((c) => c.name === active)
  const map = selected?.map || custom
  const draft = useMemo(
    () => selected?.design || recolour(root, map, db.colors, keep),
    [root, selected, map, db, keep],
  )
  function change(patch) {
    setCustom({ ...map, ...patch })
    choose('Custom')
  }
  const changed = keys.some((k) => map[k] && map[k] !== k)
  return (
    <Modal title="House colours" className="dyeDialog" onClose={close}>
      <div className="dyePanels">
        <div className="dyePreview">
          <Thumb design={draft} px={680} {...previewMode} />
          <div className="dyeLine">
            <Thumb design={draft} px={36} {...previewMode} />
            <b>{root.name}</b>
          </div>
        </div>
        <section className="dyeEditor">
          <h3>Choose a palette</h3>
          <div className="dyeThemes">
            {choices.map((c) => (
              <button
                key={c.name}
                disabled={!keys.length}
                aria-pressed={active === c.name}
                onClick={() => choose(c.name)}
              >
                <Thumb design={c.design} px={168} {...previewMode} />
                {c.name}
              </button>
            ))}
          </div>
          <div className="row">
            <h3>Adjust inks</h3>
            <div className="spacer" />
            <button
              className="quiet"
              disabled={keys.length < 2}
              onClick={() => {
                const values = keys.map((k) => map[k] || k)
                change(Object.fromEntries(keys.map((k, i) => [k, values[(i + 1) % values.length]])))
              }}
            >
              <ArrowLeftRight />
              {keys.length === 2 ? 'Swap inks' : 'Cycle inks'}
            </button>
            <Btn label="Reset house colours" icon={RotateCcw} onClick={() => choose('Original')} />
          </div>
          <div className="inkList">
            {keys.map((k) => (
              <div className="inkPair" key={k}>
                <i style={{ background: k }} title={k} />
                <ArrowRight />
                <input
                  type="color"
                  title={'Change ' + k}
                  aria-label={'Change ' + k}
                  value={map[k] || k}
                  onChange={(e) => change({ [k]: e.target.value.toUpperCase() })}
                />
                <code>{map[k] || k}</code>
              </div>
            ))}
            {!keys.length && (
              <small>Unlock a coloured layer or include the background to edit its colours.</small>
            )}
          </div>
        </section>
      </div>
      <div className="row dyeActions">
        <label className="check">
          <input
            type="checkbox"
            checked={keep}
            onChange={(e) => {
              setKeep(e.target.checked)
            }}
          />
          Keep backgrounds
        </label>
        <div className="spacer" />
        <button onClick={close}>Cancel</button>
        <button
          className="primary"
          disabled={!changed}
          onClick={() => {
            commit(draft)
            close()
          }}
        >
          <Check />
          Apply colours
        </button>
      </div>
      <small>
        Applies to the whole design. Locked layers keep their inks. Colours linked to the background
        still follow it.
      </small>
    </Modal>
  )
}
