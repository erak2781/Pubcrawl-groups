// ============================================================================
// 16:9 Single-Screen PNG Exporter (HIG × Japandi × Biomorphic)
// Renders Overview (Groups + Routes), Groups-only, or Routes-only onto a
// crisp 1920×1080 (2× DPR = 3840×2160) widescreen slide fitted to one screen.
// ============================================================================

import { TRANSLATIONS } from './i18n'

const PINT_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><defs><linearGradient id="pintBg" x1="8" y1="6" x2="56" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#587D62"/><stop offset="100%" stop-color="#3C5944"/></linearGradient><linearGradient id="pintBeer" x1="18" y1="24" x2="40" y2="54" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#F2B949"/><stop offset="100%" stop-color="#C97C24"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="18" fill="url(#pintBg)"/><path d="M42 29.5H47.5C50.5 29.5 52.5 31.8 52.5 35V41C52.5 44.2 50.5 46.5 47.5 46.5H42" stroke="#24201C" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 29.5H47.5C50.5 29.5 52.5 31.8 52.5 35V41C52.5 44.2 50.5 46.5 47.5 46.5H42" stroke="#F8F2E6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.5 24.5H42.5L40.5 50.2C40.3 52.6 38.3 54.5 35.8 54.5H23.2C20.7 54.5 18.7 52.6 18.5 50.2L16.5 24.5Z" fill="url(#pintBeer)" stroke="#24201C" stroke-width="3" stroke-linejoin="round"/><path d="M22.5 31L23.5 48.5" stroke="#FFF4D6" stroke-width="2.8" stroke-linecap="round" opacity="0.72"/><circle cx="33.5" cy="45.5" r="2.1" fill="#FFF3D1" opacity="0.85"/><circle cx="30" cy="38.5" r="1.5" fill="#FFF3D1" opacity="0.8"/><circle cx="35.5" cy="35" r="1.2" fill="#FFF3D1" opacity="0.75"/><path d="M15.5 25.5C13 25 12 22.4 13.5 20.2C14.7 18.4 17 17.8 18.8 18.4C19.6 14.5 23.2 12 27.2 12.6C29.4 11.2 32.8 11.4 34.8 13.4C37.8 12.6 41 14.5 41.8 17.6C44.5 17.8 46.5 20.2 46 22.8C45.6 25 43.8 26.2 41.6 26.2H39.2V31C39.2 32.4 38.1 33.5 36.7 33.5C35.3 33.5 34.2 32.4 34.2 31V26.2H18.5C17.2 26.2 16.3 25.9 15.5 25.5Z" fill="#FCF8EF" stroke="#24201C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function loadPintLogoImage() {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PINT_LOGO_SVG)
  })
}

const WIDTH = 1920
const HEIGHT = 1080
const DPR = 2

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", system-ui, sans-serif'
const FONT_SERIF = '"New York", "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif'

const THEMES = {
  light: {
    canvas: '#F3EFE7',
    surface: '#FCF9F4',
    surfaceInset: '#EFEAE0',
    ink: '#22201C',
    inkSoft: '#5E584F',
    inkMuted: '#827A6F',
    hairline: 'rgba(94, 83, 68, 0.16)',
    hairlineStrong: 'rgba(94, 83, 68, 0.26)',
    moss: '#4B6B54',
    mossSoft: 'rgba(75, 107, 84, 0.14)',
    clay: '#C06A47',
    claySoft: 'rgba(192, 106, 71, 0.16)',
    indigo: '#3F5C76',
    indigoSoft: 'rgba(63, 92, 118, 0.15)',
    blob1: 'rgba(122, 152, 126, 0.18)',
    blob2: 'rgba(206, 154, 114, 0.16)',
    blob3: 'rgba(132, 154, 174, 0.13)',
    shadow: 'rgba(48, 40, 28, 0.10)',
    pigments: ['#4B6B54', '#C06A47', '#3F5C76', '#AE823E', '#875462', '#487572', '#5B6472', '#B8553E'],
  },
  dark: {
    canvas: '#171614',
    surface: '#211F1B',
    surfaceInset: '#191815',
    ink: '#EFEAE0',
    inkSoft: '#B5ACA0',
    inkMuted: '#8E8579',
    hairline: 'rgba(235, 224, 206, 0.11)',
    hairlineStrong: 'rgba(235, 224, 206, 0.22)',
    moss: '#799F83',
    mossSoft: 'rgba(121, 159, 131, 0.18)',
    clay: '#DA8968',
    claySoft: 'rgba(218, 137, 104, 0.18)',
    indigo: '#78A0C4',
    indigoSoft: 'rgba(120, 160, 196, 0.18)',
    blob1: 'rgba(112, 152, 122, 0.14)',
    blob2: 'rgba(196, 128, 92, 0.13)',
    blob3: 'rgba(102, 134, 162, 0.12)',
    shadow: 'rgba(0, 0, 0, 0.45)',
    pigments: ['#799F83', '#DA8968', '#78A0C4', '#D2A965', '#C08898', '#77AAA6', '#98A3B3', '#D97B66'],
  },
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function titleCase(str) {
  return String(str || '').replace(/\b\p{L}/gu, ch => ch.toUpperCase())
}

function initialsFor(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || '')
  if (maxWidth <= 12) return ''
  if (ctx.measureText(str).width <= maxWidth) return str
  const ell = '…'
  const ellW = ctx.measureText(ell).width
  let lo = 0
  let hi = str.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (ctx.measureText(str.slice(0, mid)).width + ellW <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return str.slice(0, lo).trimEnd() + ell
}

function drawPill(ctx, text, x, y, h, bg, fg, border, font) {
  ctx.save()
  ctx.font = font
  const padX = Math.max(9, Math.round(h * 0.42))
  const textW = ctx.measureText(text).width
  const w = textW + padX * 2
  roundRectPath(ctx, x, y, w, h, h / 2)
  ctx.fillStyle = bg
  ctx.fill()
  if (border) {
    ctx.strokeStyle = border
    ctx.lineWidth = 1
    ctx.stroke()
  }
  ctx.fillStyle = fg
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5)
  ctx.restore()
  return w
}

// Computes the best grid (cols × rows) and per-card layout so every card fits cleanly on 1920×1080.
export function computeSlideLayout({ count, areaW, areaH, mode, maxMembers, maxStops }) {
  const safeCount = Math.max(1, count)
  const maxCols = Math.min(safeCount, safeCount <= 5 ? safeCount : 6)

  let best = null

  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(safeCount / cols)
    const gap = cols >= 5 || rows >= 3 ? 16 : 22
    const cardW = (areaW - gap * (cols - 1)) / cols
    const cardH = (areaH - gap * (rows - 1)) / rows
    if (cardW < 220 || cardH < 170) continue

    const pad = Math.max(14, Math.min(24, Math.round(Math.min(cardW, cardH) * 0.055)))
    const headH = Math.max(36, Math.min(50, Math.round(cardH * 0.14)))
    const bodyW = cardW - pad * 2
    const bodyH = cardH - pad * 2 - headH - 12
    if (bodyH <= 40) continue

    // Decide whether Overview cards split horizontally (members left | route right) or stack vertically
    const splitHorizontal = mode === 'overview' && cardW >= 470 && cardW / cardH >= 1.05

    // Estimate readable row height for the candidate configuration
    let memberCols = 1
    let rowScore = 0

    if (mode === 'groups') {
      const m1 = bodyH / Math.max(1, maxMembers)
      const m2 = bodyW >= 340 ? bodyH / Math.max(1, Math.ceil(maxMembers / 2)) : 0
      if (m2 > m1 && m1 < 30 && bodyW >= 340) {
        memberCols = 2
        rowScore = Math.min(m2, 42)
      } else {
        rowScore = Math.min(m1, 44)
      }
    } else if (mode === 'routes') {
      rowScore = Math.min(bodyH / Math.max(1, maxStops), 62)
    } else if (splitHorizontal) {
      const leftW = bodyW * 0.44
      const rightW = bodyW * 0.52
      if (leftW < 155 || rightW < 210) continue
      const m1 = bodyH / Math.max(1, maxMembers)
      const m2 = leftW >= 250 ? bodyH / Math.max(1, Math.ceil(maxMembers / 2)) : 0
      if (m2 > m1 && m1 < 24 && leftW >= 250) memberCols = 2
      const memRowH = bodyH / Math.max(1, Math.ceil(maxMembers / memberCols))
      const stopRowH = bodyH / Math.max(1, maxStops)
      rowScore = Math.min(Math.min(memRowH, 34), Math.min(stopRowH, 46))
    } else {
      // Stacked Overview: allocate height proportionally between members & route
      if (bodyW >= 330 && maxMembers >= 6) memberCols = 2
      const memRows = Math.ceil(maxMembers / memberCols)
      const dividerH = 26
      const avail = Math.max(40, bodyH - dividerH)
      const weightedUnits = memRows * 0.85 + Math.max(1, maxStops) * 1.15
      const unitH = avail / Math.max(1, weightedUnits)
      rowScore = Math.min(unitH, 38)
    }

    // Slight bonus for visually balanced grids & comfortably wide cards for nation names + times
    const emptySlots = cols * rows - safeCount
    const balancePenalty = emptySlots * 3.5
    const minIdealW = mode === 'groups' ? 300 : 380
    const skinnyPenalty = cardW < minIdealW ? (minIdealW - cardW) * 0.14 : 0
    const widthBonus = Math.min(cardW, 560) * 0.018
    const score = rowScore + widthBonus - balancePenalty - skinnyPenalty

    if (!best || score > best.score) {
      best = {
        cols,
        rows,
        gap,
        cardW,
        cardH,
        pad,
        headH,
        splitHorizontal,
        memberCols,
        score,
      }
    }
  }

  return best || {
    cols: Math.min(safeCount, 4),
    rows: Math.ceil(safeCount / Math.min(safeCount, 4)),
    gap: 16,
    cardW: (areaW - 16 * (Math.min(safeCount, 4) - 1)) / Math.min(safeCount, 4),
    cardH: (areaH - 16 * (Math.ceil(safeCount / Math.min(safeCount, 4)) - 1)) / Math.ceil(safeCount / Math.min(safeCount, 4)),
    pad: 16,
    headH: 40,
    splitHorizontal: false,
    memberCols: 1,
    score: 0,
  }
}

function drawAmbientBackground(ctx, palette) {
  ctx.fillStyle = palette.canvas
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const blobs = [
    { x: 260, y: 120, rx: 460, ry: 340, color: palette.blob1 },
    { x: WIDTH - 200, y: 310, rx: 480, ry: 370, color: palette.blob2 },
    { x: WIDTH * 0.45, y: HEIGHT - 80, rx: 430, ry: 300, color: palette.blob3 },
  ]

  for (const b of blobs) {
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.scale(1, b.ry / b.rx)
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, b.rx)
    grad.addColorStop(0, b.color)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, b.rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawSlideHeader(ctx, palette, t, logoImg, { mode, groups, totalPeople, schedule }) {
  const padX = 56
  const topY = 44

  // Cartoonish Pint Logo Emblem
  if (logoImg) {
    ctx.save()
    ctx.drawImage(logoImg, padX, topY + 4, 54, 54)
    ctx.restore()
  } else {
    ctx.save()
    roundRectPath(ctx, padX, topY + 6, 48, 48, 16)
    ctx.fillStyle = palette.moss
    ctx.fill()
    ctx.restore()
  }

  const title =
    mode === 'groups' ? t.slideGroupsTitle :
    mode === 'routes' ? t.slideRoutesTitle :
    t.slideOverviewTitle

  const groupWord = t.groupWord(groups.length)
  const peopleWord = t.personWord(totalPeople)
  const subtitle =
    mode === 'groups'
      ? `${groups.length} ${groupWord} · ${totalPeople} ${peopleWord} · ${t.brandBadge}`
      : `${groups.length} ${groupWord} · ${totalPeople} ${peopleWord} · ${schedule.startName} → ${schedule.numStops} ${t.stopLower(schedule.numStops)} → ${schedule.endName}`

  const textX = padX + 64
  ctx.fillStyle = palette.ink
  ctx.font = `600 32px ${FONT_SERIF}`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillText(title, textX, topY + 2)

  ctx.fillStyle = palette.inkSoft
  ctx.font = `500 16px ${FONT_SANS}`
  ctx.fillText(truncateText(ctx, subtitle, 1140), textX, topY + 41)

  // Right-side schedule pill
  const pillText = t.slidePill(schedule.meetTime, schedule.startTime, schedule.endTime, schedule.intervalTime)
  ctx.font = `600 15px ${FONT_SANS}`
  const pillW = ctx.measureText(pillText).width + 36
  drawPill(
    ctx,
    pillText,
    WIDTH - padX - pillW,
    topY + 14,
    36,
    palette.surface,
    palette.inkSoft,
    palette.hairlineStrong,
    `600 15px ${FONT_SANS}`
  )

  // Subtle hairline below header
  ctx.strokeStyle = palette.hairline
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(padX, topY + 76)
  ctx.lineTo(WIDTH - padX, topY + 76)
  ctx.stroke()

  return topY + 76
}

function drawMemberList(ctx, palette, pigment, members, x, y, w, h, memberCols) {
  if (!members.length) return
  const colGap = 14
  const colW = (w - colGap * (memberCols - 1)) / memberCols
  const rowsPerCol = Math.ceil(members.length / memberCols)
  const rawRowH = h / Math.max(1, rowsPerCol)
  const rowH = Math.max(16, Math.min(38, rawRowH))
  const fontSize = Math.max(11.5, Math.min(17.5, rowH * 0.56))
  const avatarSize = Math.max(16, Math.min(25, rowH * 0.72))

  ctx.save()
  ctx.font = `500 ${fontSize}px ${FONT_SANS}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'

  members.forEach((rawName, idx) => {
    const col = memberCols === 1 ? 0 : Math.floor(idx / rowsPerCol)
    const row = memberCols === 1 ? idx : idx % rowsPerCol
    const rx = x + col * (colW + colGap)
    const ry = y + row * rowH
    const cy = ry + rowH / 2

    // Subtle divider between stacked rows
    if (row > 0) {
      ctx.strokeStyle = palette.hairline
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(rx, ry)
      ctx.lineTo(rx + colW, ry)
      ctx.stroke()
    }

    // Soft organic initial avatar
    roundRectPath(ctx, rx, cy - avatarSize / 2, avatarSize, avatarSize, avatarSize * 0.42)
    ctx.fillStyle = hexToRgba(pigment, 0.15)
    ctx.fill()

    ctx.fillStyle = pigment
    ctx.font = `600 ${Math.max(9.5, Math.round(avatarSize * 0.46))}px ${FONT_SANS}`
    ctx.textAlign = 'center'
    ctx.fillText(initialsFor(rawName), rx + avatarSize / 2, cy + 0.5)

    // Capitalized name (no pair badges!)
    ctx.fillStyle = palette.ink
    ctx.font = `500 ${fontSize}px ${FONT_SANS}`
    ctx.textAlign = 'left'
    const nameX = rx + avatarSize + 9
    const label = truncateText(ctx, titleCase(rawName), colW - avatarSize - 10)
    ctx.fillText(label, nameX, cy + 0.5)
  })
  ctx.restore()
}

function drawRouteTimeline(ctx, palette, pigment, t, stops, x, y, w, h, showHeading) {
  let curY = y
  let availH = h

  if (showHeading) {
    const middleCount = Array.isArray(stops) ? stops.filter(s => s.role === 'stop').length : 0
    ctx.save()
    ctx.font = `600 11.5px ${FONT_SANS}`
    ctx.fillStyle = palette.inkMuted
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText(t.walkingRouteHeading.toUpperCase(), x, curY)
    if (middleCount > 0) {
      ctx.textAlign = 'right'
      ctx.fillText(`${middleCount} ${t.stopLower(middleCount)}`, x + w, curY)
    }
    ctx.restore()
    curY += 20
    availH -= 20
  }

  if (!Array.isArray(stops) || stops.length === 0) {
    ctx.save()
    ctx.font = `500 13px ${FONT_SANS}`
    ctx.fillStyle = palette.inkMuted
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillText(t.slideNoRoute, x, curY)
    ctx.restore()
    return
  }

  const rowH = Math.max(22, Math.min(58, availH / stops.length))
  const nodeSize = Math.max(18, Math.min(26, rowH * 0.66))
  const fontSize = Math.max(11.5, Math.min(16.5, rowH * 0.42))
  const timeFontSize = Math.max(10.5, Math.min(13.5, rowH * 0.34))
  const pillH = Math.max(19, Math.min(26, rowH * 0.58))
  const showRoleSub = rowH >= 38

  // Draw vertical spine segments first so nodes sit cleanly on top
  const spineX = x + nodeSize / 2
  for (let i = 0; i < stops.length - 1; i++) {
    const y1 = curY + i * rowH + rowH / 2 + nodeSize / 2
    const y2 = curY + (i + 1) * rowH + rowH / 2 - nodeSize / 2
    if (y2 <= y1) continue
    const grad = ctx.createLinearGradient(0, y1, 0, y2)
    const c1 = stops[i].role === 'start' ? palette.clay : hexToRgba(pigment, 0.65)
    const c2 = stops[i + 1].role === 'end' ? palette.indigo : palette.hairlineStrong
    grad.addColorStop(0, c1)
    grad.addColorStop(1, c2)
    ctx.strokeStyle = grad
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(spineX, y1)
    ctx.lineTo(spineX, y2)
    ctx.stroke()
  }

  stops.forEach((entry, idx) => {
    const isStart = entry.role === 'start'
    const isEnd = entry.role === 'end'
    const cy = curY + idx * rowH + rowH / 2

    // Node badge
    ctx.save()
    if (isStart || isEnd) {
      const haloColor = isStart ? palette.claySoft : palette.indigoSoft
      roundRectPath(ctx, x - 2.5, cy - nodeSize / 2 - 2.5, nodeSize + 5, nodeSize + 5, (nodeSize + 5) * 0.45)
      ctx.fillStyle = haloColor
      ctx.fill()
    }

    roundRectPath(ctx, x, cy - nodeSize / 2, nodeSize, nodeSize, nodeSize * 0.44)
    if (isStart) {
      ctx.fillStyle = palette.clay
      ctx.fill()
      ctx.fillStyle = '#FCF9F4'
      ctx.beginPath()
      ctx.arc(spineX, cy, Math.max(3, nodeSize * 0.19), 0, Math.PI * 2)
      ctx.fill()
    } else if (isEnd) {
      ctx.fillStyle = palette.indigo
      ctx.fill()
      // Minimal crisp flag glyph
      ctx.strokeStyle = '#FCF9F4'
      ctx.lineWidth = 1.8
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const fx = spineX - nodeSize * 0.16
      const fy = cy - nodeSize * 0.22
      ctx.beginPath()
      ctx.moveTo(fx, fy)
      ctx.lineTo(fx, fy + nodeSize * 0.46)
      ctx.moveTo(fx, fy + 1)
      ctx.lineTo(fx + nodeSize * 0.34, fy + nodeSize * 0.13)
      ctx.lineTo(fx, fy + nodeSize * 0.25)
      ctx.stroke()
    } else {
      ctx.fillStyle = hexToRgba(pigment, 0.14)
      ctx.fill()
      ctx.strokeStyle = hexToRgba(pigment, 0.52)
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = pigment
      ctx.font = `700 ${Math.max(10.5, Math.round(nodeSize * 0.5))}px ${FONT_SANS}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(entry.number), spineX, cy + 0.5)
    }
    ctx.restore()

    // Right-aligned time pill (if present)
    let pillW = 0
    if (entry.timeLabel) {
      const timeFont = `600 ${timeFontSize}px ${FONT_SANS}`
      ctx.font = timeFont
      const padX = Math.max(8, Math.round(pillH * 0.4))
      pillW = ctx.measureText(entry.timeLabel).width + padX * 2
      const bg = isStart ? palette.claySoft : isEnd ? palette.indigoSoft : palette.surfaceInset
      const fg = isStart ? palette.clay : isEnd ? palette.indigo : palette.ink
      const bd = isStart
        ? hexToRgba(palette.clay, 0.28)
        : isEnd
          ? hexToRgba(palette.indigo, 0.28)
          : palette.hairline
      drawPill(ctx, entry.timeLabel, x + w - pillW, cy - pillH / 2, pillH, bg, fg, bd, timeFont)
    }

    // Nation name (+ subtle role caption if plenty of height)
    const nameX = x + nodeSize + 11
    const maxNameW = w - nodeSize - 11 - (pillW > 0 ? pillW + 10 : 0)
    ctx.save()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = palette.ink
    ctx.font = `${isStart || isEnd ? 600 : 500} ${fontSize}px ${FONT_SANS}`
    const nameY = showRoleSub && (isStart || isEnd) ? cy - fontSize * 0.36 : cy + 0.5
    ctx.fillText(truncateText(ctx, entry.name, maxNameW), nameX, nameY)

    if (showRoleSub && (isStart || isEnd)) {
      ctx.font = `500 ${Math.max(10.5, fontSize - 3)}px ${FONT_SANS}`
      ctx.fillStyle = isStart ? palette.clay : palette.indigo
      ctx.fillText(isStart ? t.meetupRole : t.endpointRole, nameX, cy + fontSize * 0.56)
    }
    ctx.restore()
  })
}

function drawGroupCard(ctx, palette, pigment, t, layout, { index, members, stops, mode, x, y }) {
  const { cardW, cardH, pad, headH, splitHorizontal, memberCols } = layout

  // Soft natural card elevation & sculpted silhouette
  ctx.save()
  ctx.shadowColor = palette.shadow
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  roundRectPath(ctx, x, y, cardW, cardH, 24)
  ctx.fillStyle = palette.surface
  ctx.fill()
  ctx.restore()

  // Clipped top-right pigment glow aura
  ctx.save()
  roundRectPath(ctx, x, y, cardW, cardH, 24)
  ctx.clip()
  const glow = ctx.createRadialGradient(x + cardW - 24, y + 10, 8, x + cardW - 24, y + 10, 120)
  glow.addColorStop(0, hexToRgba(pigment, 0.16))
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(x, y, cardW, cardH)
  ctx.restore()

  // Crisp hairline border
  roundRectPath(ctx, x, y, cardW, cardH, 24)
  ctx.strokeStyle = palette.hairline
  ctx.lineWidth = 1.2
  ctx.stroke()

  // Card header: pebble badge + Serif title + pill
  const innerX = x + pad
  const innerW = cardW - pad * 2
  const headCy = y + pad + headH / 2
  const badgeSize = Math.max(28, Math.min(36, headH * 0.8))

  roundRectPath(ctx, innerX, headCy - badgeSize / 2, badgeSize, badgeSize, badgeSize * 0.44)
  ctx.fillStyle = hexToRgba(pigment, 0.15)
  ctx.fill()
  ctx.strokeStyle = hexToRgba(pigment, 0.36)
  ctx.lineWidth = 1.2
  ctx.stroke()

  ctx.fillStyle = pigment
  ctx.font = `700 ${Math.round(badgeSize * 0.42)}px ${FONT_SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(index + 1).padStart(2, '0'), innerX + badgeSize / 2, headCy + 0.5)

  const titleFontSize = Math.max(16, Math.min(22, headH * 0.48))
  ctx.fillStyle = palette.ink
  ctx.font = `600 ${titleFontSize}px ${FONT_SERIF}`
  ctx.textAlign = 'left'
  ctx.fillText(t.groupHeading(index + 1), innerX + badgeSize + 11, headCy + 0.5)

  const middleCount = Array.isArray(stops) ? stops.filter(s => s.role === 'stop').length : 0
  const badgeLabel =
    mode === 'routes'
      ? `${middleCount} ${t.stopLower(middleCount)}`
      : `${members.length} ${t.personLower(members.length)}`
  const pillFont = `600 12px ${FONT_SANS}`
  ctx.font = pillFont
  const pillH = 24
  const pillW = ctx.measureText(badgeLabel).width + 20
  drawPill(
    ctx,
    badgeLabel,
    innerX + innerW - pillW,
    headCy - pillH / 2,
    pillH,
    mode === 'routes' ? hexToRgba(pigment, 0.14) : palette.surfaceInset,
    mode === 'routes' ? pigment : palette.inkSoft,
    mode === 'routes' ? hexToRgba(pigment, 0.25) : palette.hairline,
    pillFont
  )

  // Header divider
  const divY = y + pad + headH + 4
  ctx.strokeStyle = palette.hairline
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(innerX, divY)
  ctx.lineTo(innerX + innerW, divY)
  ctx.stroke()

  const bodyY = divY + 10
  const bodyH = y + cardH - pad - bodyY

  if (mode === 'groups') {
    drawMemberList(ctx, palette, pigment, members, innerX, bodyY, innerW, bodyH, memberCols)
  } else if (mode === 'routes') {
    drawRouteTimeline(ctx, palette, pigment, t, stops, innerX, bodyY, innerW, bodyH, false)
  } else if (splitHorizontal) {
    const leftW = innerW * 0.43
    const rightX = innerX + leftW + 18
    const rightW = innerW - leftW - 18

    // Vertical dashed divider between members & route
    ctx.save()
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = palette.hairlineStrong
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(innerX + leftW + 9, bodyY + 2)
    ctx.lineTo(innerX + leftW + 9, bodyY + bodyH - 2)
    ctx.stroke()
    ctx.restore()

    drawMemberList(ctx, palette, pigment, members, innerX, bodyY, leftW, bodyH, memberCols)
    drawRouteTimeline(ctx, palette, pigment, t, stops, rightX, bodyY, rightW, bodyH, true)
  } else {
    // Stacked Overview: Members top, dashed divider, Walking Route bottom
    const memRows = Math.ceil(members.length / memberCols)
    const stopRows = Array.isArray(stops) && stops.length ? stops.length : 1
    const gapH = 22
    const avail = Math.max(40, bodyH - gapH)
    const memWeight = memRows * 0.85
    const routeWeight = stopRows * 1.15 + 0.6
    const memH = Math.min(avail * 0.56, Math.max(avail * 0.34, avail * (memWeight / (memWeight + routeWeight))))
    const routeY = bodyY + memH + gapH
    const routeH = bodyY + bodyH - routeY

    drawMemberList(ctx, palette, pigment, members, innerX, bodyY, innerW, memH, memberCols)

    // Dashed horizontal divider
    ctx.save()
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = palette.hairlineStrong
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(innerX, bodyY + memH + gapH / 2)
    ctx.lineTo(innerX + innerW, bodyY + memH + gapH / 2)
    ctx.stroke()
    ctx.restore()

    drawRouteTimeline(ctx, palette, pigment, t, stops, innerX, routeY, innerW, routeH, true)
  }
}

export async function downloadSlideImage({ mode, theme, lang = 'en', groups, routes, schedule }) {
  const palette = THEMES[theme === 'dark' ? 'dark' : 'light']
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * DPR
  canvas.height = HEIGHT * DPR
  const ctx = canvas.getContext('2d')
  ctx.scale(DPR, DPR)

  drawAmbientBackground(ctx, palette)

  const totalPeople = groups.reduce((sum, g) => sum + g.length, 0)
  const logoImg = await loadPintLogoImage()
  const headerBottom = drawSlideHeader(ctx, palette, t, logoImg, { mode, groups, totalPeople, schedule })

  const padX = 56
  const padBottom = 42
  const areaX = padX
  const areaY = headerBottom + 24
  const areaW = WIDTH - padX * 2
  const areaH = HEIGHT - areaY - padBottom

  const maxMembers = Math.max(1, ...groups.map(g => g.length))
  const maxStops = Math.max(1, ...routes.map(r => (Array.isArray(r) ? r.length : 0)))
  const layout = computeSlideLayout({
    count: groups.length,
    areaW,
    areaH,
    mode,
    maxMembers,
    maxStops,
  })

  // Center incomplete last row horizontally for a balanced poster look
  groups.forEach((members, idx) => {
    const row = Math.floor(idx / layout.cols)
    const col = idx % layout.cols
    const itemsInRow = row === layout.rows - 1 ? groups.length - row * layout.cols : layout.cols
    const rowWidth = itemsInRow * layout.cardW + (itemsInRow - 1) * layout.gap
    const rowStartX = areaX + (areaW - rowWidth) / 2
    const x = rowStartX + col * (layout.cardW + layout.gap)
    const y = areaY + row * (layout.cardH + layout.gap)
    const pigment = palette.pigments[idx % palette.pigments.length]

    drawGroupCard(ctx, palette, pigment, t, layout, {
      index: idx,
      members,
      stops: routes[idx] || [],
      mode,
      x,
      y,
    })
  })

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not generate PNG image.')

  const suffix =
    lang === 'sv'
      ? (mode === 'groups' ? 'grupper' : mode === 'routes' ? 'rundor' : 'grupper-och-rundor')
      : (mode === 'groups' ? 'groups' : mode === 'routes' ? 'routes' : 'groups-and-routes')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${t.slideFilePrefix}-${suffix}-16x9.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
