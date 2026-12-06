import type { AppNotification, Company, DeliveryRoute, Driver, Incident, Order, User } from './types'

const today = () => new Date().toISOString()

export const seedCompanies: Company[] = [
  {
    id: 'CMP-01',
    name: 'Mercado Central',
    cnpj: '12.345.678/0001-90',
    segment: 'Supermercado',
    address: 'Av. Santos Dumont, 1200 — Aldeota',
    verificationCode: 'SMART-EMP',
  },
]

export const seedDrivers: Driver[] = [
  { id: 1, name: 'Carlos Mendes', initials: 'CM', email: 'entregador@smartmarket.com', phone: '(85) 99123-4567', vehicle: 'Motocicleta', plate: 'PNZ-4A21', capacity: 25, status: 'Em rota', employmentType: 'company', cnhVerified: true, location: 'Aldeota', rating: 4.9 },
  { id: 2, name: 'Pedro Lima', initials: 'PL', email: 'pedro@smartmarket.com', phone: '(85) 99234-5678', vehicle: 'Carro', plate: 'OSL-8B90', capacity: 100, status: 'Disponível', employmentType: 'company', cnhVerified: true, location: 'Mercado Central', rating: 4.7 },
  { id: 3, name: 'Mariana Rocha', initials: 'MR', email: 'mariana@smartmarket.com', phone: '(85) 99345-6789', vehicle: 'Utilitário', plate: 'QTX-2C14', capacity: 300, status: 'Disponível', employmentType: 'autonomous', cnhVerified: true, location: 'Mercado Central', rating: 4.8 },
  { id: 4, name: 'Thiago Alves', initials: 'TA', email: 'thiago@smartmarket.com', phone: '(85) 99456-7890', vehicle: 'Motocicleta', plate: 'RBC-3D45', capacity: 25, status: 'Pausado', employmentType: 'autonomous', cnhVerified: false, location: 'Benfica', rating: 4.5 },
  { id: 5, name: 'Rafael Costa', initials: 'RC', email: 'rafael@smartmarket.com', phone: '(85) 99567-8901', vehicle: 'Carro', plate: 'SDE-5F67', capacity: 100, status: 'Offline', employmentType: 'company', cnhVerified: true, location: '—', rating: 4.6 },
]

const base = { companyId: 'CMP-01', companyName: 'Mercado Central' }

export const seedOrders: Order[] = [
  { ...base, id: 'PED-1001', customer: 'Maria Oliveira', customerPhone: '(85) 99812-3456', address: 'Rua Silva Paulet, 450', neighborhood: 'Aldeota', status: 'Pronto para envio', priority: 'Alta', productType: 'Refrigerado', weight: 12, value: 186.4, window: '10:00 - 11:00', createdAt: today() },
  { ...base, id: 'PED-1002', customer: 'João Santos', customerPhone: '(85) 99700-1020', address: 'Av. Beira Mar, 2100', neighborhood: 'Meireles', status: 'Pendente', priority: 'Normal', productType: 'Comum', weight: 8, value: 94.9, window: '12:00 - 14:00', createdAt: today() },
  { ...base, id: 'PED-1003', customer: 'Ana Costa', customerPhone: '(85) 99745-1122', address: 'Rua Ana Bilhar, 801', neighborhood: 'Varjota', status: 'Pronto para envio', priority: 'Alta', productType: 'Congelado', weight: 15, value: 241.0, window: '10:00 - 11:00', createdAt: today() },
  { ...base, id: 'PED-1004', customer: 'Lucas Ferreira', customerPhone: '(85) 99601-8899', address: 'Av. Engenheiro Santana Jr., 3000', neighborhood: 'Cocó', status: 'Em rota', priority: 'Normal', productType: 'Comum', weight: 9, value: 132.5, window: '09:00 - 11:00', createdAt: today(), driverId: 1, routeId: 'ROTA-01' },
  { ...base, id: 'PED-1005', customer: 'Beatriz Almeida', customerPhone: '(85) 99555-4433', address: 'Rua Tibúrcio Cavalcante, 1500', neighborhood: 'Dionísio Torres', status: 'Pronto para envio', priority: 'Normal', productType: 'Refrigerado', weight: 6, value: 78.2, window: '11:00 - 12:00', createdAt: today() },
  { ...base, id: 'PED-1006', customer: 'Rafael Souza', customerPhone: '(85) 99444-2211', address: 'Av. Santos Dumont, 5000', neighborhood: 'Papicu', status: 'Entregue', priority: 'Normal', productType: 'Comum', weight: 11, value: 156.0, window: '08:00 - 09:00', createdAt: today(), driverId: 1, routeId: 'ROTA-01', deliveredAt: today() },
]

export const seedRoutes: DeliveryRoute[] = [
  { id: 'ROTA-01', name: 'Rota Papicu / Cocó', driverId: 1, orderIds: ['PED-1006', 'PED-1004'], status: 'Em rota', optimized: true, distanceKm: 14.2, etaMin: 41, progress: 0.55, createdAt: today() },
]

export const seedIncidents: Incident[] = [
  { id: 'INC-101', orderId: 'PED-1002', driverId: 1, type: 'Cliente ausente', status: 'Resolvida', note: 'Reagendado para 12:00 - 14:00', time: '09:42', createdAt: today() },
]

export const seedNotifications: AppNotification[] = [
  { id: 'N1', title: 'Rota ROTA-01 iniciada por Carlos Mendes', meta: 'Há 12 minutos • 2 paradas programadas', tone: 'neutral', unread: true, createdAt: today() },
  { id: 'N2', title: 'PED-1003 com produto congelado', meta: 'Janela 10:00 - 11:00 • Priorizar despacho', tone: 'warning', unread: true, createdAt: today() },
  { id: 'N3', title: 'Atraso identificado em PED-1004', meta: 'Trânsito intenso na Av. Santos Dumont', tone: 'danger', unread: true, createdAt: today() },
]

export const seedUsers: User[] = [
  { email: 'admin@smartmarket.com', password: '123456', name: 'Administrador', phone: '(85) 99900-0000', role: 'admin', store: 'Mercado Central' },
  { email: 'entregador@smartmarket.com', password: '123456', name: 'Carlos Mendes', phone: '(85) 99123-4567', role: 'delivery', driverId: 1 },
  { email: 'empresa@smartmarket.com', password: '123456', name: 'Mercado Central', phone: '(85) 3333-1000', role: 'company', companyId: 'CMP-01' },
]

export const hourlyBase = [
  { label: '08h', today: 3, week: 21 },
  { label: '10h', today: 7, week: 44 },
  { label: '12h', today: 5, week: 38 },
  { label: '14h', today: 4, week: 29 },
  { label: '16h', today: 6, week: 41 },
]
