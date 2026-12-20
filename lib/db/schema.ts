import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Estrutura do banco de dados do SmartMarket (pwa-athila).
 *
 * Banco: SQLite/libSQL (arquivo local em desenvolvimento, Turso em produção).
 * Convenções:
 * - IDs de negócio em texto (CMP-01, PED-1001, ROTA-01), como a UI já usa;
 *   entregadores mantêm ID inteiro.
 * - Valores monetários em centavos inteiros (value_cents) para evitar
 *   erros de ponto flutuante; a API converte para reais.
 * - Datas/horas em ISO 8601 (texto), geradas pela aplicação.
 * - Status e tipos são enums de texto com os mesmos valores em português
 *   que a interface exibe.
 */

const createdAt = () => text('created_at').notNull().$defaultFn(() => new Date().toISOString())
const updatedAt = () =>
  text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString())
    .$onUpdateFn(() => new Date().toISOString())

export const companies = sqliteTable(
  'companies',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    cnpj: text('cnpj').notNull().default(''),
    segment: text('segment').notNull().default('Supermercado'),
    address: text('address').notNull().default(''),
    verificationCode: text('verification_code').notNull(),
    pixKey: text('pix_key'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('companies_cnpj_unique').on(t.cnpj),
    uniqueIndex('companies_verification_code_unique').on(t.verificationCode),
  ],
)

export const drivers = sqliteTable(
  'drivers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    initials: text('initials').notNull().default(''),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    vehicle: text('vehicle', { enum: ['Motocicleta', 'Carro', 'Utilitário'] })
      .notNull()
      .default('Motocicleta'),
    plate: text('plate').notNull().default(''),
    capacityKg: real('capacity_kg').notNull().default(25),
    status: text('status', { enum: ['Disponível', 'Em rota', 'Pausado', 'Offline'] })
      .notNull()
      .default('Disponível'),
    employmentType: text('employment_type', { enum: ['autonomous', 'company'] })
      .notNull()
      .default('autonomous'),
    companyId: text('company_id').references(() => companies.id, { onDelete: 'set null' }),
    cnhVerified: integer('cnh_verified', { mode: 'boolean' }).notNull().default(false),
    cnhNumber: text('cnh_number'),
    locationLabel: text('location_label').notNull().default('Mercado Central'),
    currentLat: real('current_lat'),
    currentLng: real('current_lng'),
    lastLocationAt: text('last_location_at'),
    rating: real('rating').notNull().default(5),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('drivers_email_unique').on(t.email),
    index('drivers_status_idx').on(t.status),
    index('drivers_company_idx').on(t.companyId),
  ],
)

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull().default(''),
    role: text('role', { enum: ['admin', 'delivery', 'company'] }).notNull(),
    companyId: text('company_id').references(() => companies.id, { onDelete: 'set null' }),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    store: text('store'),
    emailVerifiedAt: text('email_verified_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('users_email_unique').on(t.email),
    uniqueIndex('users_driver_unique').on(t.driverId),
    index('users_role_idx').on(t.role),
    index('users_company_idx').on(t.companyId),
  ],
)

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: text('expires_at').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('sessions_token_hash_unique').on(t.tokenHash), index('sessions_user_idx').on(t.userId)],
)

export const customers = sqliteTable(
  'customers',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    phone: text('phone').notNull().default(''),
    address: text('address').notNull().default(''),
    neighborhood: text('neighborhood').notNull().default(''),
    city: text('city'),
    state: text('state'),
    zipCode: text('zip_code'),
    lat: real('lat'),
    lng: real('lng'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('customers_company_idx').on(t.companyId),
    index('customers_phone_idx').on(t.phone),
  ],
)

export const routes = sqliteTable(
  'routes',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    driverId: integer('driver_id')
      .notNull()
      .references(() => drivers.id, { onDelete: 'restrict' }),
    status: text('status', { enum: ['Planejada', 'Em rota', 'Concluída', 'Cancelada'] })
      .notNull()
      .default('Planejada'),
    optimized: integer('optimized', { mode: 'boolean' }).notNull().default(false),
    distanceKm: real('distance_km').notNull().default(0),
    etaMin: integer('eta_min').notNull().default(0),
    progress: real('progress').notNull().default(0),
    startedAt: text('started_at'),
    completedAt: text('completed_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('routes_driver_idx').on(t.driverId), index('routes_status_idx').on(t.status)],
)

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    customerId: text('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    routeId: text('route_id').references(() => routes.id, { onDelete: 'set null' }),
    // Snapshot do cliente/endereço no momento do pedido (histórico fiel,
    // mesmo se o cadastro do cliente mudar depois).
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull().default(''),
    address: text('address').notNull().default(''),
    neighborhood: text('neighborhood').notNull().default(''),
    status: text('status', {
      enum: ['Pendente', 'Pronto para envio', 'Em rota', 'Entregue', 'Com ocorrência', 'Cancelado'],
    })
      .notNull()
      .default('Pendente'),
    priority: text('priority', { enum: ['Alta', 'Normal'] }).notNull().default('Normal'),
    productType: text('product_type', { enum: ['Comum', 'Refrigerado', 'Congelado'] })
      .notNull()
      .default('Comum'),
    weightKg: real('weight_kg').notNull().default(0),
    valueCents: integer('value_cents').notNull().default(0),
    deliveryWindow: text('delivery_window').notNull().default(''),
    notes: text('notes'),
    deliveredAt: text('delivered_at'),
    paymentStatus: text('payment_status', { enum: ['Pendente', 'Pago', 'Na entrega'] })
      .notNull()
      .default('Pendente'),
    paymentMethod: text('payment_method'),
    proofCode: text('proof_code'),
    lat: real('lat'),
    lng: real('lng'),
    trackingToken: text('tracking_token'),
    cancelledAt: text('cancelled_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('orders_company_idx').on(t.companyId),
    index('orders_driver_idx').on(t.driverId),
    index('orders_route_idx').on(t.routeId),
    index('orders_status_idx').on(t.status),
    index('orders_created_idx').on(t.createdAt),
  ],
)

export const routeStops = sqliteTable(
  'route_stops',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    routeId: text('route_id')
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    sequence: integer('sequence').notNull(),
    status: text('status', { enum: ['Pendente', 'Entregue', 'Com ocorrência'] })
      .notNull()
      .default('Pendente'),
    completedAt: text('completed_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('route_stops_order_unique').on(t.orderId),
    index('route_stops_route_idx').on(t.routeId, t.sequence),
  ],
)

export const incidents = sqliteTable(
  'incidents',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    driverId: integer('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    type: text('type', {
      enum: [
        'Atraso no trânsito',
        'Problema mecânico',
        'Acidente',
        'Cliente ausente',
        'Endereço não localizado',
        'Produto avariado',
      ],
    }).notNull(),
    status: text('status', { enum: ['Aberta', 'Resolvida'] }).notNull().default('Aberta'),
    note: text('note').notNull().default(''),
    resolvedAt: text('resolved_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('incidents_order_idx').on(t.orderId),
    index('incidents_driver_idx').on(t.driverId),
    index('incidents_status_idx').on(t.status),
  ],
)

export const notifications = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['admin', 'delivery', 'company'] }),
    title: text('title').notNull(),
    meta: text('meta').notNull().default(''),
    tone: text('tone', { enum: ['neutral', 'warning', 'danger', 'success'] })
      .notNull()
      .default('neutral'),
    readAt: text('read_at'),
    createdAt: createdAt(),
  },
  (t) => [
    index('notifications_user_idx').on(t.userId),
    index('notifications_role_idx').on(t.role),
    index('notifications_created_idx').on(t.createdAt),
  ],
)

export const orderStatusHistory = sqliteTable(
  'order_status_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    actorUserId: text('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('order_status_history_order_idx').on(t.orderId, t.createdAt)],
)

export const driverLocations = sqliteTable(
  'driver_locations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    driverId: integer('driver_id')
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    lat: real('lat').notNull(),
    lng: real('lng').notNull(),
    label: text('label'),
    accuracy: real('accuracy'),
    recordedAt: text('recorded_at').notNull().$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('driver_locations_driver_idx').on(t.driverId, t.recordedAt)],
)

/** Sequências de códigos de negócio (ex.: próximo número de pedido PED-xxxx). */
export const counters = sqliteTable('counters', {
  name: text('name').primaryKey(),
  value: integer('value').notNull().default(0),
})

export type CompanyRow = typeof companies.$inferSelect
export type UserRow = typeof users.$inferSelect
export type DriverRow = typeof drivers.$inferSelect
export type CustomerRow = typeof customers.$inferSelect
export type OrderRow = typeof orders.$inferSelect
export type RouteRow = typeof routes.$inferSelect
export type RouteStopRow = typeof routeStops.$inferSelect
export type IncidentRow = typeof incidents.$inferSelect
export type NotificationRow = typeof notifications.$inferSelect

/** Códigos de verificação enviados por e-mail (confirmação e senha). */
export const authCodes = sqliteTable(
  'auth_codes',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    purpose: text('purpose', { enum: ['verify-email', 'reset-password'] }).notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: text('expires_at').notNull(),
    attempts: integer('attempts').notNull().default(0),
    consumedAt: text('consumed_at'),
    createdAt: createdAt(),
  },
  (t) => [index('auth_codes_email_idx').on(t.email, t.purpose, t.createdAt)],
)

/** Assinaturas de notificação push (Web Push) por usuário/dispositivo. */
export const pushSubscriptions = sqliteTable(
  'push_subscriptions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('push_subscriptions_endpoint_unique').on(t.endpoint)],
)
