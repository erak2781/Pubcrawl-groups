// ============================================================================
// English (en) & Swedish (sv) UI + Slide Export Translations
// ============================================================================

export function getInitialLang() {
  try {
    const saved = window.localStorage.getItem('group-generator-lang')
    if (saved === 'en' || saved === 'sv') return saved
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('sv')) {
    return 'sv'
  }
  return 'en'
}

export const TRANSLATIONS = {
  en: {
    appTitle: 'Group Generator',
    brandBadge: 'Uppsala Nations',
    appSubtitle: 'Pair-aware groups & timed walking routes',

    tabOverview: 'Overview',
    tabGroups: 'Groups',
    tabRoutes: 'Routes',
    workspaceViewsAria: 'Workspace views',
    scheduleSummaryAria: 'Schedule summary',
    languageToggleAria: 'Choose language',

    themeDark: 'Dark',
    themeLight: 'Light',
    switchToDarkAria: 'Switch to dark mode',
    switchToLightAria: 'Switch to light mode',
    switchToDarkTitle: 'Switch to Cedar Dark mode',
    switchToLightTitle: 'Switch to Washi Light mode',

    // Section 1: Roster & Groups
    sec1Title: '1 · Roster & Groups',
    csvReady: 'CSV Ready',
    chooseCsvAria: 'Choose CSV file',
    dropCsv: 'Drop a CSV file here',
    browseCsv: 'or click to browse (.csv)',
    fileMeta: (people, cols) => `${people} people · ${cols} cols · Click to replace`,
    columnsPrefix: 'Columns:',
    columnMappingPreview: 'Column mapping & preview',
    firstRowHeader: 'First row is a header',
    colName: 'Name',
    colPartner: 'Partner',
    colNone: 'None',
    uploadCsvOption: 'Upload CSV…',
    colFallback: idx => `Column ${idx}`,
    previewEmpty: 'Upload a CSV file to preview and map columns.',
    numGroupsLabel: 'Number of groups',
    avgPerGroup: n => `~${n} people per group`,
    balancedHint: 'Balanced with mutual pairs',
    fewerGroupsAria: 'Fewer groups',
    moreGroupsAria: 'More groups',

    // Section 2: Evening Schedule
    sec2Title: '2 · Evening Schedule',
    crawlDuration: (h, m) => (m ? `${h}h ${m}m crawl` : `${h}h crawl`),
    meetShort: 'Meetup',
    firstStopShort: '1st stop',
    arriveShort: 'Arrive',
    stopsLabel: 'Stops',
    walkLabel: 'Walk',
    fewerStopsAria: 'Fewer stops',
    moreStopsAria: 'More stops',
    lessWalkAria: 'Less walk time',
    moreWalkAria: 'More walk time',
    minPerStop: m => `${m} min per stop`,
    windowTooTightShort: m => `Window too tight (${m}m)`,
    placesTotal: n => `${n} places total`,

    // Section 3: Route & Nations
    sec3Title: '3 · Route & Nations',
    swapAnchorsTitle: 'Swap Meetup and Endpoint',
    meetupStartLabel: 'Meetup / Start',
    endpointLabel: 'Endpoint',
    arriveAt: time => `Arrive ${time}`,
    eligibleStops: 'Eligible stops',
    actionAll: 'All',
    actionPick: n => `Pick ${n}`,
    actionClear: 'Clear',

    // Warnings & CTA
    warnPool: (needed, curr) => `Select at least ${needed} eligible stops (currently ${curr}), or lower Stops.`,
    warnTime: 'Time window is too tight for the selected stops and walk time.',
    generateCta: 'Generate groups & routes',
    generatingCta: 'Generating…',
    wakingCta: 'Waking server…',
    serverOfflineCta: 'Server unreachable',
    serverStatusReady: 'Server ready',
    serverStatusWaking: 'Waking server…',
    serverStatusOffline: 'Server offline',
    retryWake: 'Retry',
    backendAddress: 'Backend address',

    // Validation & Errors
    errNotCsv: 'That is not a CSV file. Choose a .csv file.',
    errEmptyFile: 'That file is empty.',
    errNoFile: 'Choose a CSV file first.',
    errMinGroups: 'Enter at least 1 group.',
    errSameCols: 'Name and partner must be different columns.',
    errNotEnoughStops: n => `Select at least ${n} eligible stops (excluding Meetup and Endpoint).`,
    errTimeTooShort: 'Time window is too short for the selected stops and walk time.',
    errRouteNetwork: api => `Could not fetch routes. Check that the backend at ${api} is running and allows JSON requests (CORS).`,
    errRoute: msg => `Route error: ${msg}`,
    errBackendNetwork: api => `Could not reach the backend. Check that main.py is running at ${api}.`,
    errBackend: msg => `Backend error: ${msg}`,
    errServer: status => `Server error ${status}`,

    // Results & Actions
    meetBadge: time => `Meet ${time}`,
    groupWord: n => (n === 1 ? 'Group' : 'Groups'),
    groupLower: n => (n === 1 ? 'group' : 'groups'),
    personWord: n => (n === 1 ? 'Person' : 'People'),
    personLower: n => (n === 1 ? 'person' : 'people'),
    stopLower: n => (n === 1 ? 'stop' : 'stops'),
    groupHeading: num => `Group ${num}`,
    overviewHeaderPill: (meet, start, end, interval) => `Meet ${meet} · ${start}–${end} · ${interval}m/stop`,
    overviewSub: (startName, stops, endName) =>
      `Meet at ${startName} → ${stops} ${stops === 1 ? 'stop' : 'stops'} → Arrive at ${endName}`,
    shuffleAgain: 'Shuffle again',
    copyAsText: 'Copy as text',
    copyGroups: 'Copy groups',
    copyRoutes: 'Copy routes',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    saveImage: 'Save 16:9 image',
    savingImage: 'Saving…',
    savedImage: 'Saved!',
    saveImageFailed: 'Save failed',
    editSettings: 'Edit settings',
    editRoute: 'Edit route',
    sharedRouteNote: (pool, total) =>
      `Only ${pool} different routes for ${total} groups, so some groups share a route.`,

    // Tabs: Groups & Routes
    groupsRosterTitle: 'Groups Roster',
    groupsRosterSub: 'Focused view of participants per group — mutual pairs stay together.',
    routesTitle: 'Timed Walking Routes',
    routesSub: (startName, stops, interval, walk, endName) =>
      `${startName} → ${stops} ${stops === 1 ? 'stop' : 'stops'} (${interval}m/stop, ${walk}m walk) → ${endName}`,

    // Route Timeline & Verification
    walkingRouteHeading: 'Walking Route',
    planningRoute: 'Planning route…',
    noRouteReturned: 'No route returned for this group.',
    meetupRole: 'Meetup · Start',
    endpointRole: 'Endpoint · Arrive',
    headToStop1: time => `Head to Stop 1 by ${time}`,
    walkMinutes: mins => `${mins} min walk`,
    pairedWithTitle: partner => `Paired with ${partner}`,

    // Empty States
    emptyOverviewTitle: 'Ready to gather your groups',
    emptyOverviewBody:
      'Upload your CSV roster, set Meetup, 1st stop, and Arrival times, and pick your Uppsala nation stops to generate balanced groups and timed routes.',
    emptyGroupsTitle: 'No groups generated yet',
    emptyGroupsBody:
      'Head to Overview to upload your CSV roster and generate groups. They will appear here in a clean, roster-only layout.',
    emptyRoutesTitle: 'No routes planned yet',
    emptyRoutesBody:
      "Generate groups from Overview first to view each group's timed Uppsala nation walking itinerary here.",
    goToOverview: 'Go to Overview',

    // Copy Text & Exported Slide
    copyMeetupPrefix: 'Meetup: ',
    copyEndpointPrefix: 'Endpoint: ',
    copyRouteLabel: 'Route: ',
    copyNoRoute: 'No route',
    slideOverviewTitle: 'Groups & Walking Routes',
    slideGroupsTitle: 'Groups Roster',
    slideRoutesTitle: 'Timed Walking Routes',
    slideNoRoute: 'No route planned',
    slidePill: (meet, start, end, interval) =>
      meet ? `Meet ${meet}  ·  ${start} – ${end}  ·  ${interval}m/stop` : `${start} – ${end}`,
    slideFilePrefix: 'uppsala-pubcrawl',
  },

  sv: {
    appTitle: 'Gruppgenerator',
    brandBadge: 'Uppsalas nationer',
    appSubtitle: 'Grupper med parmatchning & tidsatta rundor',

    tabOverview: 'Översikt',
    tabGroups: 'Grupper',
    tabRoutes: 'Rundor',
    workspaceViewsAria: 'Vyer',
    scheduleSummaryAria: 'Schemasammanfattning',
    languageToggleAria: 'Välj språk',

    themeDark: 'Mörkt',
    themeLight: 'Ljust',
    switchToDarkAria: 'Byt till mörkt läge',
    switchToLightAria: 'Byt till ljust läge',
    switchToDarkTitle: 'Byt till mörkt läge',
    switchToLightTitle: 'Byt till ljust läge',

    // Section 1: Roster & Groups
    sec1Title: '1 · Deltagare & grupper',
    csvReady: 'CSV redo',
    chooseCsvAria: 'Välj CSV-fil',
    dropCsv: 'Släpp en CSV-fil här',
    browseCsv: 'eller klicka för att bläddra (.csv)',
    fileMeta: (people, cols) => `${people} personer · ${cols} kolumner · Klicka för att byta`,
    columnsPrefix: 'Kolumner:',
    columnMappingPreview: 'Kolumnmappning & förhandsvisning',
    firstRowHeader: 'Första raden är rubrik',
    colName: 'Namn',
    colPartner: 'Kompis / par',
    colNone: 'Ingen',
    uploadCsvOption: 'Ladda upp CSV…',
    colFallback: idx => `Kolumn ${idx}`,
    previewEmpty: 'Ladda upp en CSV-fil för att förhandsgranska och välja kolumner.',
    numGroupsLabel: 'Antal grupper',
    avgPerGroup: n => `~${n} personer per grupp`,
    balancedHint: 'Balanserat med ömsesidiga par',
    fewerGroupsAria: 'Färre grupper',
    moreGroupsAria: 'Fler grupper',

    // Section 2: Evening Schedule
    sec2Title: '2 · Kvällens schema',
    crawlDuration: (h, m) => (m ? `${h}h ${m}m runda` : `${h}h runda`),
    meetShort: 'Samling',
    firstStopShort: '1:a stopp',
    arriveShort: 'Framme',
    stopsLabel: 'Stopp',
    walkLabel: 'Gång',
    fewerStopsAria: 'Färre stopp',
    moreStopsAria: 'Fler stopp',
    lessWalkAria: 'Kortare gångtid',
    moreWalkAria: 'Längre gångtid',
    minPerStop: m => `${m} min per stopp`,
    windowTooTightShort: m => `För kort tidsfönster (${m}m)`,
    placesTotal: n => `${n} platser totalt`,

    // Section 3: Route & Nations
    sec3Title: '3 · Runda & nationer',
    swapAnchorsTitle: 'Byt plats på samling och slutmål',
    meetupStartLabel: 'Samling / Start',
    endpointLabel: 'Slutmål',
    arriveAt: time => `Framme ${time}`,
    eligibleStops: 'Valbara stopp',
    actionAll: 'Alla',
    actionPick: n => `Välj ${n}`,
    actionClear: 'Rensa',

    // Warnings & CTA
    warnPool: (needed, curr) => `Välj minst ${needed} valbara stopp (just nu ${curr}), eller minska antalet stopp.`,
    warnTime: 'Tidsfönstret är för kort för valt antal stopp och gångtid.',
    generateCta: 'Skapa grupper & rundor',
    generatingCta: 'Skapar…',
    wakingCta: 'Väcker servern…',
    serverOfflineCta: 'Servern kan inte nås',
    serverStatusReady: 'Servern redo',
    serverStatusWaking: 'Väcker servern…',
    serverStatusOffline: 'Servern offline',
    retryWake: 'Försök igen',
    backendAddress: 'Serveradress',

    // Validation & Errors
    errNotCsv: 'Det där är inte en CSV-fil. Välj en .csv-fil.',
    errEmptyFile: 'Filen är tom.',
    errNoFile: 'Välj en CSV-fil först.',
    errMinGroups: 'Ange minst 1 grupp.',
    errSameCols: 'Namn och kompis måste vara olika kolumner.',
    errNotEnoughStops: n => `Välj minst ${n} valbara stopp (exklusive samling och slutmål).`,
    errTimeTooShort: 'Tidsfönstret är för kort för valt antal stopp och gångtid.',
    errRouteNetwork: api => `Kunde inte hämta rundor. Kontrollera att servern på ${api} körs och tillåter JSON-anrop (CORS).`,
    errRoute: msg => `Rundfel: ${msg}`,
    errBackendNetwork: api => `Kunde inte nå servern. Kontrollera att main.py körs på ${api}.`,
    errBackend: msg => `Serverfel: ${msg}`,
    errServer: status => `Serverfel ${status}`,

    // Results & Actions
    meetBadge: time => `Samling ${time}`,
    groupWord: n => (n === 1 ? 'grupp' : 'grupper'),
    groupLower: n => (n === 1 ? 'grupp' : 'grupper'),
    personWord: n => (n === 1 ? 'person' : 'personer'),
    personLower: n => (n === 1 ? 'person' : 'personer'),
    stopLower: () => 'stopp',
    groupHeading: num => `Grupp ${num}`,
    overviewHeaderPill: (meet, start, end, interval) => `Samling ${meet} · ${start}–${end} · ${interval}m/stopp`,
    overviewSub: (startName, stops, endName) =>
      `Samling på ${startName} → ${stops} stopp → Slutmål ${endName}`,
    shuffleAgain: 'Blanda igen',
    copyAsText: 'Kopiera text',
    copyGroups: 'Kopiera grupper',
    copyRoutes: 'Kopiera rundor',
    copied: 'Kopierat',
    copyFailed: 'Kopiering misslyckades',
    saveImage: 'Spara 16:9-bild',
    savingImage: 'Sparar…',
    savedImage: 'Sparad!',
    saveImageFailed: 'Kunde inte spara',
    editSettings: 'Ändra inställningar',
    editRoute: 'Ändra runda',
    sharedRouteNote: (pool, total) =>
      `Endast ${pool} unika rundor för ${total} grupper, så vissa grupper delar runda.`,

    // Tabs: Groups & Routes
    groupsRosterTitle: 'Gruppindelning',
    groupsRosterSub: 'Ren översikt av deltagarna per grupp — ömsesidiga par hålls ihop.',
    routesTitle: 'Tidsatta rundor',
    routesSub: (startName, stops, interval, walk, endName) =>
      `${startName} → ${stops} stopp (${interval}m/stopp, ${walk}m gång) → ${endName}`,

    // Route Timeline & Verification
    walkingRouteHeading: 'Promenadrunda',
    planningRoute: 'Planerar runda…',
    noRouteReturned: 'Ingen runda returnerades för den här gruppen.',
    meetupRole: 'Samling · Start',
    endpointRole: 'Slutmål · Framme',
    headToStop1: time => `Gå till stopp 1 senast ${time}`,
    walkMinutes: mins => `${mins} min promenad`,
    pairedWithTitle: partner => `Parad med ${partner}`,

    // Empty States
    emptyOverviewTitle: 'Redo att skapa era grupper',
    emptyOverviewBody:
      'Ladda upp deltagarlistan som CSV, ställ in samling, 1:a stopp och sluttid, och välj vilka nationer som ska ingå i rundan.',
    emptyGroupsTitle: 'Inga grupper skapade ännu',
    emptyGroupsBody:
      'Gå till Översikt för att ladda upp din CSV-lista och skapa grupper. De visas här i en ren gruppvy.',
    emptyRoutesTitle: 'Inga rundor planerade ännu',
    emptyRoutesBody:
      'Skapa grupper under Översikt först för att se varje grupps tidsatta nationsrunda här.',
    goToOverview: 'Gå till Översikt',

    // Copy Text & Exported Slide
    copyMeetupPrefix: 'Samling: ',
    copyEndpointPrefix: 'Slutmål: ',
    copyRouteLabel: 'Runda: ',
    copyNoRoute: 'Ingen runda',
    slideOverviewTitle: 'Grupper & rundor',
    slideGroupsTitle: 'Gruppindelning',
    slideRoutesTitle: 'Tidsatta rundor',
    slideNoRoute: 'Ingen runda planerad',
    slidePill: (meet, start, end, interval) =>
      meet ? `Samling ${meet}  ·  ${start} – ${end}  ·  ${interval}m/stopp` : `${start} – ${end}`,
    slideFilePrefix: 'uppsala-pubrunda',
  },
}
