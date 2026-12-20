import React, { useEffect, useState } from 'react'
import { Dropdown, Modal, Thumb, useApp } from './ui.jsx'
import { branchMarks, deterministic } from './cadency.mjs'
import { brief } from './create.mjs'
import { checkBranches } from './proofs.mjs'
import { failed } from './render.mjs'

export function Cadet({ close }) {
  const { root, db, previewMode, open } = useApp()
  const [mark, setMark] = useState('')
  const [result, setResult] = useState(null)
  const options = branchMarks(db, failed)
  const picked = options.find((a) => a.id === mark) || options[0]
  const key = picked?.id
  useEffect(() => {
    let current = true
    const request = brief(root, { mark: key })
    const items = deterministic.generate(request, db, { failed })
    checkBranches(root, items, db, previewMode.shape)
      .then((data) => {
        if (current) setResult({ key, data })
      })
      .catch(() => {
        if (current) setResult({ key, data: [] })
      })
    return () => {
      current = false
    }
  }, [db, key, root, previewMode.shape])
  const items = result?.key === key ? result?.data : null
  return (
    <Modal title="Create a cadet branch" onClose={close} className="branchesDialog">
      <div className="branchBody">
        <div className="ancestor">
          <h3>Parent house</h3>
          <Thumb design={root} px={360} {...previewMode} />
          <b>{root.name}</b>
          <small>
            Choose a new palette or add a mark of descent. Your original stays in recent projects.
          </small>
          {picked && (
            <>
              <h3>Branch mark</h3>
              <Dropdown
                wide
                label="Branch mark"
                value={key}
                items={options.map((a) => ({ value: a.id, label: a.name }))}
                onChange={setMark}
              >
                {picked.name}
              </Dropdown>
            </>
          )}
        </div>
        {!items ? (
          <p role="status">Checking the family symbols at map size…</p>
        ) : !items.length ? (
          <p role="alert">Open a single house with all of its symbols available to create variations.</p>
        ) : (
          <div className="branches">
            {items.map((c) => (
              <button key={c.title} aria-label={c.title} onClick={() => open(c.design)}>
                <div className="choiceArt">
                  <Thumb design={c.design} {...previewMode} px={300} />
                  <span>
                    <Thumb design={c.design} {...previewMode} px={36} />
                  </span>
                </div>
                <b>{c.title}</b>
                <small className={c.caution ? 'caution' : ''}>{c.caution || c.reason}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
