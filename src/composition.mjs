import { countedPlans, fitsIntent, visible } from './intent.mjs'
import { bounds, clamp, clone, keyOf, ref, symbol, uid } from './model.mjs'
import { resolve, serialize, validate } from './script.mjs'
import { contrast, legible, liveries, mix, unique } from './livery.mjs'

function intersect(a, b) {
  const dx = (a.w + b.w) / 2 - Math.abs(a.x - b.x)
  const dy = (a.h + b.h) / 2 - Math.abs(a.y - b.y)
  return Math.max(0, dx) * Math.max(0, dy)
}
function ratio(asset) {
  const [left, top, right, bottom] = asset.bounds || [0, 0, 1, 1]
  return (right - left) / Math.max(0.01, bottom - top)
}
// Centre the visible ink, accounting for off-centre padding, rotation and facing.
export function fit(asset, x, y, span, inks, flip = false, angle = 0) {
  const [left, top, right, bottom] = asset.bounds || [0, 0, 1, 1]
  const size = clamp(span / Math.max(0.18, right - left, bottom - top), 0.055, 1.55)
  const l = symbol({ ...asset, slots: asset.slots ?? 3 }, x, y, size, inks)
  if (flip) l.w = -size
  l.angle = angle
  const rad = (angle * Math.PI) / 180
  const u = ((left + right - 1) * l.w) / 2,
    v = ((top + bottom - 1) * size) / 2
  l.x -= u * Math.cos(rad) - v * Math.sin(rad)
  l.y -= u * Math.sin(rad) + v * Math.cos(rad)
  return l
}
function lockClearance(l, occupied, db) {
  const box = bounds(l, db.catalog)
  const penalty = (b) => occupied.reduce((sum, o) => sum + intersect(b, o), 0)
  if (penalty(box) < 0.001) return
  const sites = [
    [0.5, 0.18],
    [0.215, 0.205],
    [0.785, 0.205],
    [0.5, 0.8],
    [0.21, 0.443],
    [0.79, 0.443],
    [0.5, 0.46],
    [0.335, 0.67],
    [0.665, 0.67],
  ]
  let best = Infinity,
    choice
  for (const [x, y] of sites) {
    const room = y > 0.74 ? 0.142 : y > 0.6 ? 0.172 : x === 0.5 && y > 0.4 ? 0.49 : 0.205
    const scale = Math.min(1, room / Math.max(box.w, box.h))
    const score =
      penalty({ x, y, w: box.w * scale, h: box.h * scale }) * 500 +
      (1 - scale) +
      Math.hypot(x - box.x, y - box.y) * 0.45
    if (score < best) {
      best = score
      choice = { x, y, scale }
    }
  }
  const { x, y, scale } = choice
  l.x = x + (l.x - box.x) * scale
  l.y = y + (l.y - box.y) * scale
  l.w *= scale
  l.h *= scale
}
function plans(ctx, palette, offer) {
  const { request: q, refs, find, solid, locked, db, already } = ctx
  const { field, ink, accent, third, shade, stripe, pool } = palette
  const [main, second, extra] = refs
  const [hero, mark] = q.motifs
  const multi = !!second,
    wide = ratio(main) > 1.28,
    slim = ratio(main) < 0.59
  const few = q.minimal,
    ornate = q.style === 'ornate',
    simple = q.style === 'minimal'
  const single = q.single || simple
  const plain = refs.length === 1 && few
  const block = find('ce_block_02'),
    disk = find('ce_circle_mask'),
    diamond = find('ce_lozenge')
  const vertical = find('pattern_vertical_split_01', 'pattern')
  const horizontal = find('pattern_horizontal_split_01', 'pattern')
  const splitColour = contrast(ink, shade) >= 2.85 ? shade : mix(field, ink, 0.165)
  const space = q.round ? 0.915 : 1
  const tall = wide ? 0.69 : 0.6
  const bands = !!block && !q.lockBackground
  const CAN = !q.lockBackground && !simple && !few
  function plan(key, name, family, reason, weight, build) {
    let bg = q.lockBackground ? clone(q.parent.bg) : { ...ref(solid), colors: [field] }
    let layers = [],
      roles = [],
      occupied = locked.filter((l) => !l.hidden).map((l) => bounds(l, db.catalog))
    let invalid = false
    const group = (...items) => {
      const id = uid()
      for (const item of items) if (item) item.group = id
    }
    function split(pattern, other, first = field) {
      if (!pattern || q.lockBackground) {
        invalid = true
        return
      }
      bg = { ...ref(pattern), colors: [first, other] }
    }
    function shape(asset, x, y, w, h, c, secondInk) {
      if (!asset) {
        invalid = true
        return
      }
      const l = symbol({ ...asset, slots: secondInk ? 2 : 1 }, x, y, w, [c, secondInk])
      l.h = h
      layers.push(l)
      return l
    }
    const bar = (y, h, c) => shape(block, 0.5, y, 1, h, c)
    const disc = (x, y, d, c) => shape(disk, x, y, d, d, c)
    const jewel = (x, y, d, c) => shape(diamond, x, y, d * 1.58, d, c)
    function motif(
      index,
      x,
      y,
      s,
      colour,
      { flip, angle, mask, detail, background = field, anchor = false } = {},
    ) {
      if (already[index]) return
      const a = refs[index]
      const highlight = detail || [accent, ink, ink][index]
      const l = fit(a, x, y, s, [colour, highlight, colour], flip, angle)
      if (mask) l.mask = [mask]
      if (locked.length) lockClearance(l, occupied, db)
      const box = bounds(l, db.catalog)
      occupied.push(box)
      roles.push({
        index,
        box,
        id: l.id,
        background,
        colour,
        flip: !!flip,
        secondHalf: mask === 2,
        outline: anchor && colour === field,
      })
      layers.push(l)
      return l
    }
    const lead = (x, y, s, opts = {}) => motif(0, x, y, s, opts.colour || ink, opts)
    const sub = (x, y, s, opts = {}) => motif(1, x, y, s, opts.colour || accent, opts)
    const flank = (x, y, s, opts = {}) =>
      motif(extra ? 2 : 1, x, y, s, opts.colour || (extra ? third : accent), opts)
    const pair = (y, offset, s, opts = {}) => {
      sub(0.5 - offset, y, s, { flip: true, ...opts })
      flank(0.5 + offset, y, s, opts)
    }
    const row = (y, s, opts = {}) => {
      if (!multi) return
      if (
        extra ||
        ((mark !== 'star' || few) && !q.triple) ||
        (single && q.intents?.[mark]?.count !== 3)
      ) {
        if (extra) pair(y, 0.166, s, opts)
        else sub(0.5, y, s, opts)
      } else {
        sub(0.5, y, s, opts)
        pair(y, 0.24, s * 0.69, opts)
      }
    }
    build({ shape, bar, disc, jewel, group, split, motif, lead, sub, flank, pair, row })
    if (
      invalid ||
      !roles.length ||
      refs.some((_, i) => !already[i] && !roles.some((r) => r.index === i))
    )
      return
    if (layers.some((l) => l.kind === 'colored' && !l.colors.length)) return
    if (!fitsIntent(q, roles, ctx.fixed)) return
    const doc = {
      id: uid(),
      name: q.house ? 'House ' + q.house : main.name + ' · ' + name,
      bg,
      layers: [...layers, ...clone(locked)],
    }
    offer({ doc, key, name, family, reason, weight, roles, palette })
  }

  countedPlans(q, plan, wide, space)
  // A clear uninterrupted silhouette, with a maximum of one supporting motif per side.
  plan(
    'standard',
    multi ? 'High sign' : 'The standard',
    multi && mark === 'star' ? 'sky' : 'hero',
    multi
      ? 'The ' + mark + ' above the ' + hero + ' recalls a guiding sign.'
      : 'A single ' + hero + ' fills the field and stays clear at a distance.',
    multi ? 7 : 10,
    ({ lead, row }) => {
      lead(0.5, multi ? 0.546 : 0.452, (multi ? (wide ? 0.68 : 0.5) : wide ? 0.708 : 0.665) * space)
      if (multi) row(wide ? 0.237 : 0.185, wide ? 0.225 : q.emphasis === mark ? 0.179 : 0.157)
    },
  )
  if (multi && (!single || extra)) {
    plan(
      'wardens',
      'The watch',
      'corners',
      'The flanking figures guard the main charge from either side.',
      7,
      ({ lead, pair }) => {
        pair(0.208, q.round ? 0.218 : 0.268, q.round ? 0.15 : 0.171)
        lead(0.5, wide ? 0.493 : 0.508, (wide ? 0.68 : 0.542) * space)
      },
    )
  }
  plan(
    'root',
    multi ? 'The oath' : 'The banner',
    'base',
    multi
      ? 'The sign at the foot of the shield recalls the house’s founding oath.'
      : 'Two tones give the silhouette a strong central line.',
    multi ? 5 : 3,
    ({ lead, sub, pair, split }) => {
      if (!multi) split(vertical, splitColour)
      lead(0.5, multi ? 0.365 : 0.45, (multi ? (wide ? 0.688 : 0.5) : tall) * space)
      if (extra) pair(0.682, 0.127, 0.158)
      else if (multi) sub(0.5, wide ? 0.736 : 0.737, wide ? 0.212 : 0.184)
    },
  )
  if (!q.lockBackground && horizontal) {
    plan(
      'horizon',
      'At the horizon',
      'land',
      'The lower field gives the ' + hero + ' a place to stand.',
      wide ? 9 : 5,
      ({ split, lead, sub, pair }) => {
        split(horizontal, splitColour)
        lead(0.5, multi ? 0.362 : 0.446, (multi ? (wide ? 0.66 : 0.492) : 0.622) * space)
        if (extra) pair(0.685, 0.127, 0.155, { colour: ink })
        else if (multi)
          sub(0.5, 0.71, 0.208, {
            colour: legible([accent, ink, ...pool], [splitColour]),
            background: splitColour,
          })
      },
    )
  }
  if (!extra && multi && !locked.length) {
    if (mark === 'crown') {
      plan(
        'crowned',
        'The claimant',
        'conjoined',
        'A crown just above the head turns the ' + hero + ' into a royal claimant.',
        12,
        ({ lead, sub }) => {
          const head = wide
            ? 0.296
            : ['lion', 'dragon', 'griffin', 'horse', 'bear'].includes(hero)
              ? 0.414
              : 0.5
          sub(head, wide ? 0.274 : 0.185, wide ? 0.207 : 0.201)
          lead(0.5, wide ? 0.535 : 0.526, (wide ? 0.692 : 0.535) * space)
        },
      )
    }
    if (
      ['sword', 'key', 'axe', 'spear'].includes(mark) ||
      ['sword', 'key', 'axe', 'spear'].includes(hero)
    ) {
      plan(
        'pierced',
        'The oathbound',
        'conjoined',
        'The two charges cross to form a single badge, held together by a narrow outline.',
        12,
        ({ lead, sub }) => {
          const blade = ['sword', 'key', 'axe', 'spear'].includes(mark) ? sub : lead
          const token = blade === sub ? lead : sub
          token(0.5, 0.443, 0.472 * space)
          blade(0.5, 0.427, 0.688 * space, { angle: 39, colour: field, detail: field, anchor: true })
          blade(0.5, 0.427, 0.632 * space, {
            angle: 39,
            colour: blade === sub ? accent : ink,
            detail: blade === sub ? ink : accent,
            anchor: true,
          })
        },
      )
    }
  }
  if (mark === 'crescent' && !extra && !locked.length && ratio(second) > 1.1) {
    plan(
      'cradle',
      'The cradle',
      'conjoined',
      'The horns of the crescent frame the ' + hero + ' as it rises over the moon.',
      13,
      ({ lead, sub }) => {
        sub(0.5, 0.544, 0.635 * space)
        lead(0.5, 0.312, (wide ? 0.417 : 0.321) * space)
      },
    )
  }
  if (plain) return
  if (!multi && !single) {
    plan(
      'three',
      'Three heirs',
      'repeat',
      'Three charges follow the taper of the shield.',
      7,
      ({ lead }) => {
        lead(0.307, 0.302, 0.306 * space, { flip: true })
        lead(0.693, 0.302, 0.306 * space)
        lead(0.5, 0.637, 0.31 * space)
      },
    )
  }
  if (multi) {
    plan(
      'rise',
      'The rising sign',
      'hero',
      'The ' + mark + ' takes the place of honour over the ' + hero + '.',
      q.emphasis === mark ? 10 : 4,
      ({ lead, sub, pair }) => {
        lead(0.5, 0.591, (wide ? 0.634 : 0.4) * space)
        if (extra) pair(0.225, 0.148, 0.23)
        else sub(0.5, 0.224, 0.254)
      },
    )
  }
  if (few || simple) return
  if (
    !locked.length &&
    !extra &&
    !single &&
    !wide &&
    (q.triple ||
      [
        'dragon',
        'fish',
        'dolphin',
        'wolf',
        'eagle',
        'bear',
        'griffin',
        'stag',
        'falcon',
        'axe',
        'sword',
        'horse',
        'lion',
        'swan',
        'key',
      ].includes(hero))
  ) {
    plan(
      'wheel',
      'Threefold oath',
      'wheel',
      'Three turning silhouettes form a single wheel around a shared centre.',
      hero === 'dragon' || q.triple ? 12 : 8,
      ({ lead, sub, jewel }) => {
        const r = slim ? 0.185 : 0.191
        for (const deg of [0, 120, 240]) {
          const a = (deg * Math.PI) / 180
          lead(0.5 + Math.sin(a) * r, 0.452 - Math.cos(a) * r, (slim ? 0.339 : 0.302) * space, {
            angle: deg + (slim ? 90 : 0),
            detail: ink,
          })
        }
        if (multi) sub(0.5, 0.452, 0.096)
        else if (diamond) jewel(0.5, 0.452, 0.091, accent)
      },
    )
  }
  if (bands && find('ce_per_fess_indented') && !locked.length) {
    plan(
      'tide',
      q.lineage === 'tide' ? 'The high tide' : 'The crags',
      'land',
      q.lineage === 'tide'
        ? 'Two jagged lines trace the breaking water below the ' + hero + '.'
        : 'A jagged base recalls a range of peaks beneath the ' + hero + '.',
      q.lineage === 'tide' ? 12 : 6,
      ({ shape, bar, lead, row }) => {
        const edge = find('ce_per_fess_indented')
        const foam = q.lineage === 'tide' && q.reading ? mix(field, '#50C7D0', 0.51) : stripe
        bar(0.865, 0.27, foam)
        shape(edge, 0.5, 0.706, 1, 0.212, field, foam)
        bar(0.918, 0.164, field)
        shape(edge, 0.5, 0.817, 1, 0.192, foam, field)
        if (multi) row(0.173, 0.161)
        lead(0.5, multi ? 0.452 : 0.359, (multi ? (wide ? 0.607 : 0.371) : wide ? 0.69 : 0.505) * space)
      },
    )
  }
  if (!locked.length && !extra && disk && CAN && wide && main.kind === 'colored') {
    plan(
      'moonrise',
      'Moonrise',
      'conjoined',
      'The ' + hero + ' crosses the edge of the rising moon.',
      12,
      ({ disc, lead, sub }) => {
        // Part of the animal extends past the disc. Preserve its coat
        // colour and choose a moon that separates it from the field.
        const tints = [accent, ...pool, ...[0.42, 0.5, 0.58, 0.34, 0.66].map((t) => mix(field, ink, t))]
        const light =
          tints.find((c) => contrast(c, ink) >= 2.9 && contrast(c, field) >= 2) ||
          tints.sort(
            (a, b) =>
              Math.min(contrast(b, ink), contrast(b, field)) -
              Math.min(contrast(a, ink), contrast(a, field)),
          )[0]
        disc(0.5, 0.38, 0.54 * space, light)
        lead(0.5, 0.467, 0.686 * space, { colour: ink, detail: ink, background: light })
        if (multi) sub(0.5, 0.738, 0.165)
      },
    )
  }
  if (multi && !extra && !single && !locked.length && (ratio(second) < 0.59 || mark === 'tree')) {
    plan(
      'keepers',
      'The keepers',
      'repeat',
      'Two guardians face one another across the ' + mark + '.',
      11,
      ({ lead, sub }) => {
        const narrow = ratio(second) < 0.59
        sub(0.5, narrow ? 0.457 : 0.303, (narrow ? 0.595 : 0.355) * space)
        lead(narrow ? 0.257 : 0.26, narrow ? 0.416 : 0.532, (narrow ? 0.271 : 0.265) * space, {
          flip: true,
        })
        lead(narrow ? 0.743 : 0.74, narrow ? 0.416 : 0.532, (narrow ? 0.271 : 0.265) * space)
      },
    )
  }

  if (!single) {
    plan(
      'twins',
      'Sworn kin',
      'repeat',
      'Two figures face inwards, a sign of unity between rival branches.',
      slim ? 9 : 6,
      ({ lead, sub, pair, jewel }) => {
        lead(0.314, 0.396, 0.332 * space, { flip: true })
        lead(0.686, 0.396, 0.332 * space)
        if (extra) pair(0.68, 0.13, 0.164)
        else if (multi) sub(0.5, 0.702, 0.216)
        if (diamond && ornate) jewel(0.5, 0.163, 0.099, stripe)
      },
    )
  }
  if (mark === 'star' && !extra && !single) {
    plan(
      'constellation',
      'The night watch',
      'sky',
      'A trail of stars bends around the ' + hero + ' like a night sky.',
      mark === 'star' ? 11 : 5,
      ({ lead, sub, pair, jewel }) => {
        lead(0.5, 0.522, (wide ? 0.673 : 0.482) * space)
        sub(0.5, 0.18, 0.18)
        pair(0.239, q.round ? 0.213 : 0.246, 0.106)
        if (diamond) {
          jewel(0.355, 0.183, 0.061, accent)
          jewel(0.645, 0.183, 0.061, accent)
          jewel(0.5, 0.818, 0.078, accent)
        }
      },
    )
  }
  if (bands) {
    plan(
      'chief',
      'The high band',
      'band',
      multi
        ? 'A line of contrasting cloth separates the ' + mark + ' from the ' + hero + '.'
        : 'A narrow band of contrasting cloth marks the upper edge of the shield.',
      multi ? 9 : 5,
      ({ bar, lead, row, jewel }) => {
        const wanted = q.accents[mark]
        const belt = wanted ? legible([ink, accent, ...pool], [wanted, field]) : multi ? accent : stripe
        const opposite = legible([wanted, field, ink, ...pool].filter(Boolean), [belt])
        bar(0.152, 0.304, belt)
        bar(0.324, 0.015, belt)
        if (multi) row(0.181, 0.187, { colour: opposite, detail: opposite, background: belt })
        else if (diamond) for (const x of [0.275, 0.5, 0.725]) jewel(x, 0.18, 0.135, field)
        lead(0.5, 0.57, (wide ? 0.647 : 0.445) * space)
      },
    )
    if (multi) {
      plan(
        'harbour',
        'The crossing',
        'land',
        'The ' + hero + ' rises above a band bearing the ' + mark + '.',
        q.lineage === 'tide' ? 11 : 6,
        ({ bar, lead, sub, pair }) => {
          bar(0.81, 0.38, accent)
          bar(0.592, 0.017, accent)
          lead(0.5, 0.333, (wide ? 0.675 : 0.445) * space)
          if (extra) pair(0.704, 0.106, 0.126, { colour: field, detail: field, background: accent })
          else sub(0.5, 0.746, 0.201, { colour: field, detail: field, background: accent })
        },
      )
    }
  }
  if (CAN && vertical && main.kind === 'colored' && !locked.length) {
    plan(
      'counter',
      'Divided loyalty',
      'counter',
      'The ' + hero + ' changes colour across the divide, joining two lines in one silhouette.',
      10,
      ({ split, group, lead, sub, flank }) => {
        split(vertical, ink)
        const y = multi ? 0.507 : 0.45,
          s = (multi ? (wide ? 0.682 : 0.56) : wide ? 0.715 : 0.678) * space
        const a = lead(0.5, y, s, { mask: 1, detail: ink })
        const b = lead(0.5, y, s, { mask: 2, colour: field, detail: field, background: ink })
        group(a, b)
        if (multi) {
          if (single && !extra) sub(0.215, 0.195, 0.148, { colour: ink })
          else {
            sub(q.round ? 0.293 : 0.235, 0.205, 0.157, { colour: ink, detail: ink, flip: true })
            flank(q.round ? 0.707 : 0.765, 0.205, 0.157, {
              colour: field,
              detail: field,
              background: ink,
            })
          }
        }
      },
    )
    if (!single) {
      plan(
        'alliance',
        'The pact',
        'repeat',
        'The two halves trade colours across the seam of the shield.',
        wide ? 5 : 8,
        ({ split, lead, sub, flank }) => {
          split(vertical, ink)
          lead(0.307, 0.418, 0.328 * space, { flip: true, detail: ink })
          lead(0.693, 0.418, 0.328 * space, { colour: field, detail: field, background: ink })
          if (multi) {
            sub(0.326, 0.178, 0.134, { colour: ink, detail: ink })
            flank(0.674, 0.178, 0.134, { colour: field, detail: field, background: ink })
          }
        },
      )
    }
  }

  if (CAN && disk) {
    const sigil = multi
      ? 'The ' + hero + ' is set against a bright disc, with the ' + mark + ' above.'
      : 'A round field turns the ' + hero + ' into a seal for letters and banners.'
    plan('seal', 'Wax and gold', 'round', sigil, 9, ({ disc, lead, row, shape, jewel }) => {
      const y = multi ? 0.532 : 0.453,
        d = (multi ? 0.552 : 0.684) * space
      const cloth = ink
      const figure = legible([field, shade, ...pool], [cloth])
      if (ornate && find('ce_fretty'))
        shape(find('ce_fretty'), 0.5, 0.5, 1, 1, field, mix(field, ink, 0.21))
      disc(0.5, y, d, cloth)
      disc(0.5, y, d - 0.025, field)
      disc(0.5, y, d - 0.052, cloth)
      lead(0.5, y, d * (wide ? 0.72 : 0.645), { colour: figure, detail: figure, background: cloth })
      if (multi) row(0.164, 0.138)
      if (diamond && ornate && !multi) for (const x of [0.19, 0.81]) jewel(x, 0.16, 0.115, stripe)
    })
    if (multi && !extra) {
      plan(
        'eclipse',
        'The eclipse',
        'conjoined',
        'The ' + hero + ' crosses a rising disc. The ' + mark + ' seals its lower edge.',
        ['dusk', 'sand'].includes(q.lineage) ? 10 : 6,
        ({ disc, lead, sub }) => {
          const glow = legible([accent, ink, ...pool], [field])
          disc(0.5, 0.363, 0.504 * space, glow)
          lead(0.5, 0.364, (wide ? 0.437 : 0.398) * space, {
            colour: field,
            detail: field,
            background: glow,
          })
          sub(0.5, 0.744, 0.194)
        },
      )
    }
  }
  if (CAN && find('ce_ordinary_chevron_5') && (multi || !single)) {
    plan(
      'chevron',
      'The mountain pass',
      'chevron',
      'A chevron divides the shield like a mountain ridge.',
      8,
      ({ shape, lead, pair, sub }) => {
        shape(find('ce_ordinary_chevron_5'), 0.5, 0.508, 1, 0.64, stripe)
        if (multi) {
          if (single && !extra) sub(0.5, 0.19, 0.166)
          else pair(0.23, q.round ? 0.204 : 0.245, 0.208 * space)
          lead(0.5, 0.68, (wide ? 0.344 : 0.247) * space)
        } else {
          lead(0.5, 0.19, 0.19)
          lead(0.5, 0.68, (wide ? 0.362 : 0.25) * space)
        }
      },
    )
  }
  if (CAN && find('ce_per_bend') && multi && !extra) {
    plan(
      'bend',
      'Across the ford',
      'diagonal',
      'The diagonal sets two parts of the house’s history on opposite banks.',
      8,
      ({ shape, lead, sub }) => {
        const other = contrast(shade, field) > 1.6 ? shade : accent
        shape(find('ce_per_bend'), 0.5, 0.5, 1, 1, field, other)
        if (find('ce_bendlet') && contrast(other, ink) > 2.5)
          shape(find('ce_bendlet'), 0.5, 0.5, 1, 1, ink)
        lead(0.676, 0.271, 0.323 * space)
        const reverse = legible([accent, field, ink, ...pool], [other])
        sub(0.347, 0.604, 0.234 * space, { colour: reverse, detail: reverse, background: other })
      },
    )
  }
  if (CAN && find('ce_per_saltire')) {
    plan(
      'saltire',
      'Four winds',
      'quartered',
      'Four triangles draw the eye towards the centre of the shield.',
      7,
      ({ shape, lead, row }) => {
        shape(find('ce_per_saltire'), 0.5, 0.5, 1, 1, field, splitColour)
        lead(0.5, multi ? 0.542 : 0.444, (multi ? (wide ? 0.671 : 0.515) : 0.626) * space)
        if (multi) row(0.186, 0.172)
      },
    )
  }
  if (CAN && disk && find('ce_ordinary_saltire_5')) {
    plan(
      'sunburst',
      'The sun wheel',
      'round',
      'A bright saltire behind a dark roundel makes the central figure stand out.',
      7,
      ({ shape, disc, lead, sub, flank }) => {
        shape(find('ce_ordinary_saltire_5'), 0.5, 0.5, 1, 1, stripe)
        disc(0.5, 0.46, 0.61 * space, stripe)
        disc(0.5, 0.46, 0.562 * space, field)
        lead(0.5, 0.46, (wide ? 0.483 : 0.408) * space)
        if (multi) {
          sub(0.5, 0.136, 0.1)
          if (!single || extra) flank(0.5, 0.8, 0.103)
        }
      },
    )
  }
  if (CAN && find('ce_fretty')) {
    plan(
      'brocade',
      'Woven cloth',
      'pattern',
      'A quiet lattice gives the cloth texture behind the ' + hero + '.',
      ornate ? 10 : 5,
      ({ shape, lead, row }) => {
        shape(find('ce_fretty'), 0.5, 0.5, 1, 1, field, mix(field, ink, 0.175))
        if (multi) row(0.186, 0.156)
        lead(0.5, multi ? 0.521 : 0.445, (multi ? (wide ? 0.674 : 0.522) : 0.647) * space)
      },
    )
  }
}

// Select diverse structures before repeating a family or a colour scheme.
// At most one version of a composition participates in any one set of four.
export function selectArms(pool, limit = 4, exclude = []) {
  const selected = [],
    used = new Set(),
    families = new Set(),
    grounds = new Set()
  const stories = new Set()
  const available = pool.filter((item) => !exclude.includes(item.code))
  while (selected.length < limit) {
    let best,
      bestScore = -Infinity
    for (const item of available) {
      if (used.has(item.key)) continue
      const similarity =
        selected.length && item.proof
          ? Math.max(...selected.map((c) => similarityTo(c.proof, item.proof)))
          : 0
      const value =
        item.score -
        (item.reading && stories.has(item.reading.label) ? 12 : 0) -
        (families.has(item.family) ? 5 : 0) -
        (grounds.has(item.focus.field) ? 5.6 : 0) -
        similarity * 5
      if (value > bestScore) {
        best = item
        bestScore = value
      }
    }
    if (!best) break
    if (best.reading) stories.add(best.reading.label)
    used.add(best.key)
    families.add(best.family)
    grounds.add(best.focus.field)
    selected.push(best)
  }
  return selected
}
function similarityTo(a, b) {
  if (!a || !b) return 0
  let common = 0,
    total = 0
  for (let i = 0; i < a.length; i++) {
    common += Math.min(a[i], b[i])
    total += Math.max(a[i], b[i])
  }
  return total ? common / total : 1
}
function scorePlan(plan, ctx, scheme) {
  const { request: q } = ctx
  const { palette, roles, key, family, weight } = plan
  let score = weight - scheme * 0.6
  if (q.story === 'the night sky' || q.lineage === 'dusk') {
    if (contrast(palette.field, '#FFFFFF') > 7) score += 2.65
  }
  const preference = {
    sigil: ['standard', 'eclipse', 'constellation', 'alliance', 'counter', 'wardens', 'harbour'],
    classic: ['bend', 'chevron', 'chief', 'alliance', 'three', 'sunburst', 'counter'],
    ornate: ['sunburst', 'seal', 'brocade', 'constellation', 'chief', 'twins'],
    minimal: ['standard', 'root', 'horizon'],
  }
  if (preference[q.style]?.includes(key)) score += q.style === 'sigil' ? 1.65 : 5
  if (q.focus?.layout === key) score += 5
  if (key === 'standard' && q.style === 'sigil' && !q.triple) score += 1.6
  if (key === 'wheel' && q.lineage === 'winter' && q.motifs[0] === 'dragon') score += 2.25
  if (q.arrangement === key) score += 16
  if (q.triple && ['three', 'wheel'].includes(key)) score += 6
  if (q.emphasis && q.motifs[1] === q.emphasis && key === 'wheel') score -= 3
  if (q.emphasis === q.motifs[1] && q.emphasis && ['rise', 'constellation', 'standard'].includes(key))
    score += 2
  if (q.lineage === 'tide' && ['harbour', 'horizon', 'bend'].includes(key)) score += 2
  if (q.lineage === 'grove' && ['wardens', 'chevron', 'brocade'].includes(key)) score += 2
  if (q.lineage === 'iron' && ['alliance', 'chief', 'twins'].includes(key)) score += 2
  if (q.lineage === 'winter' && ['standard', 'counter', 'alliance'].includes(key)) score += 1.2
  if (q.lineage === 'ember' && ['eclipse', 'seal', 'sunburst'].includes(key)) score += 1.5
  if (q.lineage === 'dusk' && ['constellation', 'eclipse'].includes(key)) score += 1.75
  if (q.lineage === 'sand' && ['eclipse', 'sunburst'].includes(key)) score += 2
  if (family === 'round' && q.round) score += 2
  const desired = q.preferred
  score +=
    unique([palette.field, ...roles.map((r) => r.colour)]).filter((c) => desired.includes(c)).length *
    0.95
  for (let i = 0; i < q.assets.length; i++) {
    const own = roles.filter((r) => r.index === i)
    if (!own.length) continue
    const tone = q.accents[q.motifs[i]]
    if (tone) score += own.some((r) => r.colour === tone) ? 2.25 : -1
    const visibleSpan = Math.max(...own.map((r) => Math.min(r.box.w, r.box.h)))
    if (visibleSpan < 0.092) score -= (0.092 - visibleSpan) * 98
    if (ctx.refs[i].kind === 'colored') {
      const separation = Math.min(...own.map((r) => contrast(r.background, r.colour)))
      score += Math.min(5.5, separation) * 0.21 - Math.max(0, 3 - separation) * 2
    }
  }
  if (ctx.locked.length) {
    for (const role of roles) {
      const area = role.box.w * role.box.h
      for (const box of ctx.lockedBounds)
        score -= Math.min(1, intersect(role.box, box) / Math.max(area, 0.001)) * 4
    }
  }
  return score
}
function generateOne(request, db, { failed = new Set(), limit = 4 } = {}) {
  const { parent, assets, locked: ids } = request
  const locked = parent.layers.filter((l) => ids.includes(l.id)).map((l) => clone(l))
  const refs = assets.map((id) => db.catalog.get(id))
  const result = {
    request,
    candidates: [],
    pool: [],
    warnings: [...request.warning],
    symbolism: request.symbolism,
  }
  if (
    (!assets.length && !request.geometry) ||
    assets.length > 3 ||
    refs.some(
      (a, i) =>
        !a || keyOf(a) !== assets[i] || !['colored', 'textured'].includes(a.kind) || failed.has(a.id),
    )
  ) {
    result.warnings.push(
      'Mention an available symbol, personal library tag or theme such as seafarers or winter.',
    )
    return result
  }
  const find = (name, kind = 'colored') => {
    const a = db.catalog.get(kind + ':' + name)
    if (a && !failed.has(a.id) && a.id === keyOf(a) && (!db.local || !a.sample)) return a
  }
  const solid = [
    'pattern__solid_designer',
    'pattern_solid',
    'pattern_vertical_split_01',
    'pattern_horizontal_split_01',
  ]
    .map((k) => find(k, 'pattern'))
    .find(Boolean)
  if (!request.lockBackground && !solid) {
    result.warnings.push(
      'A plain or split background is missing. Keep the current field or change your playset.',
    )
    return result
  }
  if (!assets.length && request.geometry) {
    const { key, label, ground, ink, partition } = request.geometry
    const field = request.lockBackground ? resolve(parent.bg.colors[0], db.colors) : ground
    const second = ink || legible(['#F0C75E', '#10243F', '#F6E8D6'], [field])
    const pattern = key.endsWith('_split_01')
    const a = pattern ? find('pattern_' + key, 'pattern') : find('ce_' + key)
    if (!a || (partition && request.lockBackground)) {
      result.warnings.push(
        !a
          ? 'This division or band is missing from the active library.'
          : 'Release the background lock to divide the field.',
      )
      return result
    }
    const bg = pattern
      ? { ...ref(a), colors: [field, second] }
      : request.lockBackground
        ? clone(parent.bg)
        : { ...ref(solid), colors: [field] }
    const l = pattern
      ? null
      : symbol({ ...a, slots: partition ? 2 : 1 }, 0.5, 0.5, 1, partition ? [field, second] : [second])
    if (label === 'Pale') l.w = 0.245
    if (label === 'Chief') {
      l.y = 0.148
      l.h = 0.296
    }
    if (label === 'Fess') l.h = 0.26
    const doc = {
      id: uid(),
      name: request.house ? 'House ' + request.house : label,
      bg,
      layers: l ? [l, ...locked] : locked,
    }
    const errors = validate(doc, db.catalog, db.colors, failed, db.local).errors
    if (errors.length) {
      result.warnings.push(...errors)
      return result
    }
    const item = {
      key,
      design: doc,
      title: label,
      details: label,
      score: 10,
      family: 'geometry',
      reason: partition
        ? 'The division alone carries the two house colours.'
        : 'One bold band gives the house a sign that can be read from afar.',
      roles: [],
      code: serialize(doc),
      focus: { layout: key, field, ink: second, accent: second },
    }
    result.pool = [item]
    result.candidates = [item]
    return result
  }
  // Include matching locked figures when checking counts, facing and order.
  // Two grouped masks in the same position represent one counterchanged figure.
  const fixed = refs.map((a) => {
    const positions = new Set()
    const group = []
    for (const l of locked) {
      if (l.hidden || l.icon || keyOf(l) !== a.id) continue
      if (l.group && l.mask?.length) {
        const key = [l.group, l.x, l.y, l.w, l.h, l.angle].join('/')
        if (positions.has(key)) continue
        positions.add(key)
      }
      group.push({ box: bounds(l, db.catalog), flip: l.w < 0 })
    }
    return group
  })
  const already = fixed.map((group) => group.length > 0)
  const lockedBounds = locked.filter((l) => !l.hidden).map((l) => bounds(l, db.catalog))
  const ctx = { request, refs, db, locked, lockedBounds, already, fixed, find, solid }
  const lockedFields = request.lockBackground
    ? parent.bg.colors.map((c) => resolve(c, db.colors)).filter(Boolean)
    : []
  const colours = liveries(request, lockedFields)
  const seen = new Set()
  for (const [i, palette] of colours.entries()) {
    plans(ctx, palette, (plan) => {
      const { doc, key, name, reason, family, roles } = plan
      const { field, ink, accent } = palette
      // Locked layers are identical across every plan, and a locked bitmap
      // may expand to thousands of CK3 instances. Omit it from comparison.
      const code = serialize(
        locked.length ? { ...doc, layers: doc.layers.slice(0, -locked.length) } : doc,
      )
      if (seen.has(code)) return
      seen.add(code)
      const score = scorePlan(plan, ctx, i)
      const adjusted = refs.some((asset, index) => {
        const tone = request.accents[request.motifs[index]]
        const instances = roles.filter((r) => r.index === index)
        return (
          tone &&
          asset.kind === 'colored' &&
          instances.length &&
          instances.some((r) => !r.outline && r.colour !== tone)
        )
      })

      result.pool.push({
        design: doc,
        adjusted,
        title: name,
        details: refs
          .map((a, i) => {
            const n = fixed[i].length || visible(roles, i).length
            return n > 1 ? n + ' × ' + a.name : a.name
          })
          .join(' · '),
        reason,
        score,
        layout: name,
        family,
        key,
        code,
        roles,
        focus: { layout: key, field, ink, accent },
      })
    })
  }
  result.pool = result.pool.filter(
    (c) => !validate(c.design, db.catalog, db.colors, failed, db.local).errors.length,
  )
  // A contrast repair is useful only if the requested ink cannot be read.
  const exact = result.pool.filter((c) => !c.adjusted)
  if (
    request.exactColours ||
    (exact.length && Object.values(request.intents || {}).some((m) => m.count))
  )
    result.pool = exact
  result.candidates = selectArms(result.pool, limit)
  if (!result.candidates.length)
    result.warnings.push(
      'No arrangement fits all these details. Check locked layers, numbers or placement.',
    )
  return result
}

export function generate(request, db, opts = {}) {
  const result = generateOne(request, db, opts)
  if (!request.reading) return result
  const combined = [],
    seen = new Set()
  const readings = [request.reading, ...request.alternatives]
  for (const reading of readings) {
    const req =
      reading === request.reading
        ? request
        : {
            ...request,
            motifs: reading.motifs,
            assets: reading.assets,
            lineage: reading.region || request.lineage,
            arrangement: reading.arrangement,
            reading,
            alternatives: [],
          }
    const { pool } = req === request ? result : generateOne(req, db, opts)
    // Only proof the best few colourways for each interpretation.
    const short = selectArms(pool, readings.length > 1 ? 5 : 14)
    const keys = new Set(short.map((c) => c.key))
    for (const item of pool.filter((c) => keys.has(c.key))) {
      if (seen.has(item.code)) continue
      seen.add(item.code)
      const literal = item.key === reading.arrangement
      const special = literal && reading.label !== 'House name' && reading.label !== 'Ancestral seat'
      const preferred =
        literal || (!pool.some((c) => c.key === reading.arrangement) && item.key === short[0]?.key)
      combined.push({
        ...item,
        reading,
        brief: req,
        key: reading.label + '/' + item.key,
        score: item.score + (preferred ? reading.priority : 0),
        title: preferred ? reading.label : item.title,
        reason:
          special || (preferred && ['House name', 'Ancestral seat'].includes(reading.label))
            ? reading.reason
            : item.reason,
      })
    }
  }
  result.pool = combined
  result.candidates = selectArms(combined, opts.limit ?? 4)
  return result
}
