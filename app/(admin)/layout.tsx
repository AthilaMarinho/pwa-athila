import { AppShell } from '@/components/sm/app-shell'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="admin">{children}</AppShell>
}
