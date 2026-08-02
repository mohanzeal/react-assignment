import { useEffect, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { Navbar } from "./navbar"
import { Sidebar } from "./sidebar"
import { useAppDispatch, useAppSelector } from "~/store"
import { rehydrateAuth } from "~/store/auth-slice"

type DashboardContainerProps = { children: ReactNode; greeting?: string }

/** Reusable dashboard shell with collapsable desktop sidebar. */
export function DashboardContainer({
  children,
  greeting,
}: DashboardContainerProps) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { token, initialized } = useAppSelector((state) => state.auth)
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed)

  useEffect(() => {
    dispatch(rehydrateAuth())
  }, [dispatch])

  useEffect(() => {
    if (initialized && !token) {
      navigate("/login", { replace: true })
    }
  }, [initialized, token, navigate])

  if (!initialized || !token) return null

  return (
    <div
      className={`bg-[#B5B7C0]/20  min-h-svh text-foreground transition-all duration-300 ease-in-out lg:grid ${
        sidebarCollapsed
          ? "lg:grid-cols-[88px_minmax(0,1fr)]"
          : "lg:grid-cols-[306px_minmax(0,1fr)]"
      }`}
    >
      <Sidebar />
      <div className="min-w-0 flex flex-col">
        <Navbar greeting={greeting} />
        <main className="mx-auto w-full max-w-[1040px] px-5 py-7 sm:px-8 lg:px-10 lg:py-4 flex-1">
          {children}
        </main>
      </div>
    </div>
  )
}
