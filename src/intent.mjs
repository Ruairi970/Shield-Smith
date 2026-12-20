// A group belongs to a figure, not a texture layer. An outline or two masked
// halves of a counterchanged animal still stand for a single visible figure.
const digits = {
  one: 1,
  single: 1,
  two: 2,
  twin: 2,
  pair: 2,
  three: 3,
  trio: 3,
  four: 4,
  five: 5,
  six: 6,
}
const poses =
  /\b(passant(?: guardant)?|rampant(?: guardant)?|statant|displayed|guardant|walking|rearing|standing|wings outstretched)\b/
export function recordIntent(intents, key, before, after) {
  const near = before
    .split(/[.,;!?]|\b(?:and|with|above|below|under|over|beneath|on|beside|between)\b/)
    .at(-1)
  const n = near.match(
    /\b(one|single|two|twin|pair|three|trio|four|five|six|[1-6])(?:\s+of)?(?:\s+[\w-]+){0,3}\s+$/,
  )?.[1]
  const pose =
    after.trim().match(poses)?.index === 0 ? after.trim().match(poses)[1] : near.match(poses)?.[1]
  const intent = intents[key] || {}
  if (n) intent.count = digits[n] || Number(n)
  if (pose)
    intent.pose =
      { walking: 'passant', rearing: 'rampant', standing: 'statant', 'wings outstretched': 'displayed' }[
        pose
      ] || pose
  intents[key] = intent
}
export function choosePose(key, list, pose, warning) {
  if (!pose) return
  const options = list.map((a) => ({
    a,
    pose: (a.file + ' ' + a.name).replaceAll('_', ' ').toLowerCase().match(poses)?.[1],
  }))
  const exact = options.find((o) => o.pose === pose)
  if (exact) return exact.a
  const near = options.find((o) => o.pose?.split(' ')[0] === pose.split(' ')[0]) || options[0]
  warning.push('No exact ' + key + ' ' + pose + ' in this library. Using ' + near.a.name + ' instead.')
  return near.a
}
export function relation(text, mentions, previous) {
  const result = { ...previous }
  for (let i = 1; i < mentions.length; i++) {
    const [a, from] = mentions[i - 1],
      [b, to] = mentions[i]
    if (a === b) continue
    const link = text.slice(from, to)
    if (/[.!?;]|\b(?:and|with|waves?|surf|water|sea|sky|field)\b/.test(link)) continue
    if (/\b(above|over|atop)\b/.test(link)) result.vertical = [a, b]
    if (/\b(under|beneath|below|underneath)\b/.test(link)) result.vertical = [b, a]
  }
  if (/\b(in a row|in fess|side by side|horizontal row|in a line)\b/.test(text)) result.direction = 'row'
  if (/\b(column|in pale|vertical row|one above the other|stacked)\b/.test(text))
    result.direction = 'column'
  if (
    /\b(facing each other|face to face|facing inward\w*|mirrored|back to back|facing outward\w*)\b/.test(
      text,
    )
  )
    result.facing = /back to back|outward/.test(text) ? 'out' : 'in'
  return result
}

export function visible(roles, index) {
  const all = roles.filter((r) => r.index === index)
  return all.filter((r) => !r.outline && !r.secondHalf)
}
export function fitsIntent(q, roles, fixed) {
  const { vertical, direction, facing } = q.relation || {}
  const groups = q.motifs.map((m, i) => (fixed[i].length ? fixed[i] : visible(roles, i)))
  for (const [i, m] of q.motifs.entries()) {
    const g = groups[i]
    const n = q.intents?.[m]?.count
    if (n && g.length !== n) return false
    if (direction && g.length > 1) {
      const axis = direction === 'row' ? 'y' : 'x'
      if (g.some((r) => Math.abs(r.box[axis] - g[0].box[axis]) > 0.025)) return false
    }
  }
  if (facing) {
    const [left, right] = groups[0].slice().sort((a, b) => a.box.x - b.box.x)
    if (
      groups[0].length !== 2 ||
      left.flip !== (facing === 'in') ||
      right.flip === left.flip ||
      right.box.x - left.box.x < 0.1
    )
      return false
  }
  if (vertical) {
    const [upper, lower] = vertical.map((k) => groups[q.motifs.indexOf(k)])
    if (
      upper?.length &&
      lower?.length &&
      Math.max(...upper.map((r) => r.box.y)) + 0.08 >= Math.min(...lower.map((r) => r.box.y))
    )
      return false
  }
  return true
}

export function readGeometry(text, colors, field, negative, previous) {
  const divide = [
    [/\b(per bend|diagonally|diagonal division)\b/, 'per_bend', 'Diagonal division'],
    [/\bper saltire\b/, 'per_saltire', 'Four wedges'],
    [/\b(per pale|vertically|vertical split)\b/, 'vertical_split_01', 'Vertical split'],
    [/\b(per fess|horizontally|horizontal split)\b/, 'horizontal_split_01', 'Horizontal split'],
  ]
  const ordinary = [
    [/\bchevron\b/, 'ordinary_chevron_5', 'Chevron'],
    [/\b(bend|diagonal stripe)\b/, 'ordinary_bend_dexter_5', 'Bend'],
    [/\bsaltire\b/, 'ordinary_saltire_5', 'Saltire'],
    [/\bpall\b/, 'ordinary_pall_5', 'Pall'],
    [/\bpile\b/, 'ordinary_pile', 'Pile'],
    [/\b(fess|horizontal band)\b/, 'block_02', 'Fess'],
    [/\b(pale(?! gold)|vertical band)\b/, 'block_02', 'Pale'],
    [/\b(chief|upper band)\b/, 'block_02', 'Chief'],
  ]
  const applies = ([p]) => {
    const m = text.match(p)
    return m && !negative(text, m.index)
  }
  const partition = divide.find(applies)
  const match = partition || ordinary.find(applies)
  if (!match) return
  const [, key, label] = match
  const ground =
    (partition ? colors[0] : field || (colors.length > 1 ? colors.at(-1) : null)) ||
    previous?.ground ||
    '#18253A'
  return {
    key,
    label,
    ground,
    ink: colors.find((c) => c !== ground) || previous?.ink,
    partition: !!partition,
  }
}

// Place a counted group as a unit, with enough space for the lower taper.
export function countedPlans(q, plan, wide, space) {
  const [primary, secondary, extra] = q.motifs
  const { direction, facing, vertical } = q.relation || {}
  const first = q.intents?.[primary]?.count || 1
  const second = q.intents?.[secondary]?.count || 1
  if (extra || (first === 1 && second === 1)) return
  const mirror = (i, n) => n === 2 && (facing === 'out' ? i === 1 : i === 0)
  function line(draw, n, y, width, cap, arc = 0) {
    const cell = width / n
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2
      draw(0.5 + k * cell * space, y + arc * Math.abs(k), Math.min(cap, cell * 0.86) * space, {
        flip: mirror(i, n),
      })
    }
  }
  if (secondary) {
    const top = vertical ? vertical[0] === secondary : true
    function bands({ lead, sub }, arc) {
      const a = top ? second : first,
        b = top ? first : second
      line(top ? sub : lead, a, b > 1 ? 0.269 : 0.221, 0.766, a === 1 ? (top ? 0.25 : 0.357) : 0.25, arc)
      line(
        top ? lead : sub,
        b,
        a > 1 ? 0.542 : 0.557,
        0.655,
        b === 1 ? (!top ? 0.376 : wide ? 0.673 : 0.448) : 0.306,
        -arc,
      )
    }
    plan(
      'ranks',
      'The sworn company',
      'ranks',
      'Each rank keeps its own number and place on the shield.',
      12,
      (h) => bands(h, 0),
    )
    if (!direction && Math.max(first, second) > 2)
      plan('arc', 'The arch', 'sky', 'The outer figures curve along the edge of the shield.', 10, (h) =>
        bands(h, 0.056),
      )
    return
  }
  if (first <= 3 || direction) {
    if (direction !== 'column')
      plan(
        'row',
        'Standing guard',
        'line',
        'A single line of figures stands watch across the field.',
        direction ? 18 : 7,
        ({ lead }) => line(lead, first, 0.419, 0.792, 0.355),
      )
    if (!facing && direction !== 'row')
      plan(
        'column',
        'The long road',
        'column',
        'A procession follows the shield from top to point.',
        direction || wide ? 16 : 6,
        ({ lead }) => {
          const step = 0.67 / first
          for (let i = 0; i < first; i++)
            lead(
              0.5,
              0.45 + step * (i - (first - 1) / 2),
              Math.min(0.607, step * (wide ? 1.54 : 0.89)) * space,
            )
        },
      )
  } else {
    const rows = { 4: [2, 2], 5: [2, 1, 2], 6: [3, 2, 1] }[first]
    if (rows)
      plan(
        'company',
        'The retinue',
        'repeat',
        'The figures gather in close ranks within the shield.',
        14,
        ({ lead }) => {
          rows.forEach((n, i) => {
            const bottom = i === rows.length - 1
            const y = rows.length === 2 ? 0.302 + 0.305 * i : 0.212 + 0.231 * i
            line(lead, n, y, bottom ? 0.51 : 0.72, rows.length === 2 ? 0.285 : 0.202)
          })
        },
      )
  }
}
