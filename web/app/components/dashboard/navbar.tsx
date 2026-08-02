import { Search } from "lucide-react"
import { MobileNavigationButton } from "./sidebar"
import { useAppDispatch, useAppSelector } from "../../store"
import { setSearch } from "../../store/grid-slice"

export function Navbar({ greeting }: { greeting?: string }) {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const { search } = useAppSelector((state) => state.grid)

  const displayName =  `Hello, ${user?.name || "User"}`

  return (
    <header className="flex h-[94px] items-center justify-between px-5 sm:px-8 lg:px-10">
      <div className="flex items-center gap-3">
        <MobileNavigationButton />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {displayName} <span aria-hidden>👋</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        

        {/* Global Search input */}
        <label className="hidden h-10 w-[220px] items-center gap-2 rounded-xl bg-background px-3 text-muted-foreground shadow-xs border border-input sm:flex focus-within:border-ring focus-within:ring-2 focus-within:ring-ring transition">
          <Search className="size-4 text-muted-foreground" />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground font-medium text-foreground"
            placeholder="Search claims..."
            aria-label="Search claims"
            value={search}
            onChange={(e) => dispatch(setSearch(e.target.value))}
          />
        </label>
      </div>
    </header>
  )
}
