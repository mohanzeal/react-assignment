import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export type SortField =
  | "claimNumber"
  | "claimant"
  | "policyNumber"
  | "status"
  | "priority"
  | "amount"
  | "createdAt"

export type GridState = {
  page: number
  pageSize: number
  search: string
  statusFilter: string
  priorityFilter: string
  claimNumberFilter: string
  claimantFilter: string
  policyNumberFilter: string
  sortBy: SortField
  sortDirection: "asc" | "desc"
}

const initialState: GridState = {
  page: 1,
  pageSize: 50,
  search: "",
  statusFilter: "",
  priorityFilter: "",
  claimNumberFilter: "",
  claimantFilter: "",
  policyNumberFilter: "",
  sortBy: "createdAt",
  sortDirection: "desc",
}

const gridSlice = createSlice({
  name: "grid",
  initialState,
  reducers: {
    setPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload
    },
    setPageSize: (state, action: PayloadAction<number>) => {
      state.pageSize = action.payload
      state.page = 1
    },
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload
      state.page = 1
    },
    setStatusFilter: (state, action: PayloadAction<string>) => {
      state.statusFilter = action.payload
      state.page = 1
    },
    setPriorityFilter: (state, action: PayloadAction<string>) => {
      state.priorityFilter = action.payload
      state.page = 1
    },
    setClaimNumberFilter: (state, action: PayloadAction<string>) => {
      state.claimNumberFilter = action.payload
      state.page = 1
    },
    setClaimantFilter: (state, action: PayloadAction<string>) => {
      state.claimantFilter = action.payload
      state.page = 1
    },
    setPolicyNumberFilter: (state, action: PayloadAction<string>) => {
      state.policyNumberFilter = action.payload
      state.page = 1
    },
    setSorting: (
      state,
      action: PayloadAction<{ sortBy: SortField; sortDirection: "asc" | "desc" }>
    ) => {
      state.sortBy = action.payload.sortBy
      state.sortDirection = action.payload.sortDirection
      state.page = 1
    },
    toggleSort: (state, action: PayloadAction<SortField>) => {
      if (state.sortBy === action.payload) {
        state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc"
      } else {
        state.sortBy = action.payload
        state.sortDirection = "asc"
      }
      state.page = 1
    },
    resetFilters: (state) => {
      state.page = 1
      state.search = ""
      state.statusFilter = ""
      state.priorityFilter = ""
      state.claimNumberFilter = ""
      state.claimantFilter = ""
      state.policyNumberFilter = ""
      state.sortBy = "createdAt"
      state.sortDirection = "desc"
    },
  },
})

export const {
  setPage,
  setPageSize,
  setSearch,
  setStatusFilter,
  setPriorityFilter,
  setClaimNumberFilter,
  setClaimantFilter,
  setPolicyNumberFilter,
  setSorting,
  toggleSort,
  resetFilters,
} = gridSlice.actions

export const gridReducer = gridSlice.reducer
