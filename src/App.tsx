import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import { addEdge, Background, BackgroundVariant, Controls, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow, type Connection, type Edge, type Node } from '@xyflow/react'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, ArrowDownUp, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, CircleHelp, Cloud, Code2, Database, Gamepad2, GitBranch, Globe2, Layers3, LockKeyhole, MessageSquare, Moon, Play, Plus, Radio, RotateCcw, Search, Send, Server, Shield, ShoppingBag, Sparkles, Sun, Users, X, Zap } from 'lucide-react'
import catalog from './data/catalog.json'
import { ArchitectureNode, type AtlasNodeData } from './ArchitectureNode'
import { useAtlasStore } from './store'

type ScenarioStep = { from: string; to: string; label: string; note: string }
type Application = (typeof catalog.applications)[number]
const nodeTypes = { atlas: ArchitectureNode }

const typeIcons: Record<string, typeof Code2> = {
  'Frontend framework': Code2,
  'Programming language': Code2,
  Runtime: Server,
  'Relational database': Database,
  'In-memory data store': Zap,
  'Network protocol': Globe2,
  'Transport protocol': Radio,
  'Game engine': Gamepad2,
  Deployment: Layers3,
  Orchestration: Cloud,
  Infrastructure: Cloud,
}

function toFlowNodes(items: Application['nodes']): Node<AtlasNodeData>[] {
  return items.map((item) => ({
    id: item.id,
    type: 'atlas',
    position: { x: item.x, y: item.y },
    data: { label: item.label, kind: item.kind as AtlasNodeData['kind'] },
  }))
}

function toFlowEdges(items: Application['edges'], activeIds: string[], failedId: string | null): Edge[] {
  return items.map(([from, to, label]) => ({
    id: `${from}-${to}`,
    source: from,
    target: to,
    label,
    animated: activeIds.includes(`${from}-${to}`),
    className: activeIds.includes(`${from}-${to}`) ? 'active-edge' : '',
    style: { stroke: failedId === from || failedId === to ? '#ef6472' : undefined },
    labelStyle: { fill: '#8491a1', fontSize: 10, fontWeight: 550 },
    labelBgStyle: { fill: '#101820', fillOpacity: 0.9 },
    markerEnd: { type: 'arrowclosed' as const, color: activeIds.includes(`${from}-${to}`) ? '#b599ff' : '#546372' },
  }))
}

function App() {
  const page = useAtlasStore((state) => state.page)
  const applicationId = useAtlasStore((state) => state.applicationId)
  const darkMode = useAtlasStore((state) => state.darkMode)
  const setPage = useAtlasStore((state) => state.setPage)
  const setApplicationId = useAtlasStore((state) => state.setApplicationId)
  const toggleTheme = useAtlasStore((state) => state.toggleTheme)
  const application = catalog.applications.find((item) => item.id === applicationId) ?? catalog.applications[0]
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [query, setQuery] = useState('')
  const [selectedTechnology, setSelectedTechnology] = useState(catalog.technologies[0])
  const [libraryType, setLibraryType] = useState('All')

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  return (
    <div className="app-frame">
      <header className="topbar">
        <button className="brand" onClick={() => setPage('explore')} aria-label="SoftwareAtlas home">
          <span className="brand-mark"><GitBranch size={18} /></span>
          <span>software<span className="brand-light">atlas</span></span>
        </button>
        <div className="topbar-center"><span className="live-dot" /> A map of the software world</div>
        <div className="topbar-actions">
          <button className="icon-button theme-toggle" onClick={toggleTheme} title={`Switch to ${darkMode ? 'light' : 'dark'} mode`} aria-label="Toggle color theme">
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <span className="avatar">S</span>
        </div>
      </header>

      <div className="app-layout">
        <aside className="sidebar">
          <div className="sidebar-section-label">WORKSPACE</div>
          <button className={`side-link${page === 'explore' ? ' active' : ''}`} onClick={() => setPage('explore')}><Globe2 size={17} /> Application explorer <span className="side-kbd">⌘ 1</span></button>
          <button className={`side-link${page === 'builder' ? ' active' : ''}`} onClick={() => setPage('builder')}><Layers3 size={17} /> Architecture lab <span className="new-pill">LAB</span></button>
          <button className={`side-link${page === 'library' ? ' active' : ''}`} onClick={() => setPage('library')}><BookOpen size={17} /> Technology library</button>

          <div className="sidebar-divider" />
          <div className="sidebar-heading"><span>APPLICATIONS</span><span className="count-pill">03</span></div>
          <div className="app-nav-list">
            {catalog.applications.map((item) => {
              const Icon = item.icon === 'shoppingBag' ? ShoppingBag : item.icon === 'users' ? Users : Gamepad2
              return <button key={item.id} className={`app-nav-item${page === 'explore' && applicationId === item.id ? ' selected' : ''}`} onClick={() => { setApplicationId(item.id); setPage('explore') }}>
                <span className={`app-nav-icon ${item.accent}`}><Icon size={16} /></span>
                <span className="app-nav-copy"><strong>{item.name}</strong><small>{item.category}</small></span>
                {page === 'explore' && applicationId === item.id && <span className="selection-mark" />}
              </button>
            })}
          </div>

          <div className="sidebar-divider sidebar-grow-divider" />
          <div className="sidebar-note">
            <div className="note-icon"><Sparkles size={15} /></div>
            <strong>Think in systems.</strong>
            <p>Every app is a set of parts working together. Follow the connections to see how.</p>
            <button className="text-button" onClick={() => setPage('library')}>Explore the library <ArrowRight size={13} /></button>
          </div>
          <div className="sidebar-footer"><span className="tiny-logo">SA</span><span>SoftwareAtlas</span><span className="version">PREVIEW</span></div>
        </aside>

        <main className="main-content">
          <AnimatePresence mode="wait">
            {page === 'explore' && <motion.div key="explore" className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
              <Explorer application={application} inspectorOpen={inspectorOpen} setInspectorOpen={setInspectorOpen} openTechnology={(name) => { const technology = catalog.technologies.find((item) => item.name === name); if (technology) setSelectedTechnology(technology); setPage('library') }} />
            </motion.div>}
            {page === 'builder' && <motion.div key="builder" className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}><Builder /></motion.div>}
            {page === 'library' && <motion.div key="library" className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
              <Library query={query} setQuery={setQuery} libraryType={libraryType} setLibraryType={setLibraryType} selectedTechnology={selectedTechnology} setSelectedTechnology={setSelectedTechnology} />
            </motion.div>}
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

function Explorer({ application, inspectorOpen, setInspectorOpen, openTechnology }: { application: Application; inspectorOpen: boolean; setInspectorOpen: (open: boolean) => void; openTechnology: (name: string) => void }) {
  const difficulty = useAtlasStore((state) => state.difficulty)
  const setDifficulty = useAtlasStore((state) => state.setDifficulty)
  const setPage = useAtlasStore((state) => state.setPage)
  const [scenarioId, setScenarioId] = useState(application.scenarios[0].id)
  const [stepIndex, setStepIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState(application.nodes[3]?.id ?? application.nodes[0].id)
  const [failedNodeId, setFailedNodeId] = useState<string | null>(null)
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node<AtlasNodeData>>(toFlowNodes(application.nodes))
  const flow = useReactFlow()

  useEffect(() => {
    setScenarioId(application.scenarios[0].id)
    setStepIndex(-1)
    setPlaying(false)
    setFailedNodeId(null)
    setSelectedNodeId(application.nodes[3]?.id ?? application.nodes[0].id)
    setFlowNodes(toFlowNodes(application.nodes))
    window.setTimeout(() => flow.fitView({ padding: 0.12, duration: 300 }), 100)
  }, [application.id])

  const scenario = application.scenarios.find((item) => item.id === scenarioId) ?? application.scenarios[0]
  const activeStep: ScenarioStep | null = stepIndex >= 0 ? scenario.steps[stepIndex] ?? null : null
  const activeEdgeIds = activeStep ? [`${activeStep.from}-${activeStep.to}`] : []
  const [flowEdges, setFlowEdges] = useEdgesState<Edge>(toFlowEdges(application.edges, activeEdgeIds, failedNodeId))
  useEffect(() => {
    setFlowEdges(toFlowEdges(application.edges, activeEdgeIds, failedNodeId))
  }, [application.id, stepIndex, failedNodeId])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStepIndex((current) => {
        if (current + 1 >= scenario.steps.length) {
          setPlaying(false)
          return -1
        }
        return current < 0 ? 0 : current + 1
      })
    }, 1750)
    return () => window.clearInterval(timer)
  }, [playing, scenario.steps.length])

  const selectedNode = application.nodes.find((item) => item.id === selectedNodeId) ?? application.nodes[0]
  const onNodeClick = useCallback((_: unknown, node: Node) => setSelectedNodeId(node.id), [])

  function chooseScenario(id: string) {
    setScenarioId(id)
    setStepIndex(-1)
    setPlaying(false)
  }

  function runSimulation() {
    if (playing) {
      setPlaying(false)
      return
    }
    setStepIndex(-1)
    setPlaying(true)
  }

  function stepSimulation(direction: -1 | 1) {
    setPlaying(false)
    setStepIndex((index) => Math.max(-1, Math.min(scenario.steps.length - 1, index + direction)))
  }

  function resetSimulation() {
    setPlaying(false)
    setStepIndex(-1)
    setFailedNodeId(null)
  }

  return <>
    <div className="breadcrumb"><span>Explore</span><span className="crumb-divider">/</span><span>{application.short}</span><span className="crumb-tag">SYSTEM MAP</span></div>
    <div className="page-heading">
      <div>
        <div className="eyebrow"><span className={`accent-dot ${application.accent}`} /> {application.category} <span className="eyebrow-separator">·</span> 8 min exploration</div>
        <h1>{application.headline}</h1>
        <p className="heading-subtitle">{application.summary}</p>
      </div>
      <div className="heading-actions">
        <div className="difficulty-switch" aria-label="Explanation level">
          <button className={difficulty === 'beginner' ? 'chosen' : ''} onClick={() => setDifficulty('beginner')}>Beginner</button>
          <button className={difficulty === 'advanced' ? 'chosen' : ''} onClick={() => setDifficulty('advanced')}>Advanced</button>
        </div>
        <button className={`icon-button inspector-toggle${inspectorOpen ? ' is-open' : ''}`} onClick={() => setInspectorOpen(!inspectorOpen)} title="Toggle component inspector"><Layers3 size={16} /></button>
      </div>
    </div>

    <div className="diagram-toolbar">
      <div className="diagram-label"><span className="diagram-label-icon"><GitBranch size={15} /></span><div><strong>System architecture</strong><small>Representative learning architecture</small></div></div>
      <div className="diagram-actions">
        <label className="scenario-select"><span>SCENARIO</span><select value={scenarioId} onChange={(event) => chooseScenario(event.target.value)} aria-label="Choose request scenario">
          {application.scenarios.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select><ChevronDown size={13} /></label>
        <div className="toolbar-divider" />
        <button className="tool-button subtle" onClick={() => setInspectorOpen(!inspectorOpen)}><CircleHelp size={14} /><span>Inspect</span></button>
      </div>
    </div>

    <div className={`explorer-grid${inspectorOpen ? '' : ' no-inspector'}`}>
      <section className="diagram-card">
        <div className="flow-canvas">
          <ReactFlow nodes={flowNodes.map((node) => ({ ...node, selected: node.id === selectedNodeId, data: { ...node.data, failed: node.id === failedNodeId } }))} edges={flowEdges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onNodeClick={onNodeClick} onPaneClick={() => {}} fitView fitViewOptions={{ padding: 0.13, minZoom: 0.35, maxZoom: 1.05 }} minZoom={0.22} maxZoom={1.25} proOptions={{ hideAttribution: true }}>
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--grid-dot)" />
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap position="bottom-right" pannable zoomable nodeColor={(node) => node.id === failedNodeId ? '#ef6472' : '#7860bc'} maskColor="rgba(8, 13, 18, .68)" />
          </ReactFlow>
          <div className="map-key"><span><i className="key-line" /> Request path</span><span><i className="key-node" /> Component</span></div>
          {activeStep && <motion.div className="traffic-toast" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} key={`${activeStep.label}-${stepIndex}`}><span className="traffic-pulse"><Activity size={13} /></span><span><small>IN TRANSIT</small><strong>{activeStep.label}</strong></span></motion.div>}
          {failedNodeId && <div className="failure-banner"><span className="failure-dot" /> {application.nodes.find((item) => item.id === failedNodeId)?.label} is unavailable <button onClick={() => setFailedNodeId(null)}>Restore component</button></div>}
        </div>
        <div className="simulation-bar">
          <div className="simulation-intro"><span className="sim-icon"><Activity size={16} /></span><div><strong>Request simulation</strong><small>{stepIndex >= 0 ? `Step ${stepIndex + 1} of ${scenario.steps.length}` : 'Watch a request move through the system'}</small></div></div>
          <div className="simulation-controls">
            <button className="step-button" onClick={() => stepSimulation(-1)} title="Previous step" aria-label="Previous simulation step"><ArrowLeft size={15} /></button>
            <button className={`play-button${playing ? ' is-playing' : ''}`} onClick={runSimulation}>{playing ? <Activity size={15} /> : <Play size={14} fill="currentColor" />}<span>{playing ? 'Pause flow' : 'Run simulation'}</span></button>
            <button className="step-button" onClick={() => stepSimulation(1)} title="Next step" aria-label="Next simulation step"><ArrowRight size={15} /></button>
            <button className="step-button reset-button" onClick={resetSimulation} title="Reset simulation" aria-label="Reset simulation"><RotateCcw size={14} /></button>
          </div>
        </div>
        {activeStep && <div className="request-detail">
          <div className="request-copy"><div className="request-kicker"><Send size={12} /> EXAMPLE REQUEST</div><strong>{activeStep.from} <span>→</span> {activeStep.to}</strong><p>{activeStep.note}</p></div>
          <div className="request-payload"><div><span>METHOD</span><code>{application.id === 'game' && activeStep.to === 'server' ? 'UDP INPUT' : activeStep.label.startsWith('GET') ? 'GET' : 'HTTPS'}</code></div><div><span>CONTENT</span><code>{application.id === 'game' ? 'input snapshot' : 'application/json'}</code></div><div><span>RESPONSE</span><code>{stepIndex === scenario.steps.length - 1 ? '200 · complete' : '202 · accepted'}</code></div></div>
        </div>}
      </section>

      {inspectorOpen && <aside className="inspector-card">
        <div className="inspector-head"><div><span className="panel-label">COMPONENT INSPECTOR</span><h3>{selectedNode.label}</h3></div><button className="icon-button close-inspector" onClick={() => setInspectorOpen(false)} aria-label="Close inspector"><X size={15} /></button></div>
        <div className="inspector-kind"><span className={`kind-badge kind-${selectedNode.kind}`}>{selectedNode.kind}</span><span className="selected-indicator"><i /> selected in map</span></div>
        <div className="inspector-section"><span className="section-kicker">WHAT IT DOES</span><p>{difficulty === 'beginner' ? selectedNode.detail : `${selectedNode.detail} ${advancedNote(selectedNode.kind)}`}</p></div>
        <div className="inspector-section"><span className="section-kicker">IN THIS SYSTEM</span><p>{application.description}</p></div>
        <div className={`failure-card${failedNodeId === selectedNode.id ? ' active' : ''}`}>
          <div className="failure-card-title"><Shield size={14} /><strong>{failedNodeId === selectedNode.id ? 'When this part is down' : 'If this component fails'}</strong></div>
          <p>{selectedNode.failure}</p>
          <button className={`failure-button${failedNodeId === selectedNode.id ? ' restore' : ''}`} onClick={() => setFailedNodeId(failedNodeId === selectedNode.id ? null : selectedNode.id)}>{failedNodeId === selectedNode.id ? <><RotateCcw size={13} /> Restore component</> : <><Zap size={13} /> Simulate failure</>}</button>
        </div>
        <div className="inspector-footer"><span><LockKeyhole size={12} /> Learning example</span><span>Not a vendor blueprint</span></div>
      </aside>}
    </div>

    <section className="details-grid">
      <article className="detail-card about-card"><div className="section-title-row"><div><span className="section-kicker">THE BIG PICTURE</span><h2>How the pieces fit</h2></div><span className={`module-glyph ${application.accent}`}>{application.id === 'commerce' ? <ShoppingBag size={17} /> : application.id === 'social' ? <MessageSquare size={17} /> : <Gamepad2 size={17} />}</span></div><p>{application.description} {application.alternatives}</p><div className="tech-chip-row">{application.technologies.slice(0, 5).map((technology) => <button key={technology} className="tech-chip" onClick={() => openTechnology(technology)}>{technology}<ArrowRight size={11} /></button>)}</div></article>
      <article className="detail-card"><div className="detail-card-heading"><span className="detail-icon frontend-icon"><Code2 size={15} /></span><div><span className="section-kicker">CLIENT SIDE</span><h3>Frontend</h3></div></div><p>{application.frontend}</p></article>
      <article className="detail-card"><div className="detail-card-heading"><span className="detail-icon backend-icon"><Server size={15} /></span><div><span className="section-kicker">SERVER SIDE</span><h3>Backend</h3></div></div><p>{application.backend}</p></article>
      <article className="detail-card"><div className="detail-card-heading"><span className="detail-icon storage-icon"><Database size={15} /></span><div><span className="section-kicker">DATA + SECURITY</span><h3>Storage & safety</h3></div></div><p>{application.storage} {application.security}</p></article>
    </section>

    <div className="below-callout"><div className="callout-icon"><Layers3 size={17} /></div><div><strong>Ready to change the design?</strong><p>Build your own version and see which pieces your application needs.</p></div><button className="callout-button" onClick={() => setPage('builder')}>Open architecture lab <ArrowRight size={14} /></button></div>
  </>
}

function advancedNote(kind: string) {
  const notes: Record<string, string> = {
    api: 'It usually enforces a contract, authentication and input validation before calling domain logic.',
    database: 'Use transactions for related writes; replicas and indexes have consistency and maintenance tradeoffs.',
    cache: 'A cache is derived state. Define TTL, invalidation and behavior for cache misses.',
    network: 'Packet loss and jitter must be considered by the application protocol.',
    auth: 'Identity proves who the caller is; authorization checks what that identity may do.',
  }
  return notes[kind] ?? 'Its contract with neighboring components determines how the system can evolve safely.'
}

const palette: { label: string; kind: AtlasNodeData['kind']; description: string }[] = [
  { label: 'Browser / client', kind: 'client', description: 'User interface' },
  { label: 'Frontend app', kind: 'frontend', description: 'Renders screens' },
  { label: 'API server', kind: 'api', description: 'Validates requests' },
  { label: 'Auth service', kind: 'auth', description: 'Verifies identity' },
  { label: 'Database', kind: 'database', description: 'Stores records' },
  { label: 'Cache', kind: 'cache', description: 'Speeds up reads' },
  { label: 'Queue / worker', kind: 'queue', description: 'Background work' },
  { label: 'Cloud / CDN', kind: 'edge', description: 'Delivers the app' },
  { label: 'Realtime server', kind: 'service', description: 'Live connections' },
  { label: 'Network protocol', kind: 'network', description: 'Moves messages' },
]

const seedNodes: Node<AtlasNodeData>[] = [
  { id: 'b-client', type: 'atlas', position: { x: 80, y: 150 }, data: { label: 'Browser / client', kind: 'client', description: 'User interface' } },
  { id: 'b-api', type: 'atlas', position: { x: 350, y: 150 }, data: { label: 'API server', kind: 'api', description: 'Validates requests' } },
  { id: 'b-auth', type: 'atlas', position: { x: 350, y: 350 }, data: { label: 'Auth service', kind: 'auth', description: 'Verifies identity' } },
  { id: 'b-database', type: 'atlas', position: { x: 650, y: 150 }, data: { label: 'Database', kind: 'database', description: 'Stores records' } },
]
const seedEdges: Edge[] = [
  { id: 'b-client-b-api', source: 'b-client', target: 'b-api', label: 'HTTPS / JSON', markerEnd: { type: 'arrowclosed', color: '#687786' }, labelStyle: { fill: '#8491a1', fontSize: 10 } },
  { id: 'b-api-b-auth', source: 'b-api', target: 'b-auth', label: 'verify token', markerEnd: { type: 'arrowclosed', color: '#687786' }, labelStyle: { fill: '#8491a1', fontSize: 10 } },
  { id: 'b-api-b-database', source: 'b-api', target: 'b-database', label: 'query', markerEnd: { type: 'arrowclosed', color: '#687786' }, labelStyle: { fill: '#8491a1', fontSize: 10 } },
]

function Builder() {
  const [applicationType, setApplicationType] = useState('commerce')
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<AtlasNodeData>>(seedNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(seedEdges)
  const [simulationActive, setSimulationActive] = useState(false)
  const [showValidation, setShowValidation] = useState(true)
  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return
    setEdges((current) => addEdge({ ...connection, id: `${connection.source}-${connection.target}-${Date.now()}`, animated: true, label: 'request', markerEnd: { type: 'arrowclosed', color: '#ae95ff' }, style: { stroke: '#967be2' }, labelStyle: { fill: '#b9a8ee', fontSize: 10 } }, current))
  }, [setEdges])

  const validation = useMemo(() => validateArchitecture(applicationType, nodes, edges), [applicationType, nodes, edges])
  const flow = useReactFlow()

  useEffect(() => {
    if (!simulationActive) return
    setEdges((current) => current.map((edge) => ({ ...edge, animated: true, className: 'active-edge' })))
    const timer = window.setTimeout(() => setSimulationActive(false), 2600)
    return () => window.clearTimeout(timer)
  }, [simulationActive])

  const onDragStart = (event: DragEvent<HTMLButtonElement>, item: (typeof palette)[number]) => {
    event.dataTransfer.setData('application/softwareatlas-node', JSON.stringify(item))
    event.dataTransfer.effectAllowed = 'move'
  }
  const onDragOver = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move' }
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const raw = event.dataTransfer.getData('application/softwareatlas-node')
    if (!raw) return
    const item = JSON.parse(raw) as (typeof palette)[number]
    const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
    setNodes((current) => [...current, { id: `custom-${Date.now()}`, type: 'atlas', position: point, data: { label: item.label, kind: item.kind, description: item.description, custom: true } }])
  }
  const reset = () => {
    setNodes(seedNodes)
    setEdges(seedEdges)
    setSimulationActive(false)
    flow.fitView({ padding: 0.16, duration: 250 })
  }

  return <div className="builder-page">
    <div className="breadcrumb"><span>Workspace</span><span className="crumb-divider">/</span><span>Architecture lab</span><span className="crumb-tag lab-tag">EXPERIMENT</span></div>
    <div className="page-heading builder-heading"><div><div className="eyebrow"><span className="accent-dot violet" /> INTERACTIVE SANDBOX</div><h1>Build your own application</h1><p className="heading-subtitle">Drag components onto the canvas, connect them and test how a request moves.</p></div><div className="builder-heading-actions"><label className="builder-type-label">STARTING POINT<select value={applicationType} onChange={(event) => setApplicationType(event.target.value)}><option value="commerce">E-commerce</option><option value="social">Social media</option><option value="game">Multiplayer game</option></select><ChevronDown size={13} /></label><button className="outline-button" onClick={reset}><RotateCcw size={14} /> Reset board</button></div></div>

    <div className="builder-layout">
      <aside className="builder-palette"><div className="palette-title"><div><span className="section-kicker">COMPONENTS</span><h3>Building blocks</h3></div><span className="drag-grip"><ArrowDownUp size={14} /></span></div><p className="palette-hint">Drag a component onto your canvas.</p><div className="palette-list">{palette.map((item) => <button key={item.kind} className="palette-item" draggable onDragStart={(event) => onDragStart(event, item)}><span className={`palette-icon kind-${item.kind}`}>{paletteIcon(item.kind)}</span><span><strong>{item.label}</strong><small>{item.description}</small></span><Plus size={14} className="palette-plus" /></button>)}</div><div className="palette-tip"><Sparkles size={14} /><p>Start with a <strong>client</strong>, an <strong>API</strong>, and a place to store data.</p></div></aside>
      <section className="builder-canvas-card"><div className="builder-canvas-top"><div className="canvas-status"><span className="canvas-status-dot" /><strong>Untitled architecture</strong><span className="canvas-separator">/</span><span>{nodes.length} components</span></div><div className="diagram-actions"><button className="tool-button subtle" onClick={() => setShowValidation(!showValidation)}><Shield size={14} />{showValidation ? 'Hide review' : 'Review design'}</button><button className="play-button small-play" onClick={() => { setSimulationActive(true); setEdges((current) => current.map((edge) => ({ ...edge, animated: true, className: 'active-edge' }))) }}><Play size={13} fill="currentColor" /> Simulate request</button></div></div>
        <div className="builder-flow" onDragOver={onDragOver} onDrop={onDrop}><ReactFlow nodes={nodes} edges={edges.map((edge) => simulationActive ? { ...edge, animated: true, className: 'active-edge' } : edge)} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} fitView fitViewOptions={{ padding: 0.14 }} minZoom={0.25} maxZoom={1.4} proOptions={{ hideAttribution: true }}><Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--grid-dot)" /><Controls showInteractive={false} position="bottom-left" /><MiniMap position="bottom-right" pannable zoomable nodeColor={(node) => node.data.custom ? '#a98bf6' : '#596879'} maskColor="rgba(8, 13, 18, .68)" /></ReactFlow><div className="canvas-hint"><span className="hint-drag">✥</span> Drag from the left · Connect the dots</div>{simulationActive && <div className="builder-simulation-toast"><Activity size={14} /> Request in motion <button onClick={() => setSimulationActive(false)} aria-label="Stop simulation"><X size={13} /></button></div>}</div>
        <div className="builder-bottom"><span><LockKeyhole size={13} /> Your design stays in this browser</span><button className="subtle-link" onClick={() => flow.fitView({ padding: 0.14, duration: 250 })}>Fit to canvas <ArrowRight size={12} /></button></div>
      </section>
      {showValidation && <aside className="review-panel"><div className="review-header"><div className="review-title-icon"><Shield size={16} /></div><div><span className="section-kicker">DESIGN REVIEW</span><h3>Architecture check</h3></div></div><p className="review-intro">Suggestions based on a typical {applicationType === 'game' ? 'multiplayer game' : applicationType === 'social' ? 'social media app' : 'e-commerce app'}.</p><div className="review-score"><span className={`score-indicator ${validation.issues.length ? 'needs-attention' : 'ready'}`} /> <strong>{validation.issues.length ? `${validation.issues.length} things to consider` : 'Core structure looks good'}</strong></div><div className="review-list">{validation.issues.map((issue, index) => <div key={`${issue.title}-${index}`} className={`review-item ${issue.type}`}><span className="review-item-icon">{issue.type === 'good' ? <Check size={13} /> : issue.type === 'warning' ? <CircleHelp size={13} /> : <Plus size={13} />}</span><div><strong>{issue.title}</strong><p>{issue.body}</p></div></div>)}</div><div className="review-footer"><div className="review-mini-icon"><BookOpen size={14} /></div><p>Architecture choices depend on scale, team experience and the problem being solved.</p></div></aside>}
    </div>
    <div className="builder-learn-note"><div className="note-icon"><CircleHelp size={15} /></div><div><strong>Why does the review show suggestions?</strong><p>These rules catch common missing pieces. They are learning prompts, not a single correct blueprint.</p></div></div>
  </div>
}

type ReviewIssue = { title: string; body: string; type: 'missing' | 'warning' | 'good' }
function validateArchitecture(applicationType: string, nodes: Node<AtlasNodeData>[], edges: Edge[]): { issues: ReviewIssue[] } {
  const kinds = nodes.map((node) => node.data.kind)
  const required: Record<string, { kind: AtlasNodeData['kind']; title: string; body: string }[]> = {
    commerce: [
      { kind: 'client', title: 'Add a client', body: 'People need a browser or app to see products and send actions.' },
      { kind: 'api', title: 'Add an API', body: 'A server should recalculate prices and validate each order.' },
      { kind: 'auth', title: 'Add authentication', body: 'Checkout needs to know who can view and update an order.' },
      { kind: 'database', title: 'Add durable storage', body: 'Orders and inventory should survive a restart.' },
    ],
    social: [
      { kind: 'client', title: 'Add a client', body: 'Members need a screen to publish and read posts.' },
      { kind: 'api', title: 'Add an API', body: 'Validate writes and apply feed visibility rules on the server.' },
      { kind: 'auth', title: 'Add identity and policy', body: 'Private posts must be checked for every reader.' },
      { kind: 'database', title: 'Add durable storage', body: 'Post text and visibility need a durable source of truth.' },
    ],
    game: [
      { kind: 'client', title: 'Add a game client', body: 'A client renders the match and sends player inputs.' },
      { kind: 'service', title: 'Add a realtime server', body: 'The server should validate moves and own the match state.' },
      { kind: 'network', title: 'Choose a realtime protocol', body: 'Latency and packet loss shape how clients sync game state.' },
      { kind: 'auth', title: 'Add match authentication', body: 'A scoped ticket helps prevent unauthorized players joining.' },
    ],
  }
  const missing = (required[applicationType] ?? required.commerce).filter((item) => !kinds.includes(item.kind)).map((item) => ({ title: item.title, body: item.body, type: 'missing' as const }))
  const nodesById = new Map(nodes.map((node) => [node.id, node]))
  const backwardsConnection = edges.find((edge) => nodesById.get(edge.source)?.data.kind === 'database')
  const orphanApi = nodes.find((node) => node.data.kind === 'api' && !edges.some((edge) => edge.source === node.id || edge.target === node.id))
  const warnings: ReviewIssue[] = []
  if (backwardsConnection) warnings.push({ title: 'Check the direction of this connection', body: 'Databases usually respond to queries; they do not initiate requests to clients or other services.', type: 'warning' })
  if (orphanApi) warnings.push({ title: 'Connect your API to another part', body: 'An API without connections cannot receive requests or reach data and identity services.', type: 'warning' })
  const hasPath = nodes.some((node) => node.data.kind === 'client' && edges.some((edge) => edge.source === node.id)) && nodes.some((node) => node.data.kind === 'api' && edges.some((edge) => edge.target === node.id))
  const successes: ReviewIssue[] = []
  if (hasPath) successes.push({ title: 'Requests can reach the API', body: 'A client has an outgoing connection to a server-side component.', type: 'good' })
  if (!warnings.length && !missing.length) successes.push({ title: 'No obvious connection issues', body: 'Try adding a cache or queue and decide what happens when it is unavailable.', type: 'good' })
  return { issues: [...missing, ...warnings, ...successes] }
}

function paletteIcon(kind: AtlasNodeData['kind']) {
  const Icon = kind === 'client' ? Globe2 : kind === 'frontend' ? Code2 : kind === 'api' ? Server : kind === 'auth' ? LockKeyhole : kind === 'database' ? Database : kind === 'cache' ? Zap : kind === 'queue' ? Activity : kind === 'edge' ? Cloud : kind === 'network' ? Radio : Layers3
  return <Icon size={15} />
}

function Library({ query, setQuery, libraryType, setLibraryType, selectedTechnology, setSelectedTechnology }: { query: string; setQuery: (query: string) => void; libraryType: string; setLibraryType: (type: string) => void; selectedTechnology: (typeof catalog.technologies)[number]; setSelectedTechnology: (item: (typeof catalog.technologies)[number]) => void }) {
  const types = ['All', ...new Set(catalog.technologies.map((technology) => technology.type))]
  const filtered = catalog.technologies.filter((technology) => (libraryType === 'All' || technology.type === libraryType) && `${technology.name} ${technology.type} ${technology.why}`.toLowerCase().includes(query.toLowerCase()))
  const Icon = typeIcons[selectedTechnology.type] ?? Code2
  return <>
    <div className="breadcrumb"><span>Explore</span><span className="crumb-divider">/</span><span>Technology library</span><span className="crumb-tag">12 CONCEPTS</span></div>
    <div className="page-heading library-heading"><div><div className="eyebrow"><span className="accent-dot violet" /> INTERCONNECTED TECHNOLOGY MAP</div><h1>Know your building blocks</h1><p className="heading-subtitle">Understand what each technology does, the problem it solves and what it connects to.</p></div></div>
    <div className="library-toolbar"><label className="library-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search languages, databases, protocols…" /><kbd>⌘ K</kbd>{query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={13} /></button>}</label><div className="filter-pills">{types.slice(0, 6).map((type) => <button key={type} className={libraryType === type ? 'active' : ''} onClick={() => setLibraryType(type)}>{type}</button>)}{types.length > 6 && <label className="more-types">More<ChevronDown size={13} /><select aria-label="More technology types" value={types.slice(0, 6).includes(libraryType) ? '' : libraryType} onChange={(event) => event.target.value && setLibraryType(event.target.value)}><option value="">Select type</option>{types.slice(6).map((type) => <option key={type}>{type}</option>)}</select></label>}</div></div>
    <div className="library-layout"><section className="technology-grid">{filtered.length ? filtered.map((technology) => {
      const TechIcon = typeIcons[technology.type] ?? Code2
      return <button key={technology.name} className={`technology-card${selectedTechnology.name === technology.name ? ' selected' : ''}`} onClick={() => setSelectedTechnology(technology)}><span className="technology-icon"><TechIcon size={17} /></span><span className="technology-meta"><small>{technology.type}</small><strong>{technology.name}</strong></span><p>{technology.why}</p><span className="technology-related-count">{technology.related.length} connections <ArrowRight size={12} /></span></button>
    }) : <div className="no-results"><Search size={18} /><strong>No matching technologies</strong><p>Try a different word or clear the current filters.</p><button className="text-button" onClick={() => { setQuery(''); setLibraryType('All') }}>Clear filters</button></div>}</section>
      <aside className="technology-inspector"><div className="tech-inspector-top"><span className="technology-icon large"><Icon size={19} /></span><button className="icon-button" onClick={() => setSelectedTechnology(catalog.technologies[0])} title="Reset selected technology"><RotateCcw size={14} /></button></div><span className="section-kicker">{selectedTechnology.type.toUpperCase()}</span><h2>{selectedTechnology.name}</h2><p className="tech-why">{selectedTechnology.why}</p><div className="tech-inspector-section"><span className="section-kicker">WHERE IT SHOWS UP</span><p>{selectedTechnology.used}</p></div><div className="pros-cons"><div><span className="pro-label"><Check size={12} /> STRENGTHS</span><p>{selectedTechnology.pros}</p></div><div><span className="con-label"><CircleHelp size={12} /> TRADEOFFS</span><p>{selectedTechnology.cons}</p></div></div><div className="tech-inspector-section"><span className="section-kicker">ALTERNATIVES</span><p>{selectedTechnology.alternatives}</p></div><div className="related-section"><span className="section-kicker">CONNECTED IDEAS</span><div className="related-chips">{selectedTechnology.related.map((name) => { const related = catalog.technologies.find((technology) => technology.name === name); return <button key={name} onClick={() => related && setSelectedTechnology(related)}>{name}<ArrowRight size={11} /></button> })}</div></div><div className="inspector-footer"><span><GitBranch size={12} /> Connections open another concept</span><span>{catalog.technologies.length} concepts mapped</span></div></aside></div>
  </>
}

export default function AppWithFlowProvider() {
  return <ReactFlowProvider><App /></ReactFlowProvider>
}
