import { ShieldCheck } from "lucide-react"
import { Link, Outlet, useLocation } from "react-router"

export default function ClientLayout() {
  const { pathname } = useLocation()
  const isDashboard = pathname.startsWith("/dashboard")

  if (isDashboard) return <Outlet />

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 font-semibold tracking-tight"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </span>
            ABC Insurance
          </Link>
          
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
