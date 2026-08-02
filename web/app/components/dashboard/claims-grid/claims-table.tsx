import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  FileText,
  Filter,
  Lock,
  RefreshCw,
  Search,
  Trash2
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useClaimsQuery } from "~/api/queries"
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover"
import { useAppDispatch, useAppSelector } from "~/store"
import {
  canAssignClaim,
  canDeleteClaim,
  canEditClaim,
} from "~/store/auth-slice"
import {
  setClaimantFilter,
  setClaimNumberFilter,
  setPage,
  setPageSize,
  setPolicyNumberFilter,
  setPriorityFilter,
  setSearch,
  setStatusFilter,
  toggleSort,
  type SortField
} from "~/store/grid-slice"
import {
  openDeleteModal,
  openDocumentModal,
  openEditModal,
  type ClaimRecord,
} from "~/store/ui-slice"
import { ClaimDeleteDialog } from "./claim-delete-dialog"
import { ClaimEditModal } from "./claim-edit-modal"
import { ViewClaimDocumentModal } from "./view-claim-document-modal"

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: "New", value: "New" },
  { label: "In review", value: "In review" },
  { label: "Pending", value: "Pending" },
  { label: "Approved", value: "Approved" },
  { label: "Closed", value: "Closed" },
]

const PRIORITY_OPTIONS = [
  { label: "All Priorities", value: "" },
  { label: "High", value: "High" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
]

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

const columnHelper = createColumnHelper<ClaimRecord>()

function ColumnTextSearchFilter({
  title,
  value,
  onChange,
}: {
  title: string
  value: string
  onChange: (val: string) => void
}) {
  const [inputVal, setInputVal] = useState(value)

  useEffect(() => {
    setInputVal(value)
  }, [value])

  const isFilterActive = Boolean(value)

  return (
    <Popover>
      <PopoverTrigger >
        <div
          title={`Filter by ${title}`}
          className={`flex size-6 items-center justify-center rounded-md border transition cursor-pointer ${
            isFilterActive
              ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
              : "border-input bg-muted/40 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          }`}
        >
          <Filter className="size-3" />
        </div>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-56 p-3 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-popover-foreground border-b border-border pb-1.5">
            <span>Filter {title}</span>
            {isFilterActive && (
              <button
                onClick={() => {
                  setInputVal("")
                  onChange("")
                }}
                className="text-[10px] font-semibold text-destructive hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"

              placeholder={`Search ${title.toLowerCase()}...`}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onChange(inputVal)
                }
              }}
              className="h-8 flex-1 w-10 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              onClick={() => onChange(inputVal)}
              className="h-8 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function getPaginationRange(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages]
  }

  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }

  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages]
}

export function ClaimsTable() {
  const dispatch = useAppDispatch()
  const gridState = useAppSelector((state) => state.grid)
  const currentUser = useAppSelector((state) => state.auth.user)

  // Local state for debounced search input
  const [searchInput, setSearchInput] = useState(gridState.search)

  useEffect(() => {
    setSearchInput(gridState.search)
  }, [gridState.search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== gridState.search) {
        dispatch(setSearch(searchInput))
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, gridState.search, dispatch])

  // Fetch paginated claims data via React Query
  const { data: claimsResponse, isFetching, isLoading, isError, error } =
    useClaimsQuery(gridState)

  const claimsData = useMemo(
    () => claimsResponse?.data || [],
    [claimsResponse?.data]
  )
  const totalCount = claimsResponse?.pagination.total || 0
  const totalPages = claimsResponse?.pagination.totalPages || 1

  // Calculate entry range for footer
  const startRecord = totalCount > 0 ? (gridState.page - 1) * gridState.pageSize + 1 : 0
  const endRecord = Math.min(gridState.page * gridState.pageSize, totalCount)

  // Define TanStack Table Columns
  const columns = useMemo<ColumnDef<ClaimRecord, any>[]>(
    () => [
      columnHelper.accessor("claimNumber", {
        header: "Claim Number",
        cell: (info) => (
          <span className="text-xs font-semibold">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("claimant", {
        header: "Claimant Name",
        cell: (info) => (
          <span className="font-semibold text-foreground">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("policyNumber", {
        header: "Policy Number",
        cell: (info) => (
          <span className="font-mono text-xs text-muted-foreground">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const status = info.getValue()
          let colorClasses = "bg-slate-100 text-slate-700 border-slate-200"
          if (status === "Approved") {
            colorClasses = "bg-[#16C098]/15 text-[#008767] border-[#00B087]/50"
          } else if (status === "In review") {
            colorClasses = "bg-[#FFC55C]/20 text-[#B57A00] border-[#FFC55C]/60"
          } else if (status === "Pending") {
            colorClasses = "bg-[#8950FC]/15 text-[#7337EA] border-[#8950FC]/30"
          } else if (status === "New") {
            colorClasses = "bg-[#3699FF]/15 text-[#0062D6] border-[#3699FF]/30"
          } else if (status === "Closed") {
            colorClasses = "bg-[#FFC5C5]/40 text-[#DF0404] border-[#FFC5C5]"
          }
          return (
            <span
              className={`inline-flex items-center justify-center min-w-[76px] rounded-md border px-2.5 py-0.5 text-[11px] font-medium ${colorClasses}`}
            >
              {status}
            </span>
          )
        },
      }),
      columnHelper.accessor("priority", {
        header: "Priority",
        cell: (info) => {
          const priority = info.getValue()
          let badge = "bg-slate-100 text-slate-600"
          if (priority === "High") badge = "bg-rose-100 text-rose-700 font-bold"
          if (priority === "Medium") badge = "bg-amber-100 text-amber-800 font-semibold"
          if (priority === "Low") badge = "bg-slate-100 text-slate-600"
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] ${badge}`}>
              {priority}
            </span>
          )
        },
      }),
      columnHelper.accessor("amount", {
        header: "Amount",
        cell: (info) => (
          <span className="font-semibold text-foreground">
            ${Number(info.getValue()).toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        ),
      }),
      columnHelper.accessor("createdAt", {
        header: "Created Date",
        cell: (info) => (
          <span className="text-xs text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: (info) => {
          const claim = info.row.original
          const userRole = currentUser?.role

          const canEdit = canEditClaim(userRole)
          const canAssign = canAssignClaim(userRole)
          const canDelete = canDeleteClaim(userRole)

          return (
            <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {/* Edit Action */}
              {canEdit && <button
                onClick={() => dispatch(openEditModal(claim))}
                disabled={!canEdit}
                title={canEdit ? "Edit claim details" : "Requires Adjuster or Admin role"}
                className={`flex size-7 items-center justify-center rounded-md border transition ${
                  canEdit
                    ? "border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground cursor-pointer"
                    : "border-border bg-muted/30 text-muted-foreground/40 cursor-not-allowed"
                }`}
              >
                <Edit2 className="size-3" /> 
              </button>}

              {/* View Claim Document Action */}
              <button
                onClick={() => dispatch(openDocumentModal(claim))}
                title="View claim document evidence"
                className="flex size-7 items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground transition cursor-pointer"
              >
                <FileText className="size-3" />
              </button>

              {/* Delete Action */}
              {canDelete && <button
                onClick={() => dispatch(openDeleteModal(claim))}
                disabled={!canDelete}
                title={canDelete ? "Delete claim" : "Requires Admin role"}
                className={`flex size-7 items-center justify-center rounded-md border transition ${
                  canDelete
                    ? "border-input bg-background text-foreground hover:bg-destructive hover:text-destructive-foreground cursor-pointer"
                    : "border-border bg-muted/30 text-muted-foreground/40 cursor-not-allowed"
                }`}
              >
                 <Trash2 className="size-3" />
              </button>}
            </div>
          )
        },
      }),
    ],
    [currentUser?.role, dispatch]
  )

  // React Table Instance
  const table = useReactTable({
    data: claimsData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: totalPages,
  })

  // Virtualizer setup for virtual scrolling container
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const { rows } = table.getRowModel()

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 44,
    overscan: 10,
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0
  const paddingBottom =
    virtualRows.length > 0
      ? rowVirtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end
      : 0

  const paginationRange = getPaginationRange(gridState.page, totalPages)

  return (
    <div className="w-full">
      {/* Main Table Card (Shadcn design system layout) */}
      <div className="rounded-xl bg-card text-card-foreground p-3.5 sm:p-4 shadow-sm border border-border">
        
        {/* Table Top Header: Title, Active Members badge, Search & Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3.5">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-card-foreground tracking-tight">
                All Claims
              </h2>
              {isFetching && (
                <RefreshCw className="size-3.5 animate-spin text-primary" />
              )}
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
              {gridState.statusFilter
                && `${gridState.statusFilter} Claims`
                 }
            </p>
          </div>

          {/* Top Search and Filter Options */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex items-center">
              <Search className="absolute left-3 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by Claim No./Claimant Name/Policy No"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-8.5 w-48 sm:w-80 rounded-lg bg-background border border-input pl-9 pr-7 text-xs text-foreground placeholder:text-muted-foreground outline-none transition focus:ring-2 focus:ring-ring"
              />
              {searchInput && (
                <button
                  onClick={() => {
                    setSearchInput("")
                    dispatch(setSearch(""))
                  }}
                  className="absolute right-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table Content Container */}
        <div
          ref={tableContainerRef}
          className="relative max-h-[580px] overflow-auto scroll-smooth"
        >
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-50 bg-card border-b border-border text-muted-foreground font-normal">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const sortKey = header.id as SortField
                    const isSortable = [
                      "claimNumber",
                      "claimant",
                      "status",
                      "priority",
                      "amount",
                      "createdAt",
                    ].includes(sortKey)

                    const isSorted = gridState.sortBy === sortKey

                    if (header.id === "claimNumber") {
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                        >
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <div
                              onClick={() => dispatch(toggleSort("claimNumber"))}
                              className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                            >
                              Claim Number
                              {isSorted ? (
                                gridState.sortDirection === "asc" ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                              )}
                            </div>

                            <ColumnTextSearchFilter
                              title="Claim Number"
                              value={gridState.claimNumberFilter}
                              onChange={(v) => dispatch(setClaimNumberFilter(v))}
                            />
                          </div>
                        </th>
                      )
                    }

                    if (header.id === "claimant") {
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                        >
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => dispatch(toggleSort("claimant"))}
                              className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                            >
                              Claimant Name
                              {isSorted ? (
                                gridState.sortDirection === "asc" ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                              )}
                            </button>

                            <ColumnTextSearchFilter
                              title="Claimant Name"
                              value={gridState.claimantFilter}
                              onChange={(v) => dispatch(setClaimantFilter(v))}
                            />
                          </div>
                        </th>
                      )
                    }

                    if (header.id === "policyNumber") {
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                        >
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => dispatch(toggleSort("policyNumber"))}
                              className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                            >
                              Policy Number
                              {isSorted ? (
                                gridState.sortDirection === "asc" ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                              )}
                            </button>

                            <ColumnTextSearchFilter
                              title="Policy Number"
                              value={gridState.policyNumberFilter}
                              onChange={(v) => dispatch(setPolicyNumberFilter(v))}
                            />
                          </div>
                        </th>
                      )
                    }

                    if (header.id === "priority") {
                      const isFilterActive = Boolean(gridState.priorityFilter)
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                        >
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => dispatch(toggleSort("priority"))}
                              className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                            >
                              Priority
                              {isSorted ? (
                                gridState.sortDirection === "asc" ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                              )}
                            </button>

                            {/* Popover Overlay for Priority Filter */}
                            <Popover>
                              <PopoverTrigger >
                                <div
                                  title="Filter by priority"
                                  className={`flex size-6 items-center justify-center rounded-md border transition cursor-pointer ${
                                    isFilterActive
                                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                                      : "border-input bg-muted/40 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                  }`}
                                >
                                  <Filter className="size-3" />
                                </div>
                              </PopoverTrigger>

                              <PopoverContent align="start" className="w-48 p-3 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl z-50">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-xs font-bold text-popover-foreground border-b border-border pb-1.5">
                                    <span>Filter Priority</span>
                                    {isFilterActive && (
                                      <button
                                        onClick={() => dispatch(setPriorityFilter(""))}
                                        className="text-[10px] font-semibold text-destructive hover:underline cursor-pointer"
                                      >
                                        Clear
                                      </button>
                                    )}
                                  </div>

                                  <div className="space-y-1 pt-1">
                                    {PRIORITY_OPTIONS.map((opt) => {
                                      const isSelected = gridState.priorityFilter === opt.value
                                      return (
                                        <button
                                          key={opt.value}
                                          onClick={() => dispatch(setPriorityFilter(opt.value))}
                                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                                            isSelected
                                              ? "bg-primary/10 font-bold text-primary"
                                              : "text-popover-foreground hover:bg-accent hover:text-accent-foreground font-medium"
                                          }`}
                                        >
                                          <span>{opt.label}</span>
                                          {isSelected && <span className="text-primary font-bold">✓</span>}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </th>
                      )
                    }

                    if (header.id === "status") {
                      const isFilterActive = Boolean(gridState.statusFilter)
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                        >
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => dispatch(toggleSort("status"))}
                              className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                            >
                              Status
                              {isSorted ? (
                                gridState.sortDirection === "asc" ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                              )}
                            </button>

                            {/* Shadcn Popover Overlay for Status Filter */}
                            <Popover>
                              <PopoverTrigger >
                                <div
                                  title="Filter by status"
                                  className={`flex size-6 items-center justify-center rounded-md border transition cursor-pointer ${
                                    isFilterActive
                                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                                      : "border-input bg-muted/40 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                  }`}
                                >
                                  <Filter className="size-3" />
                                </div>
                              </PopoverTrigger>

                              <PopoverContent align="start" className="w-52 p-3 bg-popover text-popover-foreground border border-border shadow-xl rounded-xl z-50">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-xs font-bold text-popover-foreground border-b border-border pb-1.5">
                                    <span>Filter Status</span>
                                    {isFilterActive && (
                                      <button
                                        onClick={() => dispatch(setStatusFilter(""))}
                                        className="text-[10px] font-semibold text-destructive hover:underline cursor-pointer"
                                      >
                                        Clear
                                      </button>
                                    )}
                                  </div>

                                  <div className="space-y-1 pt-1">
                                    {STATUS_OPTIONS.map((opt) => {
                                      const isSelected = gridState.statusFilter === opt.value
                                      return (
                                        <button
                                          key={opt.value}
                                          onClick={() => dispatch(setStatusFilter(opt.value))}
                                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer ${
                                            isSelected
                                              ? "bg-primary/10 font-bold text-primary"
                                              : "text-popover-foreground hover:bg-accent hover:text-accent-foreground font-medium"
                                          }`}
                                        >
                                          <span>{opt.label}</span>
                                          {isSelected && <span className="text-primary font-bold">✓</span>}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </th>
                      )
                    }

                    if (header.id === "actions") {
                      return (
                        <th
                          key={header.id}
                          className="sticky right-0 top-0 z-30 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap text-right shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.06)]"
                        >
                          Actions
                        </th>
                      )
                    }

                    return (
                      <th
                        key={header.id}
                        className="sticky top-0 z-20 bg-card px-3 py-2.5 select-none font-normal text-muted-foreground whitespace-nowrap"
                      >
                        {isSortable ? (
                          <button
                            onClick={() => dispatch(toggleSort(sortKey))}
                            className="flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground transition whitespace-nowrap cursor-pointer"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {isSorted ? (
                              gridState.sortDirection === "asc" ? (
                                <ArrowUp className="size-3 text-primary shrink-0" />
                              ) : (
                                <ArrowDown className="size-3 text-primary shrink-0" />
                              )
                            ) : (
                              <ArrowUpDown className="size-3 text-muted-foreground/60 hover:text-foreground shrink-0" />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )
                        )}
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={columns.length} className="px-3 py-2.5 whitespace-nowrap">
                      <div className="h-4 w-full rounded bg-muted" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-12 text-center text-destructive bg-destructive/10 whitespace-nowrap"
                  >
                    <p className="font-semibold">Unable to load claims data.</p>
                    <p className="text-xs text-destructive/80 mt-1">
                      {error instanceof Error ? error.message : "Network error"}
                    </p>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-12 text-center text-muted-foreground whitespace-nowrap"
                  >
                    No claims match your search criteria or status filter.
                  </td>
                </tr>
              ) : (
                <>
                  {paddingTop > 0 && (
                    <tr>
                      <td style={{ height: `${paddingTop}px` }} colSpan={columns.length} />
                    </tr>
                  )}
                  {virtualRows.map((virtualRow) => {
                    const row = rows[virtualRow.index]
                    return (
                      <tr
                        key={row.id}
                        className="group hover:bg-muted/50 transition-colors"
                      >
                        {row.getVisibleCells().map((cell) => {
                          const isActions = cell.column.id === "actions"
                          return (
                            <td
                              key={cell.id}
                              className={`px-3 py-2 text-xs font-medium text-foreground whitespace-nowrap ${
                                isActions
                                  ? "sticky right-0 z-10 bg-card group-hover:bg-muted transition-colors text-right shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.06)]"
                                  : ""
                              }`}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                  {paddingBottom > 0 && (
                    <tr>
                      <td style={{ height: `${paddingBottom}px` }} colSpan={columns.length} />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Bottom Footer: Showing claims count, Rows per page, Pagination controls */}
        <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs font-medium text-muted-foreground">
          {/* Left Side Footer Info: Showing 20,000 claims & Rows selector */}
          <div className="flex flex-wrap items-center gap-4">
            <div>
              Showing data <span className="font-semibold text-foreground">{startRecord}</span> to{" "}
              <span className="font-semibold text-foreground">{endRecord}</span> of{" "}
              <span className="font-semibold text-foreground">{totalCount.toLocaleString()}</span> claims
            </div>

            {/* Rows Per Page Option */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>Rows:</span>
              <select
                value={gridState.pageSize}
                onChange={(e) => dispatch(setPageSize(Number(e.target.value)))}
                className="h-7 rounded-md border border-input bg-background px-2 text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size} className="bg-popover text-popover-foreground">
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right Side Pagination Controls (Matching image) */}
          <div className="flex items-center gap-1">
            {/* Previous Button (<) */}
            <button
              onClick={() => dispatch(setPage(gridState.page - 1))}
              disabled={gridState.page <= 1 || isFetching}
              title="Previous Page"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-secondary text-secondary-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ChevronLeft className="size-3.5" />
            </button>

            {/* Page Number Buttons */}
            {paginationRange.map((pageItem, idx) => {
              if (pageItem === "...") {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    className="flex h-7 px-1 items-center justify-center text-xs font-semibold text-muted-foreground"
                  >
                    ...
                  </span>
                )
              }

              const pageNum = pageItem as number
              const isActive = pageNum === gridState.page

              return (
                <button
                  key={pageNum}
                  onClick={() => dispatch(setPage(pageNum))}
                  disabled={isFetching}
                  className={`flex h-7 min-w-[28px] px-2 items-center justify-center rounded-md text-xs transition cursor-pointer ${
                    isActive
                      ? "bg-primary font-bold text-primary-foreground shadow-xs border border-primary"
                      : "bg-secondary font-semibold text-secondary-foreground hover:bg-accent border border-border"
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}

            {/* Next Button (>) */}
            <button
              onClick={() => dispatch(setPage(gridState.page + 1))}
              disabled={gridState.page >= totalPages || isFetching}
              title="Next Page"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-secondary text-secondary-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals & Dialogs */}
      <ClaimEditModal />
      <ViewClaimDocumentModal />
      <ClaimDeleteDialog />
    </div>
  )
}
