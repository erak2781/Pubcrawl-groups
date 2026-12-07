import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import './GroupGenerator.css'
import { downloadSlideImage } from './exportSlideImage'
import { getInitialLang, TRANSLATIONS } from './i18n'

const PIGMENTS_LIGHT = ['#4B6B54', '#C06A47', '#3F5C76', '#AE823E', '#875462', '#487572', '#5B6472', '#B8553E']
const PIGMENTS_DARK  = ['#799F83', '#DA8968', '#78A0C4', '#D2A965', '#C08898', '#77AAA6', '#98A3B3', '#D97B66']

const NATIONS = [
  { id: 'Skånes', short: 'Skånes' },
  { id: 'Södermanlands-Nerikes Nation', short: 'Södermanlands-Nerikes' },
  { id: 'Smålands Nation', short: 'Smålands' },
  { id: 'Göteborgs Nation', short: 'Göteborgs' },
  { id: 'Uplands Nation', short: 'Uplands' },
  { id: 'Värmlands Nation', short: 'Värmlands' },
  { id: 'Stockholms Nation', short: 'Stockholms' },
  { id: 'Gästrike-Hälsingland Nation', short: 'Gästrike-Hälsingland' },
  { id: 'Östgöta Nation', short: 'Östgöta' },
  { id: 'Kalmar Nation', short: 'Kalmar' },
  { id: 'Västgöta Nation', short: 'Västgöta' },
  { id: 'Norrlands Nation', short: 'Norrlands' },
  { id: 'Västmanlands-Dala Nation', short: 'Västmanlands-Dala' },
]

const ALL_NATION_IDS = NATIONS.map(n => n.id)

// Mirrors backend/generate_xlxs.py for live sidebar pacing preview & legacy fallback
function parseClock(str) {
  const [h, m] = String(str || '18:00').split(':').map(Number)
  return [Number.isFinite(h) ? h : 18, Number.isFinite(m) ? m : 0]
}

function normalizeClock([h, m]) {
  let hours = h
  let mins = m
  if (mins >= 60) {
    hours += Math.floor(mins / 60)
    mins = mins % 60
  }
  return [((hours % 24) + 24) % 24, mins]
}

function durationMinutes(startTime, endTime) {
  const [sh, sm] = parseClock(startTime)
  const [eh, em] = parseClock(endTime)
  let diff = (eh - sh) * 60 + (em - sm)
  if (diff <= 0) diff += 24 * 60
  return diff
}

function computeTimetable(startTime, endTime, numStops, walkTime) {
  const safeStops = Math.max(1, numStops)
  const total = durationMinutes(startTime, endTime) - walkTime * safeStops
  const intervalTime = Math.round(total / safeStops)
  const raw = [parseClock(startTime)]
  for (let x = 0; x < safeStops * 2; x++) {
    const prev = [...raw[raw.length - 1]]
    prev[1] += x % 2 === 0 ? intervalTime : walkTime
    raw.push(normalizeClock(prev))
  }
  const timetable = []
  for (let i = 0; i < raw.length - 1; i += 2) {
    timetable.push([raw[i], raw[i + 1]])
  }
  timetable.push(raw[raw.length - 1])
  return { intervalTime, timetable }
}

function formatClock(value) {
  if (value == null || value === '') return ''
  if (Array.isArray(value) && value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
    return `${String(value[0]).padStart(2, '0')}:${String(value[1]).padStart(2, '0')}`
  }
  return String(value).trim()
}

function formatTimeSlot(slot) {
  if (slot == null || slot === '') return null
  if (typeof slot === 'string') return slot.trim() || null
  if (Array.isArray(slot)) {
    if (slot.length >= 2 && Array.isArray(slot[0])) {
      const a = formatClock(slot[0])
      const b = formatClock(slot[1])
      return a && b ? `${a} – ${b}` : (a || b || null)
    }
    return formatClock(slot) || null
  }
  if (typeof slot === 'object') {
    const a = formatClock(slot.start ?? slot.start_time ?? slot.arrival ?? slot.time)
    const b = formatClock(slot.end ?? slot.end_time ?? slot.departure)
    if (a && b && a !== b) return `${a} – ${b}`
    return a || b || null
  }
  return null
}

// Normalizes /api/generate-path response into structured route objects:
// [{ role: 'start'|'stop'|'end', number?: number, name: string, timeLabel: string|null }, ...]
function normalizePathData(data, fallbackConfig) {
  const rawPaths = Array.isArray(data?.paths) ? data.paths : []
  const backendTimetable = Array.isArray(data?.timetable) ? data.timetable : null
  const meetTime = data?.meet_time ?? fallbackConfig.meetTime
  const startTime = data?.start_time ?? fallbackConfig.startTime
  const endTime = data?.end_time ?? fallbackConfig.endTime
  const walkTime = data?.walk_time ?? fallbackConfig.walkTime
  const expectedStart = data?.start ?? fallbackConfig.start
  const expectedEnd = data?.end ?? fallbackConfig.end
  const expectedNumStops = data?.num_stops ?? fallbackConfig.numStops

  return rawPaths.map(rawPath => {
    const names = (Array.isArray(rawPath) ? rawPath : []).map(s =>
      String(s && typeof s === 'object' ? (s.name ?? s.pub ?? s.nation ?? '') : (s ?? ''))
    ).filter(Boolean)

    if (!names.length) return []

    const hasAnchoredEnd = Boolean(data?.end) && names.length >= 3
    let startName, middleNames, endName

    if (hasAnchoredEnd) {
      startName = names[0]
      endName = names[names.length - 1]
      middleNames = names.slice(1, -1)
    } else {
      startName = expectedStart
      endName = expectedEnd
      middleNames = names.filter(n => n !== expectedStart && n !== expectedEnd).slice(0, expectedNumStops)
    }

    const tt = backendTimetable && backendTimetable.length === middleNames.length + 1
      ? backendTimetable
      : computeTimetable(startTime, endTime, middleNames.length || 1, walkTime).timetable

    return [
      { role: 'start', name: startName, timeLabel: meetTime || null },
      ...middleNames.map((name, idx) => ({
        role: 'stop',
        number: idx + 1,
        name,
        timeLabel: formatTimeSlot(tt[idx]),
      })),
      { role: 'end', name: endName, timeLabel: formatTimeSlot(tt[middleNames.length]) },
    ]
  })
}

function detectDelimiter(text) {
  const first = text.split(/\r?\n/)[0] || ''
  const counts = [',', ';', '\t'].map(d => [d, first.split(d).length - 1])
  counts.sort((a, b) => b[1] - a[1])
  return counts[0][1] > 0 ? counts[0][0] : ','
}

function parseCSV(text, d) {
  const out = []
  let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (ch === '"') q = false
      else cur += ch
    } else if (ch === '"') q = true
    else if (ch === d) { row.push(cur); cur = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cur); out.push(row); row = []; cur = ''
    } else cur += ch
  }
  if (cur !== '' || row.length) { row.push(cur); out.push(row) }
  return out.filter(r => r.some(c => c.trim() !== ''))
}

function labelsFor(rows, hasHeader, fallbackLabel) {
  if (!rows.length) return []
  const width = Math.max(...rows.map(r => r.length))
  return Array.from({ length: width }, (_, i) =>
    hasHeader && rows[0][i] && rows[0][i].trim() ? rows[0][i].trim() : fallbackLabel(i + 1))
}

function initialsFor(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

// Matches backend/create_group.py mutual-pair detection for Overview verification badges
function extractMutualPairs(rows, hasHeader, nameCol, partnerCol) {
  const pairMap = new Map()
  if (partnerCol === '' || partnerCol == null || !rows.length) return pairMap
  const nIdx = Number(nameCol)
  const pIdx = Number(partnerCol)
  if (!Number.isInteger(nIdx) || !Number.isInteger(pIdx) || nIdx === pIdx) return pairMap

  const start = hasHeader ? 1 : 0
  const requested = new Map()
  for (let i = start; i < rows.length; i++) {
    const row = rows[i]
    if (!row || row.length <= nIdx) continue
    const name = String(row[nIdx] || '').trim().toLowerCase()
    if (!name) continue
    const partner = row.length > pIdx ? String(row[pIdx] || '').trim().toLowerCase() : ''
    requested.set(name, partner)
  }

  for (const [person, partner] of requested.entries()) {
    if (partner && partner !== person && requested.get(partner) === person) {
      pairMap.set(person, partner)
    }
  }
  return pairMap
}

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem('group-generator-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

function EmptyIllustration() {
  return (
    <svg width="144" height="114" viewBox="0 0 148 118" fill="none" aria-hidden="true">
      <path
        d="M24 72C16 48 34 22 64 19C94 16 124 31 128 58C132 85 107 104 75 103C43 102 32 96 24 72Z"
        fill="var(--j-moss-soft)"
      />
      <path
        d="M40 82C48 64 62 58 76 58C90 58 102 48 108 34"
        stroke="var(--j-moss)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 5"
      />
      <circle cx="40" cy="82" r="8" fill="var(--j-clay)" />
      <circle cx="40" cy="82" r="13" stroke="var(--j-clay)" strokeOpacity="0.28" strokeWidth="2" />
      <circle cx="74" cy="58" r="6.5" fill="var(--j-surface-solid)" stroke="var(--j-moss)" strokeWidth="2" />
      <circle cx="108" cy="34" r="6.5" fill="var(--j-surface-solid)" stroke="var(--j-indigo)" strokeWidth="2" />
    </svg>
  )
}

function RouteTimeline({ stops, walkTime, firstStopTime, t, standalone = false, showWalkGaps = false }) {
  const middleCount = Array.isArray(stops) ? stops.filter(s => s.role === 'stop').length : 0

  return (
    <div className={standalone ? 'route-section standalone' : 'route-section'}>
      {!standalone && (
        <div className="route-head">
          <span className="section-label">{t.walkingRouteHeading}</span>
          {middleCount > 0 && (
            <span className="route-count tabular">
              {middleCount} {t.stopLower(middleCount)}
            </span>
          )}
        </div>
      )}
      {stops == null ? (
        <p className="noroute">{t.planningRoute}</p>
      ) : stops.length === 0 ? (
        <p className="noroute">{t.noRouteReturned}</p>
      ) : (
        <ol className="trail-list">
          {stops.map((entry, idx) => {
            const isStart = entry.role === 'start'
            const isEnd = entry.role === 'end'
            const isBeforeEnd = !isStart && !isEnd && stops[idx + 1]?.role === 'end'
            const itemClass = [
              'trail-stop',
              isStart ? 'kind-start' : '',
              isBeforeEnd ? 'before-end' : '',
              isEnd ? 'kind-end' : '',
            ].filter(Boolean).join(' ')

            return (
              <li key={idx} className={itemClass}>
                <span className={`stop-node tabular ${isStart ? 'kind-start' : isEnd ? 'kind-end' : 'kind-stop'}`} aria-hidden="true">
                  {isStart ? (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                      <circle cx="12" cy="12" r="5" />
                    </svg>
                  ) : isEnd ? (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 4v16" />
                      <path d="M5 5h12l-2.5 4L17 13H5" />
                    </svg>
                  ) : (
                    entry.number
                  )}
                </span>

                <div className="stop-row">
                  <div className="stop-title-block">
                    <span className={isStart || isEnd ? 'stop-name anchor' : 'stop-name'}>{entry.name}</span>
                    {isStart && <span className="stop-role start">{t.meetupRole}</span>}
                    {isEnd && <span className="stop-role end">{t.endpointRole}</span>}
                  </div>
                  {entry.timeLabel && (
                    <span className={`time-pill tabular ${isStart ? 'start' : isEnd ? 'end' : ''}`}>
                      {entry.timeLabel}
                    </span>
                  )}
                </div>

                {showWalkGaps && isStart && firstStopTime && (
                  <div className="walk-gap">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14m0 0l-4-4m4 4l4-4" />
                    </svg>
                    <span>{t.headToStop1(firstStopTime)}</span>
                  </div>
                )}

                {showWalkGaps && !isStart && !isEnd && walkTime > 0 && (
                  <div className="walk-gap">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14m0 0l-4-4m4 4l4-4" />
                    </svg>
                    <span className="tabular">{t.walkMinutes(walkTime)}</span>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [lang, setLang] = useState(getInitialLang)
  const [activeTab, setActiveTab] = useState('overview') // 'overview' | 'groups' | 'routes'
  const [mappingOpen, setMappingOpen] = useState(false)

  // Roster & Groups state
  const [file, setFileState] = useState(null)
  const [rows, setRows] = useState([])
  const [delimiter, setDelimiter] = useState(',')
  const [hasHeader, setHasHeader] = useState(true)
  const [nameCol, setNameCol] = useState('0')
  const [partnerCol, setPartnerCol] = useState('')
  const [n, setN] = useState(4)

  // Schedule & Route Builder state (1 shared Meetup/Start + N stops + 1 shared Endpoint)
  const [startStop, setStartStop] = useState('Skånes')
  const [endStop, setEndStop] = useState('Stockholms Nation')
  const [meetTime, setMeetTime] = useState('17:30')
  const [startTime, setStartTime] = useState('18:00')
  const [endTime, setEndTime] = useState('22:00')
  const [numStops, setNumStops] = useState(4)
  const [walkTime, setWalkTime] = useState(10)
  const [selected, setSelected] = useState(() =>
    ALL_NATION_IDS.filter(id => id !== 'Skånes' && id !== 'Stockholms Nation')
  )

  // Results & UI state
  const [groups, setGroups] = useState([])
  const [routes, setRoutes] = useState([])
  const [routePool, setRoutePool] = useState(0)
  const [appliedSchedule, setAppliedSchedule] = useState(null)
  const [appliedPairs, setAppliedPairs] = useState(() => new Map())
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [copiedMode, setCopiedMode] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const [api, setApi] = useState('https://pubcrawl-groups.onrender.com')
  const [serverState, setServerState] = useState('waking') // 'waking' | 'ready' | 'offline'
  const [wakeNonce, setWakeNonce] = useState(0)

  const fileInput = useRef(null)
  const pathCache = useRef(new Map())
  const tabTrackRef = useRef(null)
  const tabThumbRef = useRef(null)
  const tabReadyRef = useRef(false)
  const langTrackRef = useRef(null)
  const langThumbRef = useRef(null)
  const langReadyRef = useRef(false)

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en
  const labels = useMemo(() => labelsFor(rows, hasHeader, t.colFallback), [rows, hasHeader, t])
  const pigments = theme === 'dark' ? PIGMENTS_DARK : PIGMENTS_LIGHT

  // Candidate middle stops exclude the anchored Start and Endpoint
  const candidateNations = useMemo(
    () => NATIONS.filter(item => item.id !== startStop && item.id !== endStop),
    [startStop, endStop]
  )

  const eligibleSelected = useMemo(() => {
    const allowed = new Set(candidateNations.map(item => item.id))
    return selected.filter(id => allowed.has(id))
  }, [candidateNations, selected])

  const effectiveNumStops = Math.max(1, Math.min(numStops, Math.max(1, candidateNations.length)))

  const { intervalTime: previewInterval } = useMemo(
    () => computeTimetable(startTime, endTime, effectiveNumStops, walkTime),
    [startTime, endTime, effectiveNumStops, walkTime]
  )

  const crawlDurationLabel = useMemo(() => {
    const mins = durationMinutes(startTime, endTime)
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return t.crawlDuration(h, m)
  }, [startTime, endTime, t])

  const poolTooSmall = eligibleSelected.length < effectiveNumStops
  const timeTooTight = previewInterval < 1

  // Sync theme to document root & localStorage
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem('group-generator-theme', theme)
    } catch {
      // ignore storage errors
    }
  }, [theme])

  // Sync language to document lang, title & localStorage
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = `${t.appTitle} — ${t.brandBadge}`
    try {
      window.localStorage.setItem('group-generator-lang', lang)
    } catch {
      // ignore storage errors
    }
  }, [lang, t])

  // Auto-wake backend on page open and whenever Backend address changes
  useEffect(() => {
    const base = api.trim().replace(/\/$/, '')
    if (!base) return

    let cancelled = false
    let activeController = null

    async function wakeServer() {
      const maxAttempts = 10
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (cancelled) return
        activeController = new AbortController()
        try {
          const res = await fetch(base + '/api/health', {
            method: 'GET',
            signal: activeController.signal,
            cache: 'no-store',
          })
          if (res.ok) {
            if (!cancelled) setServerState('ready')
            return
          }
        } catch {
          if (cancelled) return
        }

        // Wait briefly before retrying while Render finishes cold-starting
        if (attempt < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 3500))
        }
      }
      if (!cancelled) setServerState('offline')
    }

    const timer = setTimeout(wakeServer, wakeNonce === 0 ? 0 : 150)

    return () => {
      cancelled = true
      clearTimeout(timer)
      activeController?.abort()
    }
  }, [api, wakeNonce])

  const liveServerState = !api.trim() ? 'offline' : serverState

  // Position gliding segmented thumbs (no initial jump; smooth glide on clicks & resize)
  useLayoutEffect(() => {
    function syncThumb(track, thumb, selector, readyRef, animate) {
      if (!track || !thumb) return
      const activeBtn = track.querySelector(selector)
      if (!activeBtn) return
      const shouldAnimate = animate && readyRef.current
      if (!shouldAnimate) thumb.classList.add('no-anim')
      else thumb.classList.remove('no-anim')

      thumb.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`
      thumb.style.width = `${activeBtn.offsetWidth}px`

      if (!shouldAnimate) {
        void thumb.offsetWidth
        thumb.classList.remove('no-anim')
        readyRef.current = true
      }
    }

    syncThumb(tabTrackRef.current, tabThumbRef.current, '.seg-btn.active', tabReadyRef, true)
    syncThumb(langTrackRef.current, langThumbRef.current, '.lang-btn.active', langReadyRef, true)

    const onResize = () => {
      syncThumb(tabTrackRef.current, tabThumbRef.current, '.seg-btn.active', tabReadyRef, false)
      syncThumb(langTrackRef.current, langThumbRef.current, '.lang-btn.active', langReadyRef, false)
    }

    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [activeTab, lang, groups.length])

  // Stop the browser opening a file dropped outside the zone
  useEffect(() => {
    const stop = e => e.preventDefault()
    window.addEventListener('dragover', stop)
    window.addEventListener('drop', stop)
    return () => {
      window.removeEventListener('dragover', stop)
      window.removeEventListener('drop', stop)
    }
  }, [])

  function toggleTheme() {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'))
  }

  function handleStartChange(nextStart) {
    const prevStart = startStop
    setStartStop(nextStart)
    if (prevStart !== endStop && !selected.includes(prevStart)) {
      setSelected(curr => ALL_NATION_IDS.filter(id => id === prevStart || curr.includes(id)))
    }
  }

  function handleEndChange(nextEnd) {
    const prevEnd = endStop
    setEndStop(nextEnd)
    if (prevEnd !== startStop && !selected.includes(prevEnd)) {
      setSelected(curr => ALL_NATION_IDS.filter(id => id === prevEnd || curr.includes(id)))
    }
  }

  function handleSwapAnchors() {
    setStartStop(endStop)
    setEndStop(startStop)
  }

  function toggleNationChip(id) {
    setSelected(curr =>
      curr.includes(id)
        ? curr.filter(x => x !== id)
        : ALL_NATION_IDS.filter(x => x === id || curr.includes(x))
    )
  }

  async function setFile(f) {
    if (!f) return
    if (!/\.csv$/i.test(f.name) && f.type !== 'text/csv') {
      setMsg(t.errNotCsv)
      return
    }
    const text = (await f.text()).replace(/^\uFEFF/, '')
    const d = detectDelimiter(text)
    const parsed = parseCSV(text, d)
    if (!parsed.length) { setMsg(t.errEmptyFile); return }

    const ls = labelsFor(parsed, hasHeader, t.colFallback)
    const p = ls.findIndex(l => /partner|pair|friend|with|kompis|vän|par\b/i.test(l))
    const nm = ls.findIndex(l => /name|namn/i.test(l))
    const nameIdx = nm >= 0 ? nm : 0

    setDelimiter(d)
    setRows(parsed)
    setFileState(f)
    setMsg('')
    setNameCol(String(nameIdx))
    setPartnerCol(p >= 0 && p !== nameIdx ? String(p) : '')
  }

  function fetchPaths(base, config) {
    const cache = pathCache.current
    const key = JSON.stringify([base, config])
    if (!cache.has(key)) {
      const p = (async () => {
        const res = await fetch(base + '/api/generate-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            start: config.start,
            end: config.end,
            pubs: config.pubs,
            num_stops: config.numStops,
            meet_time: config.meetTime,
            start_time: config.startTime,
            end_time: config.endTime,
            walk_time: config.walkTime,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || t.errServer(res.status))
        return {
          paths: normalizePathData(data, config),
          intervalTime: data.interval_time ?? computeTimetable(config.startTime, config.endTime, config.numStops, config.walkTime).intervalTime,
        }
      })()
      p.catch(() => cache.delete(key))
      cache.set(key, p)
    }
    return cache.get(key)
  }

  async function generate() {
    if (liveServerState !== 'ready') return
    if (!file) { setMsg(t.errNoFile); return }
    if (!n || n < 1) { setMsg(t.errMinGroups); return }
    if (nameCol === partnerCol) { setMsg(t.errSameCols); return }
    if (poolTooSmall) {
      setMsg(t.errNotEnoughStops(effectiveNumStops))
      return
    }
    if (timeTooTight) {
      setMsg(t.errTimeTooShort)
      return
    }

    const base = api.replace(/\/$/, '')
    const routeConfig = {
      start: startStop,
      end: endStop,
      pubs: eligibleSelected,
      numStops: effectiveNumStops,
      meetTime,
      startTime,
      endTime,
      walkTime,
    }

    const fd = new FormData()
    fd.append('file', file)
    fd.append('num_groups', n)
    fd.append('name_col', nameCol)
    fd.append('partner_col', partnerCol)
    fd.append('has_header', hasHeader)
    fd.append('delimiter', delimiter)

    setBusy(true)
    setMsg('')
    try {
      const res = await fetch(base + '/api/generate-groups', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t.errServer(res.status))

      setRoutes(data.groups.map(() => null))
      setRoutePool(0)
      setGroups(data.groups)
      setAppliedPairs(extractMutualPairs(rows, hasHeader, nameCol, partnerCol))

      let pool = []
      let intervalTime = previewInterval
      try {
        const result = await fetchPaths(base, routeConfig)
        pool = result.paths
        intervalTime = result.intervalTime
      } catch (err) {
        setMsg(err instanceof TypeError
          ? t.errRouteNetwork(api)
          : t.errRoute(err.message))
      }
      setRoutePool(pool.length)
      setRoutes(data.groups.map((_, i) => (pool.length ? pool[i % pool.length] : [])))
      setAppliedSchedule({ ...routeConfig, intervalTime })
    } catch (err) {
      setMsg(err instanceof TypeError
        ? t.errBackendNetwork(api)
        : t.errBackend(err.message))
    } finally {
      setBusy(false)
    }
  }

  function formatRouteText(stops) {
    return (stops || [])
      .map(s => {
        const prefix =
          s.role === 'start' ? t.copyMeetupPrefix :
          s.role === 'end' ? t.copyEndpointPrefix :
          `${s.number}. `
        return s.timeLabel ? `${prefix}${s.name} (${s.timeLabel})` : `${prefix}${s.name}`
      })
      .join(' → ')
  }

  async function copyText(mode = 'all') {
    let text = ''
    if (mode === 'groups') {
      text = groups.map((g, i) => `${t.groupHeading(i + 1)}\n` + g.map(x => '  ' + x).join('\n')).join('\n\n')
    } else if (mode === 'routes') {
      text = groups.map((_, i) => {
        const routeStr = formatRouteText(routes[i])
        return `${t.groupHeading(i + 1)}\n  ${routeStr || t.copyNoRoute}`
      }).join('\n\n')
    } else {
      text = groups.map((g, i) => {
        const routeStr = formatRouteText(routes[i])
        const route = routeStr ? `\n  ${t.copyRouteLabel}${routeStr}` : ''
        return `${t.groupHeading(i + 1)}\n` + g.map(x => '  ' + x).join('\n') + route
      }).join('\n\n')
    }

    try {
      await navigator.clipboard.writeText(text)
      setCopiedMode(mode)
    } catch {
      setCopiedMode(mode + ':err')
    }
    setTimeout(() => setCopiedMode(''), 1500)
  }

  function copyButtonLabel(mode, fallback) {
    if (copiedMode === mode) return t.copied
    if (copiedMode === mode + ':err') return t.copyFailed
    return fallback
  }

  async function saveImage(mode) {
    if (!groups.length || exportStatus === 'saving') return
    setExportStatus('saving')
    try {
      await downloadSlideImage({
        mode,
        theme,
        lang,
        groups,
        routes,
        schedule: {
          meetTime: activeMeet,
          startTime: activeFirstStop,
          endTime: activeEndTime,
          intervalTime: activeInterval,
          numStops: appliedSchedule?.numStops ?? effectiveNumStops,
          startName: activeStartName,
          endName: activeEndName,
        },
      })
      setExportStatus('saved')
    } catch {
      setExportStatus('err')
    }
    setTimeout(() => setExportStatus(''), 1600)
  }

  function exportButtonLabel() {
    if (exportStatus === 'saving') return t.savingImage
    if (exportStatus === 'saved') return t.savedImage
    if (exportStatus === 'err') return t.saveImageFailed
    return t.saveImage
  }

  const bodyStart = hasHeader ? 1 : 0
  const previewRows = rows.slice(bodyStart, bodyStart + 4)
  const rosterCount = Math.max(0, rows.length - bodyStart)
  const avgPerGroup = rosterCount > 0 && +n > 0 ? Math.round(rosterCount / +n) : null
  const cls = i => (String(i) === nameCol ? 'selName' : String(i) === partnerCol ? 'selPartner' : '')
  const total = groups.reduce((s, g) => s + g.length, 0)
  const showSharedRouteNote = routePool > 0 && routePool < groups.length

  const activeNameLabel = labels[Number(nameCol)] || t.colNone
  const activePartnerLabel = partnerCol !== '' ? (labels[Number(partnerCol)] || t.colNone) : t.colNone
  const activeWalk = appliedSchedule?.walkTime ?? walkTime
  const activeFirstStop = appliedSchedule?.startTime ?? startTime
  const activeMeet = appliedSchedule?.meetTime ?? meetTime
  const activeEndTime = appliedSchedule?.endTime ?? endTime
  const activeInterval = appliedSchedule?.intervalTime ?? previewInterval
  const activeStartName = appliedSchedule?.start ?? startStop
  const activeEndName = appliedSchedule?.end ?? endStop

  return (
    <div className="app-shell" data-theme={theme}>
      {/* Ambient Biomorphic Background & Washi Paper Grain */}
      <div className="bio-bg" aria-hidden="true">
        <div className="bio-wash bio-wash-1" />
        <div className="bio-wash bio-wash-2" />
        <div className="bio-wash bio-wash-3" />
        <div className="washi-grain" />
      </div>

      {/* HIG Translucent Navigation Bar */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="emblem" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="hdrPintBg" x1="8" y1="6" x2="56" y2="60" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#587D62" />
                    <stop offset="100%" stopColor="#3C5944" />
                  </linearGradient>
                  <linearGradient id="hdrPintBeer" x1="18" y1="24" x2="40" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F2B949" />
                    <stop offset="100%" stopColor="#C97C24" />
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#hdrPintBg)" />
                <path d="M42 29.5H47.5C50.5 29.5 52.5 31.8 52.5 35V41C52.5 44.2 50.5 46.5 47.5 46.5H42" stroke="#24201C" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M42 29.5H47.5C50.5 29.5 52.5 31.8 52.5 35V41C52.5 44.2 50.5 46.5 47.5 46.5H42" stroke="#F8F2E6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16.5 24.5H42.5L40.5 50.2C40.3 52.6 38.3 54.5 35.8 54.5H23.2C20.7 54.5 18.7 52.6 18.5 50.2L16.5 24.5Z" fill="url(#hdrPintBeer)" stroke="#24201C" strokeWidth="3" strokeLinejoin="round" />
                <path d="M22.5 31L23.5 48.5" stroke="#FFF4D6" strokeWidth="2.8" strokeLinecap="round" opacity="0.72" />
                <circle cx="33.5" cy="45.5" r="2.1" fill="#FFF3D1" opacity="0.85" />
                <circle cx="30" cy="38.5" r="1.5" fill="#FFF3D1" opacity="0.8" />
                <circle cx="35.5" cy="35" r="1.2" fill="#FFF3D1" opacity="0.75" />
                <path d="M15.5 25.5C13 25 12 22.4 13.5 20.2C14.7 18.4 17 17.8 18.8 18.4C19.6 14.5 23.2 12 27.2 12.6C29.4 11.2 32.8 11.4 34.8 13.4C37.8 12.6 41 14.5 41.8 17.6C44.5 17.8 46.5 20.2 46 22.8C45.6 25 43.8 26.2 41.6 26.2H39.2V31C39.2 32.4 38.1 33.5 36.7 33.5C35.3 33.5 34.2 32.4 34.2 31V26.2H18.5C17.2 26.2 16.3 25.9 15.5 25.5Z" fill="#FCF8EF" stroke="#24201C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="brand-text">
              <div className="brand-title-row">
                <h1>{t.appTitle}</h1>
                <span className="brand-pill">{t.brandBadge}</span>
              </div>
              <p className="brand-sub">{t.appSubtitle}</p>
            </div>
          </div>

          {/* HIG Segmented Control: Overview | Groups | Routes */}
          <nav ref={tabTrackRef} className="segmented" role="tablist" aria-label={t.workspaceViewsAria}>
            <span ref={tabThumbRef} className="glide-thumb no-anim" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              className={activeTab === 'overview' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => setActiveTab('overview')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="18" rx="2" />
                <rect x="14" y="3" width="7" height="8" rx="2" />
                <rect x="14" y="14" width="7" height="7" rx="2" />
              </svg>
              <span>{t.tabOverview}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'groups'}
              className={activeTab === 'groups' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => setActiveTab('groups')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
                <circle cx="17.5" cy="9" r="2.5" />
                <path d="M16.5 14.5a5 5 0 0 1 5 5" />
              </svg>
              <span>{t.tabGroups}</span>
              {groups.length > 0 && <span className="seg-badge tabular">{groups.length}</span>}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'routes'}
              className={activeTab === 'routes' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => setActiveTab('routes')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="6" cy="18" r="2.5" />
                <circle cx="18" cy="6" r="2.5" />
                <path d="M8.5 18H13a3 3 0 0 0 3-3V8.5" />
              </svg>
              <span>{t.tabRoutes}</span>
              {groups.length > 0 && <span className="seg-badge tabular">{groups.length}</span>}
            </button>
          </nav>

          {/* Status Pill + Language Switcher + Light/Dark Mode Toggle */}
          <div className="topbar-right">
            <div className="status-pill tabular" aria-label={t.scheduleSummaryAria}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <span>{t.meetBadge(meetTime)}</span>
              <span className="status-sep">·</span>
              <span>{startTime} – {endTime}</span>
            </div>

            <div ref={langTrackRef} className="lang-switch" role="group" aria-label={t.languageToggleAria}>
              <span ref={langThumbRef} className="glide-thumb no-anim" aria-hidden="true" />
              <button
                type="button"
                className={lang === 'sv' ? 'lang-btn active' : 'lang-btn'}
                aria-pressed={lang === 'sv'}
                onClick={() => setLang('sv')}
              >
                SV
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'lang-btn active' : 'lang-btn'}
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t.switchToDarkAria : t.switchToLightAria}
              aria-pressed={theme === 'dark'}
              title={theme === 'light' ? t.switchToDarkTitle : t.switchToLightTitle}
            >
              {theme === 'light' ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
                  </svg>
                  <span>{t.themeDark}</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4.5" />
                    <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                  </svg>
                  <span>{t.themeLight}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="workspace">
        {/* ================================================================
            TAB 1: OVERVIEW (REDESIGNED LEFT INSPECTOR + COMBINED RESULTS)
            ================================================================ */}
        {activeTab === 'overview' && (
          <div className="overview-grid" role="tabpanel" aria-label={t.tabOverview}>
            <section className="panel" aria-label={t.tabOverview}>
              {/* SECTION 1: ROSTER & GROUPS */}
              <div className="inspector-section">
                <div className="section-head">
                  <span className="section-label">{t.sec1Title}</span>
                  {file && <span className="section-status">{t.csvReady}</span>}
                </div>

                <div className="inset-group">
                  {/* CSV Dropzone Capsule */}
                  <div
                    id="drop"
                    className={'drop-capsule' + (over ? ' over' : '') + (file ? ' has' : '')}
                    tabIndex={0}
                    role="button"
                    aria-label={t.chooseCsvAria}
                    onClick={() => fileInput.current.click()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.current.click() }
                    }}
                    onDragEnter={e => { e.preventDefault(); setOver(true) }}
                    onDragOver={e => { e.preventDefault(); setOver(true) }}
                    onDragLeave={e => { e.preventDefault(); setOver(false) }}
                    onDrop={e => { e.preventDefault(); setOver(false); setFile(e.dataTransfer.files[0]) }}
                  >
                    <div className="drop-row">
                      <div className="drop-icon" aria-hidden="true">
                        {file ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
                            <path d="M14 3v5h5" />
                            <path d="M9 14l2 2 4-4" />
                          </svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 15V4" />
                            <path d="M7.5 8.5L12 4l4.5 4.5" />
                            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                          </svg>
                        )}
                      </div>
                      <div className="drop-text">
                        <strong>{file ? file.name : t.dropCsv}</strong>
                        <small className="tabular">
                          {file ? t.fileMeta(rosterCount, labels.length) : t.browseCsv}
                        </small>
                      </div>
                    </div>
                    <input
                      ref={fileInput}
                      type="file"
                      accept=".csv,text/csv"
                      hidden
                      onClick={e => e.stopPropagation()}
                      onChange={e => { setFile(e.target.files[0]); e.target.value = '' }}
                    />
                  </div>

                  {/* Collapsible Column Mapping Disclosure */}
                  <button
                    type="button"
                    className="mapping-toggle"
                    aria-expanded={mappingOpen}
                    onClick={() => setMappingOpen(v => !v)}
                  >
                    <span className="mapping-summary">
                      {file ? (
                        <>
                          {t.columnsPrefix} <strong className="moss">{activeNameLabel}</strong>
                          {' · '}
                          <strong className="clay">{activePartnerLabel}</strong>
                        </>
                      ) : (
                        t.columnMappingPreview
                      )}
                    </span>
                    <svg className="mapping-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>

                  {mappingOpen && (
                    <div id="mapping" className="mapping-body">
                      <div className="switch-row">
                        <span className="switch-label" onClick={() => setHasHeader(v => !v)}>
                          {t.firstRowHeader}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={hasHeader}
                          aria-label={t.firstRowHeader}
                          className="hig-switch"
                          onClick={() => setHasHeader(v => !v)}
                        />
                      </div>

                      <div className="mapping-selects two-col">
                        <div className="field">
                          <label htmlFor="nameCol">
                            <span className="col-dot moss" aria-hidden="true" />
                            {t.colName}
                          </label>
                          <select
                            id="nameCol"
                            className="j-select"
                            value={nameCol}
                            disabled={labels.length === 0}
                            onChange={e => setNameCol(e.target.value)}
                          >
                            {labels.length === 0 && <option value="0">{t.uploadCsvOption}</option>}
                            {labels.map((l, i) => <option key={i} value={i}>{l}</option>)}
                          </select>
                        </div>

                        <div className="field">
                          <label htmlFor="partnerCol">
                            <span className="col-dot clay" aria-hidden="true" />
                            {t.colPartner}
                          </label>
                          <select
                            id="partnerCol"
                            className="j-select"
                            value={partnerCol}
                            disabled={labels.length === 0}
                            onChange={e => setPartnerCol(e.target.value)}
                          >
                            <option value="">{t.colNone}</option>
                            {labels.map((l, i) => <option key={i} value={i}>{l}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="preview-wrap">
                        {labels.length > 0 ? (
                          <table id="preview" className="csv-table">
                            <thead>
                              <tr>
                                {labels.map((l, i) => <th key={i} className={cls(i)}>{l}</th>)}
                              </tr>
                            </thead>
                            <tbody>
                              {previewRows.map((r, ri) => (
                                <tr key={ri}>
                                  {labels.map((_, i) => <td key={i} className={cls(i)}>{r[i] || '—'}</td>)}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="preview-empty">{t.previewEmpty}</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Groups Stepper Row */}
                  <div className="groups-row">
                    <div>
                      <label htmlFor="n" className="stepper-title">{t.numGroupsLabel}</label>
                      <div className="stepper-hint tabular">
                        {avgPerGroup ? t.avgPerGroup(avgPerGroup) : t.balancedHint}
                      </div>
                    </div>
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label={t.fewerGroupsAria}
                        disabled={(+n || 1) <= 1}
                        onClick={() => setN(Math.max(1, (+n || 1) - 1))}
                      >
                        −
                      </button>
                      <input
                        id="n"
                        type="number"
                        min="1"
                        value={n}
                        onChange={e => setN(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                      />
                      <button
                        type="button"
                        aria-label={t.moreGroupsAria}
                        onClick={() => setN((+n || 0) + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: EVENING SCHEDULE (3-BEAT STRIP + STOPS & WALK PACING) */}
              <div className="inspector-section">
                <div className="section-head">
                  <span className="section-label">{t.sec2Title}</span>
                  <span className="section-meta tabular">{crawlDurationLabel}</span>
                </div>

                <div className="inset-group">
                  {/* Chronological Left-to-Right Time Strip */}
                  <div className="time-strip">
                    <div className="time-cell">
                      <label htmlFor="meetTime" className="time-cell-head clay">
                        <span className="time-dot clay" aria-hidden="true" />
                        <span>{t.meetShort}</span>
                      </label>
                      <input
                        id="meetTime"
                        type="time"
                        className="time-input"
                        value={meetTime}
                        onChange={e => setMeetTime(e.target.value)}
                      />
                    </div>

                    <div className="time-cell">
                      <label htmlFor="startTime" className="time-cell-head moss">
                        <span className="time-dot moss" aria-hidden="true" />
                        <span>{t.firstStopShort}</span>
                      </label>
                      <input
                        id="startTime"
                        type="time"
                        className="time-input"
                        value={startTime}
                        onChange={e => setStartTime(e.target.value)}
                      />
                    </div>

                    <div className="time-cell">
                      <label htmlFor="endTime" className="time-cell-head indigo">
                        <span className="time-dot indigo" aria-hidden="true" />
                        <span>{t.arriveShort}</span>
                      </label>
                      <input
                        id="endTime"
                        type="time"
                        className="time-input"
                        value={endTime}
                        onChange={e => setEndTime(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Twin Stops & Walk Steppers */}
                  <div className="pacing-grid">
                    <div className="pacing-cell">
                      <span className="pacing-label">{t.stopsLabel}</span>
                      <div className="stepper">
                        <button
                          type="button"
                          aria-label={t.fewerStopsAria}
                          disabled={effectiveNumStops <= 1}
                          onClick={() => setNumStops(Math.max(1, effectiveNumStops - 1))}
                        >
                          −
                        </button>
                        <span className="stepper-val tabular">{effectiveNumStops}</span>
                        <button
                          type="button"
                          aria-label={t.moreStopsAria}
                          disabled={effectiveNumStops >= candidateNations.length}
                          onClick={() => setNumStops(Math.min(candidateNations.length, effectiveNumStops + 1))}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="pacing-cell">
                      <span className="pacing-label">{t.walkLabel}</span>
                      <div className="stepper">
                        <button
                          type="button"
                          aria-label={t.lessWalkAria}
                          disabled={walkTime <= 0}
                          onClick={() => setWalkTime(Math.max(0, walkTime - 5))}
                        >
                          −
                        </button>
                        <span className="stepper-val tabular">{walkTime}m</span>
                        <button
                          type="button"
                          aria-label={t.moreWalkAria}
                          disabled={walkTime >= 30}
                          onClick={() => setWalkTime(Math.min(30, walkTime + 5))}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Calculated Pacing Footer */}
                  <div className={timeTooTight ? 'pacing-footer warn tabular' : 'pacing-footer tabular'}>
                    <span className="pacing-primary">
                      {timeTooTight ? t.windowTooTightShort(previewInterval) : t.minPerStop(previewInterval)}
                    </span>
                    <span className="pacing-secondary">{t.placesTotal(effectiveNumStops + 2)}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: ROUTE & NATIONS */}
              <div className="inspector-section" role="group" aria-labelledby="nationsLabel">
                <div className="section-head">
                  <span id="nationsLabel" className="section-label">{t.sec3Title}</span>
                  <button
                    type="button"
                    className="swap-btn"
                    onClick={handleSwapAnchors}
                    title={t.swapAnchorsTitle}
                    aria-label={t.swapAnchorsTitle}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 16V4m0 0L3 8m4-4l4 4" />
                      <path d="M17 8v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </button>
                </div>

                {/* Full-Width Anchors Card */}
                <div className="anchors-card">
                  <div className="anchor-row">
                    <div className="anchor-spine">
                      <span className="anchor-dot start" aria-hidden="true">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="12" r="5" />
                        </svg>
                      </span>
                    </div>
                    <div className="anchor-body">
                      <div className="anchor-head">
                        <label htmlFor="startStop" className="clay">{t.meetupStartLabel}</label>
                        <span className="anchor-time-hint tabular">{meetTime}</span>
                      </div>
                      <select
                        id="startStop"
                        className="j-select"
                        value={startStop}
                        onChange={e => handleStartChange(e.target.value)}
                      >
                        {NATIONS.map(item => (
                          <option key={item.id} value={item.id}>{item.id}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="anchor-row">
                    <div className="anchor-spine">
                      <span className="anchor-dot end" aria-hidden="true">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 4v16" />
                          <path d="M5 5h12l-2.5 4L17 13H5" />
                        </svg>
                      </span>
                    </div>
                    <div className="anchor-body">
                      <div className="anchor-head">
                        <label htmlFor="endStop" className="indigo">{t.endpointLabel}</label>
                        <span className="anchor-time-hint tabular">{t.arriveAt(endTime)}</span>
                      </div>
                      <select
                        id="endStop"
                        className="j-select"
                        value={endStop}
                        onChange={e => handleEndChange(e.target.value)}
                      >
                        {NATIONS.map(item => (
                          <option key={item.id} value={item.id}>{item.id}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Tappable Eligible Stops Chip Cloud */}
                <div className="chips-box">
                  <div className="chips-head">
                    <div className="chips-head-left">
                      <span className="chips-title">{t.eligibleStops}</span>
                      <span className="pool-pill tabular">{eligibleSelected.length}</span>
                    </div>
                    <div className="nlinks">
                      <button
                        type="button"
                        className="linkbtn accent"
                        onClick={() => setSelected(candidateNations.map(item => item.id))}
                      >
                        {t.actionAll}
                      </button>
                      <button
                        type="button"
                        className="linkbtn soft"
                        onClick={() => setSelected(candidateNations.slice(0, effectiveNumStops).map(item => item.id))}
                      >
                        {t.actionPick(effectiveNumStops)}
                      </button>
                      <button
                        type="button"
                        className="linkbtn muted"
                        onClick={() => setSelected([])}
                      >
                        {t.actionClear}
                      </button>
                    </div>
                  </div>

                  <div className="chip-cloud">
                    {candidateNations.map(item => {
                      const isOn = eligibleSelected.includes(item.id)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={isOn ? 'nation-chip selected' : 'nation-chip'}
                          aria-pressed={isOn}
                          onClick={() => toggleNationChip(item.id)}
                        >
                          <span className="chip-check" aria-hidden="true">
                            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                          <span>{item.short}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Inline Pacing / Pool Warning */}
              {(poolTooSmall || timeTooTight) && (
                <div className="warn-box">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4m0 4h.01" />
                  </svg>
                  <span>
                    {poolTooSmall
                      ? t.warnPool(effectiveNumStops, eligibleSelected.length)
                      : t.warnTime}
                  </span>
                </div>
              )}

              {/* Primary CTA & Backend Disclosure */}
              <div className="cta-block">
                <button
                  className="primary-cta"
                  disabled={!file || busy || poolTooSmall || timeTooTight || liveServerState !== 'ready'}
                  onClick={generate}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="6" cy="18" r="2.5" />
                    <circle cx="18" cy="6" r="2.5" />
                    <path d="M8.5 18H13a3 3 0 0 0 3-3V8.5" />
                  </svg>
                  <span>
                    {liveServerState === 'waking'
                      ? t.wakingCta
                      : liveServerState === 'offline'
                        ? t.serverOfflineCta
                        : busy
                          ? t.generatingCta
                          : t.generateCta}
                  </span>
                </button>

                {msg && (
                  <p id="msg" className="alert-msg" role="alert">{msg}</p>
                )}

                <details className="backend-details">
                  <summary>
                    <span className="backend-summary-left">
                      <span className={`backend-dot ${liveServerState}`} aria-hidden="true" />
                      <span>{t.backendAddress}</span>
                    </span>
                    <span className="backend-summary-right">
                      <span className={`backend-status-text ${liveServerState}`}>
                        {liveServerState === 'ready'
                          ? t.serverStatusReady
                          : liveServerState === 'waking'
                            ? t.serverStatusWaking
                            : t.serverStatusOffline}
                      </span>
                      {liveServerState === 'offline' && (
                        <button
                          type="button"
                          className="retry-btn"
                          onClick={e => {
                            e.preventDefault()
                            e.stopPropagation()
                            setServerState('waking')
                            setWakeNonce(v => v + 1)
                          }}
                        >
                          {t.retryWake}
                        </button>
                      )}
                    </span>
                  </summary>
                  <input
                    type="text"
                    className="j-input"
                    value={api}
                    aria-label={t.backendAddress}
                    onChange={e => {
                      setApi(e.target.value)
                      setServerState('waking')
                    }}
                  />
                </details>
              </div>
            </section>

            {/* Right Results Canvas (Combined Groups + Timed Routes) */}
            <section className="results-col" aria-live="polite">
              {groups.length === 0 ? (
                <div className="empty-state">
                  <EmptyIllustration />
                  <h2>{t.emptyOverviewTitle}</h2>
                  <p>{t.emptyOverviewBody}</p>
                </div>
              ) : (
                <>
                  <div className="results-header">
                    <div>
                      <div className="results-title-row">
                        <h2 className="tabular">
                          {groups.length} {t.groupWord(groups.length)} · {total} {t.personWord(total)}
                        </h2>
                        <span className="header-pill moss tabular">
                          {t.overviewHeaderPill(activeMeet, activeFirstStop, activeEndTime, activeInterval)}
                        </span>
                      </div>
                      <p className="results-sub">
                        {t.overviewSub(activeStartName, effectiveNumStops, activeEndName)}
                      </p>
                    </div>
                    <div className="actions">
                      <button type="button" className="btn-secondary" onClick={generate} disabled={busy || liveServerState !== 'ready'}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M16 3h5v5" />
                          <path d="M4 20L21 3" />
                          <path d="M21 16v5h-5" />
                          <path d="M15 15l6 6" />
                          <path d="M4 4l5 5" />
                        </svg>
                        {t.shuffleAgain}
                      </button>
                      <button type="button" className="btn-secondary" onClick={() => copyText('all')}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="3" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        {copyButtonLabel('all', t.copyAsText)}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={busy || exportStatus === 'saving'}
                        onClick={() => saveImage('overview')}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="14" rx="2.5" />
                          <circle cx="8.5" cy="9.5" r="1.5" />
                          <path d="M21 15l-4.5-4.5-6.5 6.5" />
                        </svg>
                        {exportButtonLabel()}
                      </button>
                    </div>
                  </div>

                  {showSharedRouteNote && (
                    <p className="route-note">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 8v4m0 4h.01" />
                      </svg>
                      {t.sharedRouteNote(routePool, groups.length)}
                    </p>
                  )}

                  <div id="grid" className="cards-grid">
                    {groups.map((g, i) => (
                      <article
                        className="group-card"
                        key={i}
                        style={{ '--c': pigments[i % pigments.length] }}
                      >
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="pebble-badge tabular">{String(i + 1).padStart(2, '0')}</span>
                            <h3>{t.groupHeading(i + 1)}</h3>
                          </div>
                          <span className="card-pill tabular">
                            {g.length} {t.personLower(g.length)}
                          </span>
                        </div>

                        <ul className="member-list">
                          {g.map((name, j) => {
                            const key = String(name || '').trim().toLowerCase()
                            const partner = appliedPairs.get(key)
                            const partnerInGroup = partner && g.some(
                              other => String(other || '').trim().toLowerCase() === partner
                            )
                            return (
                              <li key={j} className="member-item member-item-verify">
                                <span className="member-main">
                                  <span className="member-avatar" aria-hidden="true">{initialsFor(name)}</span>
                                  <span className="member-name">{name}</span>
                                </span>
                                {partner && (
                                  <span
                                    className={partnerInGroup ? 'pair-badge' : 'pair-badge mismatch'}
                                    title={t.pairedWithTitle(partner)}
                                  >
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" />
                                      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" />
                                    </svg>
                                    <span className="pair-badge-text">{partner}</span>
                                  </span>
                                )}
                              </li>
                            )
                          })}
                        </ul>

                        <RouteTimeline
                          stops={routes[i]}
                          walkTime={activeWalk}
                          firstStopTime={activeFirstStop}
                          t={t}
                        />
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {/* ================================================================
            TAB 2: GROUPS-ONLY FOCUSED VIEW
            ================================================================ */}
        {activeTab === 'groups' && (
          <section className="focused-stage" role="tabpanel" aria-label={t.tabGroups} aria-live="polite">
            {groups.length === 0 ? (
              <div className="empty-state">
                <EmptyIllustration />
                <h2>{t.emptyGroupsTitle}</h2>
                <p>{t.emptyGroupsBody}</p>
                <div className="empty-actions">
                  <button type="button" className="btn-secondary" onClick={() => setActiveTab('overview')}>
                    {t.goToOverview}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="results-header">
                  <div>
                    <div className="results-title-row">
                      <h2>{t.groupsRosterTitle}</h2>
                      <span className="header-pill moss tabular">
                        {groups.length} {t.groupLower(groups.length)} · {total} {t.personLower(total)}
                      </span>
                    </div>
                    <p className="results-sub">{t.groupsRosterSub}</p>
                  </div>

                  <div className="actions">
                    <button type="button" className="btn-secondary" onClick={() => setActiveTab('overview')}>
                      {t.editSettings}
                    </button>
                    <button type="button" className="btn-secondary" onClick={generate} disabled={busy || liveServerState !== 'ready'}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M16 3h5v5" />
                        <path d="M4 20L21 3" />
                        <path d="M21 16v5h-5" />
                        <path d="M15 15l6 6" />
                        <path d="M4 4l5 5" />
                      </svg>
                      {t.shuffleAgain}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => copyText('groups')}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="9" y="9" width="13" height="13" rx="3" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      {copyButtonLabel('groups', t.copyGroups)}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busy || exportStatus === 'saving'}
                      onClick={() => saveImage('groups')}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="14" rx="2.5" />
                        <circle cx="8.5" cy="9.5" r="1.5" />
                        <path d="M21 15l-4.5-4.5-6.5 6.5" />
                      </svg>
                      {exportButtonLabel()}
                    </button>
                  </div>
                </div>

                <div className="cards-grid focused-groups">
                  {groups.map((g, i) => (
                    <article
                      className="group-card"
                      key={i}
                      style={{ '--c': pigments[i % pigments.length] }}
                    >
                      <div className="card-head">
                        <div className="card-title-wrap">
                          <span className="pebble-badge tabular">{String(i + 1).padStart(2, '0')}</span>
                          <h3>{t.groupHeading(i + 1)}</h3>
                        </div>
                        <span className="card-pill tabular">
                          {g.length} {t.personLower(g.length)}
                        </span>
                      </div>

                      <ul className="member-list">
                        {g.map((name, j) => (
                          <li key={j} className="member-item">
                            <span className="member-avatar" aria-hidden="true">{initialsFor(name)}</span>
                            <span className="member-name">{name}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* ================================================================
            TAB 3: ROUTES-ONLY FOCUSED VIEW (WITH TIMETABLE & WALK GAPS)
            ================================================================ */}
        {activeTab === 'routes' && (
          <section className="focused-stage" role="tabpanel" aria-label={t.tabRoutes} aria-live="polite">
            {groups.length === 0 ? (
              <div className="empty-state">
                <EmptyIllustration />
                <h2>{t.emptyRoutesTitle}</h2>
                <p>{t.emptyRoutesBody}</p>
                <div className="empty-actions">
                  <button type="button" className="btn-secondary" onClick={() => setActiveTab('overview')}>
                    {t.goToOverview}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="results-header">
                  <div>
                    <div className="results-title-row">
                      <h2>{t.routesTitle}</h2>
                      <span className="header-pill clay tabular">
                        {t.meetBadge(activeMeet)} · {activeFirstStop}–{activeEndTime}
                      </span>
                    </div>
                    <p className="results-sub tabular">
                      {t.routesSub(activeStartName, effectiveNumStops, activeInterval, activeWalk, activeEndName)}
                    </p>
                  </div>

                  <div className="actions">
                    <button type="button" className="btn-secondary" onClick={() => setActiveTab('overview')}>
                      {t.editRoute}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => copyText('routes')}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="9" y="9" width="13" height="13" rx="3" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      {copyButtonLabel('routes', t.copyRoutes)}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busy || exportStatus === 'saving'}
                      onClick={() => saveImage('routes')}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="14" rx="2.5" />
                        <circle cx="8.5" cy="9.5" r="1.5" />
                        <path d="M21 15l-4.5-4.5-6.5 6.5" />
                      </svg>
                      {exportButtonLabel()}
                    </button>
                  </div>
                </div>

                {showSharedRouteNote && (
                  <p className="route-note">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 8v4m0 4h.01" />
                    </svg>
                    {t.sharedRouteNote(routePool, groups.length)}
                  </p>
                )}

                <div className="cards-grid focused-routes">
                  {groups.map((g, i) => {
                    const stops = routes[i]
                    const middleCount = Array.isArray(stops) ? stops.filter(s => s.role === 'stop').length : 0
                    return (
                      <article
                        className="group-card"
                        key={i}
                        style={{ '--c': pigments[i % pigments.length] }}
                      >
                        <div className="card-head bordered">
                          <div className="card-title-wrap">
                            <span className="pebble-badge tabular">{String(i + 1).padStart(2, '0')}</span>
                            <div>
                              <h3>{t.groupHeading(i + 1)}</h3>
                              <div className="card-submeta tabular">
                                {g.length} {t.personLower(g.length)}
                              </div>
                            </div>
                          </div>
                          {middleCount > 0 && (
                            <span className="card-pill tinted tabular">
                              {middleCount} {t.stopLower(middleCount)}
                            </span>
                          )}
                        </div>

                        <RouteTimeline
                          stops={stops}
                          walkTime={activeWalk}
                          firstStopTime={activeFirstStop}
                          t={t}
                          standalone
                          showWalkGaps
                        />
                      </article>
                    )
                  })}
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
