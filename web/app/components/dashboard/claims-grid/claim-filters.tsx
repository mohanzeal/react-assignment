import { useEffect, useState } from "react"
import { FilterX, RefreshCw, Search } from "lucide-react"
import { useAppDispatch, useAppSelector } from "~/store"
import {
  setPageSize,
  setSearch,
  setStatusFilter,
  resetFilters,
} from "~/store/grid-slice"

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: "New", value: "New" },
  { label: "In review", value: "In review" },
  { label: "Pending", value: "Pending" },
  { label: "Approved", value: "Approved" },
  { label: "Closed", value: "Closed" },
]

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

export function ClaimFilters({
  totalRecords,
  isFetching,
}: {
  totalRecords?: number
  isFetching?: boolean
}) {
  const dispatch = useAppDispatch()
  const { search, statusFilter, pageSize } = useAppSelector((state) => state.grid)
  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        dispatch(setSearch(searchInput))
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, search, dispatch])

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100 mb-5">
      <div className="flex flex-1 flex-wrap items-center gap-3 min-w-[280px]">
        {/* Search input */}
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search claim #, claimant, or policy..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchInput && (
            <button
              onClick={() => {
                setSearchInput("")
                dispatch(setSearch(""))
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>

        {/* Reset Filters */}
        {(search || statusFilter) && (
          <button
            onClick={() => {
              setSearchInput("")
              dispatch(resetFilters())
            }}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition"
          >
            <FilterX className="size-3.5" />
            Reset
          </button>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Total Records Counter */}
        {typeof totalRecords === "number" && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            {isFetching && <RefreshCw className="size-3.5 animate-spin text-indigo-600" />}
            <span>
              Showing <strong className="text-slate-800 font-semibold">{totalRecords.toLocaleString()}</strong> claims
            </span>
          </div>
        )}

        {/* Page Size Selector */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => dispatch(setPageSize(Number(e.target.value)))}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
