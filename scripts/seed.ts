import { randomUUID } from 'node:crypto'

import { eq } from 'drizzle-orm'

import { db } from '../lib/db/client'
import { hashPassword } from '../lib/db/password'
import {
  companies,
  counters,
  customers,
  drivers,
  incidents,
  notifications,
  orders,
  orderStatusHistory,
  routes,
  routeStops,
  users,
} from '../lib/db/schema'
import {
  seedCompanies,
  seedDrivers,
  seedIncidents,
  seedNotifications,
  seedOrders,
  seedRoutes,
  seedUsers,
} from '../lib/seed'

/**
 * Popula o banco com os dados de demonstração (os mesmos que a UI usava
 * em memória). Idempotente: rodar de novo não duplica registros.
 */
async function main() {
  for (const c of seedCompanies) {
    await db
      .insert(companies)
      .values({
        id: c.id,
        name: c.name,
        cnpj: c.cnpj,
        segment: c.segment,
        address: c.address,
        verificationCode: c.verificationCode,
      })
      .onConflictDoNothing()
  }

  for (const d of seedDrivers) {
    await db
      .insert(drivers)
      .values({
        id: d.id,
        name: d.name,
        initials: d.initials,
        email: d.email,
        phone: d.phone,
        vehicle: d.vehicle,
        plate: d.plate,
        capacityKg: d.capacity,
        status: d.status,
        employmentType: d.employmentType,
        companyId: d.employmentType === 'company' ? 'CMP-01' : null,
        cnhVerified: d.cnhVerified,
        locationLabel: d.location,
        rating: d.rating,
      })
      .onConflictDoNothing()
  }

  // Clientes derivados dos pedidos demo (um por telefone).
  const customerIdByPhone = new Map<string, string>()
  for (const o of seedOrders) {
    if (customerIdByPhone.has(o.customerPhone)) continue
    const [existing] = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, o.customerPhone))
      .limit(1)
    if (existing) {
      customerIdByPhone.set(o.customerPhone, existing.id)
      continue
    }
    const id = randomUUID()
    await db.insert(customers).values({
      id,
      companyId: o.companyId,
      name: o.customer,
      phone: o.customerPhone,
      address: o.address,
      neighborhood: o.neighborhood,
    })
    customerIdByPhone.set(o.customerPhone, id)
  }

  for (const r of seedRoutes) {
    await db
      .insert(routes)
      .values({
        id: r.id,
        name: r.name,
        driverId: r.driverId,
        status: r.status,
        optimized: r.optimized,
        distanceKm: r.distanceKm,
        etaMin: r.etaMin,
        progress: r.progress,
        createdAt: r.createdAt,
        startedAt: r.status === 'Em rota' ? r.createdAt : null,
      })
      .onConflictDoNothing()
  }

  for (const o of seedOrders) {
    await db
      .insert(orders)
      .values({
        id: o.id,
        companyId: o.companyId,
        customerId: customerIdByPhone.get(o.customerPhone) ?? null,
        driverId: o.driverId ?? null,
        routeId: o.routeId ?? null,
        customerName: o.customer,
        customerPhone: o.customerPhone,
        address: o.address,
        neighborhood: o.neighborhood,
        status: o.status,
        priority: o.priority,
        productType: o.productType,
        weightKg: o.weight,
        valueCents: Math.round(o.value * 100),
        deliveryWindow: o.window,
        notes: o.notes ?? null,
        createdAt: o.createdAt,
        deliveredAt: o.deliveredAt ?? null,
      })
      .onConflictDoNothing()
    const [history] = await db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, o.id))
      .limit(1)
    if (!history) {
      await db
        .insert(orderStatusHistory)
        .values({ orderId: o.id, fromStatus: null, toStatus: o.status })
    }
  }

  for (const r of seedRoutes) {
    for (const [index, orderId] of r.orderIds.entries()) {
      const order = seedOrders.find((o) => o.id === orderId)
      await db
        .insert(routeStops)
        .values({
          routeId: r.id,
          orderId,
          sequence: index + 1,
          status: order?.status === 'Entregue' ? 'Entregue' : 'Pendente',
          completedAt: order?.deliveredAt ?? null,
        })
        .onConflictDoNothing()
    }
  }

  for (const i of seedIncidents) {
    await db
      .insert(incidents)
      .values({
        id: i.id,
        orderId: i.orderId,
        driverId: i.driverId,
        type: i.type,
        status: i.status,
        note: i.note,
        createdAt: i.createdAt,
        resolvedAt: i.status === 'Resolvida' ? i.createdAt : null,
      })
      .onConflictDoNothing()
  }

  for (const n of seedNotifications) {
    await db
      .insert(notifications)
      .values({
        id: n.id,
        title: n.title,
        meta: n.meta,
        tone: n.tone,
        role: n.role ?? null,
        readAt: n.unread ? null : n.createdAt,
        createdAt: n.createdAt,
      })
      .onConflictDoNothing()
  }

  for (const u of seedUsers) {
    await db
      .insert(users)
      .values({
        id: randomUUID(),
        email: u.email.toLowerCase(),
        passwordHash: hashPassword(u.password),
        name: u.name,
        phone: u.phone,
        role: u.role,
        companyId: u.companyId ?? null,
        driverId: u.driverId ?? null,
        store: u.store ?? null,
      })
      .onConflictDoNothing()
  }

  const maxOrder = seedOrders.reduce((max, o) => Math.max(max, Number(o.id.replace('PED-', ''))), 1000)
  await db
    .insert(counters)
    .values({ name: 'order', value: maxOrder })
    .onConflictDoNothing()

  const counts = {
    empresas: (await db.select().from(companies)).length,
    entregadores: (await db.select().from(drivers)).length,
    clientes: (await db.select().from(customers)).length,
    pedidos: (await db.select().from(orders)).length,
    rotas: (await db.select().from(routes)).length,
    paradas: (await db.select().from(routeStops)).length,
    ocorrencias: (await db.select().from(incidents)).length,
    notificacoes: (await db.select().from(notifications)).length,
    usuarios: (await db.select().from(users)).length,
  }
  console.log('Seed concluído:', counts)
}

main().catch((error) => {
  console.error('Falha no seed:', error)
  process.exit(1)
})
