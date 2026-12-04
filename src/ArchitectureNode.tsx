import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Activity, Boxes, Cloud, Code2, Database, Gamepad2, Globe, HardDrive, KeyRound, Layers3, Radio, Server, ShoppingBag, UserRound, Users, Zap } from 'lucide-react'

const iconMap = {
  user: UserRound,
  client: Globe,
  edge: Cloud,
  frontend: Code2,
  api: Server,
  auth: KeyRound,
  service: Layers3,
  database: Database,
  queue: Activity,
  cache: Zap,
  storage: HardDrive,
  network: Radio,
  game: Gamepad2,
  commerce: ShoppingBag,
  social: Users,
  builder: Boxes,
} as const

export type AtlasNodeData = {
  label: string
  kind: keyof typeof iconMap
  description?: string
  failed?: boolean
  custom?: boolean
}

export function ArchitectureNode({ data, selected }: NodeProps & { data: AtlasNodeData }) {
  const Icon = iconMap[data.kind] ?? Boxes
  return (
    <div className={`architecture-node kind-${data.kind}${selected ? ' selected' : ''}${data.failed ? ' failed' : ''}${data.custom ? ' custom-node' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <span className="node-icon"><Icon size={17} strokeWidth={1.8} /></span>
      <span className="node-copy"><strong>{data.label}</strong><small>{data.description ?? data.kind}</small></span>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
