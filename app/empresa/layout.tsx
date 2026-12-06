import { AppShell } from '@/components/sm/app-shell'

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="company">{children}</AppShell>
}
