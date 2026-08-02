import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Hexagon,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAppDispatch, useAppSelector } from "~/store"
import { logout } from "~/store/auth-slice"
import { toggleSidebar } from "~/store/ui-slice"
import { Button } from "../ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"

type NavigationItem = {
  label: string
  icon: typeof LayoutDashboard
  active?: boolean
  expandable?: boolean
}

const navigation: NavigationItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  ]

export function Sidebar() {
  const [popoverOpen, setPopoverOpen] = useState(false)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed)

  const handleLogout = () => {
    dispatch(logout())
    navigate("/login")
  }

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "AU"

  return (
    <aside
      className={`sticky top-0 hidden h-svh flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out lg:flex overflow-y-auto ${
        sidebarCollapsed ? "w-[88px] px-3 py-6" : "w-[306px] px-7 py-8"
      }`}
    >
      {/* Sidebar Header with Brand & Collapse Toggle */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 text-sm font-bold tracking-tight text-sidebar-foreground overflow-hidden"
          title="ABC Insurance"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl  ">
            <Hexagon className="size-5" />
          </span>
          {!sidebarCollapsed && (
            <span className="truncate flex items-center gap-1.5">
              ABC Insurance
            </span>
          )}
        </Link>

        {/* Toggle Collapse Desktop Button */}
        <button
          onClick={() => dispatch(toggleSidebar())}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-6 shrink-0 place-items-center rounded-lg  bg-sidebar text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition cursor-pointer"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </button>
      </div>

      {/* Navigation Items */}
      <nav className="mt-8 space-y-2 flex-1">
        {navigation.map(({ label, icon: Icon, active, expandable }) => (
          <button
            key={label}
            title={sidebarCollapsed ? label : undefined}
            className={`flex h-11 w-full items-center rounded-xl text-sm font-semibold transition-all ${
              sidebarCollapsed ? "justify-center px-0" : "gap-3.5 px-3 text-left"
            } ${
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm font-bold"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <Icon className="size-5 shrink-0" strokeWidth={2} />
            {!sidebarCollapsed && (
              <>
                <span className="flex-1 truncate">{label}</span>
                {expandable && <ChevronRight className="size-4 shrink-0" />}
              </>
            )}
          </button>
        ))}
      </nav>

      {/* User Profile & Logout */}
      <div className="pt-4 flex flex-col gap-3">
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger
            className={`flex w-full items-center rounded-xl p-2 text-left transition-colors hover:bg-sidebar-accent cursor-pointer ${
              sidebarCollapsed ? "justify-center" : "gap-3"
            }`}
            title={sidebarCollapsed ? `${user?.name} (${user?.role})` : undefined}
          >
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold border border-sidebar-border">
              {initials}
            </div>
            {!sidebarCollapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-sidebar-foreground">
                    {user?.name}
                  </p>
                  <p className="truncate text-xs capitalize text-muted-foreground font-medium">
                    {user?.role}
                  </p>
                </div>
                {popoverOpen ? (
                  <ChevronUp className="size-4 shrink-0 text-muted-foreground transition-transform" />
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform" />
                )}
              </>
            )}
          </PopoverTrigger>
          <PopoverContent
            side={sidebarCollapsed ? "right" : "top"}
            align={sidebarCollapsed ? "start" : "center"}
            sideOffset={10}
            className="w-60 p-3 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl z-50"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold border border-sidebar-border">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-popover-foreground">
                  {user?.name}
                </p>
                <p className="truncate text-xs capitalize text-muted-foreground font-medium">
                  {user?.role}
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Button
                variant="outline"
                onClick={handleLogout}
                className="flex h-9 w-full items-center justify-start gap-2 rounded-lg border border-border bg-transparent text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer px-3"
              >
                <LogOut className="size-4 shrink-0" />
                <span>Logout</span>
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  )
}

export function MobileNavigationButton() {
  const dispatch = useAppDispatch()
  return (
    <button
      onClick={() => dispatch(toggleSidebar())}
      className="grid size-9 place-items-center rounded-lg border bg-white text-slate-600 lg:hidden"
      aria-label="Open navigation"
    >
      <Menu className="size-5" />
    </button>
  )
}
