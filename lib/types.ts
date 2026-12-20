export type Role = 'admin' | 'delivery' | 'company'

export type OrderStatus =
  | 'Pendente'
  | 'Pronto para envio'
  | 'Em rota'
  | 'Entregue'
  | 'Com ocorrência'
  | 'Cancelado'

export type ProductType = 'Comum' | 'Refrigerado' | 'Congelado'
export type Priority = 'Alta' | 'Normal'

export interface Order {
  id: string
  customer: string
  customerPhone: string
  address: string
  neighborhood: string
  status: OrderStatus
  priority: Priority
  productType: ProductType
  weight: number
  value: number
  window: string
  companyId: string
  companyName: string
  driverId?: number
  routeId?: string
  notes?: string
  createdAt: string
  deliveredAt?: string
  paymentStatus?: 'Pendente' | 'Pago' | 'Na entrega'
  paymentMethod?: string
  proofCode?: string
  lat?: number
  lng?: number
  trackingToken?: string
}

export type DriverStatus = 'Disponível' | 'Em rota' | 'Pausado' | 'Offline'
export type Vehicle = 'Motocicleta' | 'Carro' | 'Utilitário'

export interface Driver {
  id: number
  name: string
  initials: string
  email: string
  phone: string
  vehicle: Vehicle
  plate: string
  capacity: number
  status: DriverStatus
  employmentType: 'autonomous' | 'company'
  cnhVerified: boolean
  location: string
  rating: number
  lat?: number
  lng?: number
  lastLocationAt?: string
}

export type RouteStatus = 'Planejada' | 'Em rota' | 'Concluída'

export interface DeliveryRoute {
  id: string
  name: string
  driverId: number
  orderIds: string[]
  status: RouteStatus
  optimized: boolean
  distanceKm: number
  etaMin: number
  progress: number
  createdAt: string
}

export type IncidentType =
  | 'Atraso no trânsito'
  | 'Problema mecânico'
  | 'Acidente'
  | 'Cliente ausente'
  | 'Endereço não localizado'
  | 'Produto avariado'

export interface Incident {
  id: string
  orderId: string
  driverId: number
  type: IncidentType
  status: 'Aberta' | 'Resolvida'
  note: string
  time: string
  createdAt: string
}

export type Tone = 'neutral' | 'warning' | 'danger' | 'success'

export interface AppNotification {
  id: string
  title: string
  meta: string
  tone: Tone
  unread: boolean
  createdAt: string
  role?: Role
}

export interface Company {
  id: string
  name: string
  cnpj: string
  segment: string
  address: string
  verificationCode: string
  pixKey?: string
}

export interface User {
  email: string
  password: string
  name: string
  phone: string
  role: Role
  companyId?: string
  driverId?: number
  store?: string
}

export interface Session {
  email: string
  name: string
  role: Role
  companyId?: string
  driverId?: number
}
