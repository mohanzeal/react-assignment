import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export type ClaimRecord = {
  id: string
  claimNumber: string
  claimant: string
  policyNumber: string
  status: "New" | "In review" | "Pending" | "Approved" | "Closed" | string
  priority: "Low" | "Medium" | "High" | string
  amount: number
  assignedTo: string | null
  createdAt: string
  updatedAt: string
}

export type UIState = {
  selectedClaim: ClaimRecord | null
  editModalOpen: boolean
  assignModalOpen: boolean
  documentModalOpen: boolean
  deleteModalOpen: boolean
  sidebarCollapsed: boolean
}

const initialState: UIState = {
  selectedClaim: null,
  editModalOpen: false,
  assignModalOpen: false,
  documentModalOpen: false,
  deleteModalOpen: false,
  sidebarCollapsed: false,
}

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload
    },
    openEditModal: (state, action: PayloadAction<ClaimRecord>) => {
      state.selectedClaim = action.payload
      state.editModalOpen = true
    },
    closeEditModal: (state) => {
      state.editModalOpen = false
      state.selectedClaim = null
    },
    openAssignModal: (state, action: PayloadAction<ClaimRecord>) => {
      state.selectedClaim = action.payload
      state.assignModalOpen = true
    },
    closeAssignModal: (state) => {
      state.assignModalOpen = false
      state.selectedClaim = null
    },
    openDocumentModal: (state, action: PayloadAction<ClaimRecord>) => {
      state.selectedClaim = action.payload
      state.documentModalOpen = true
    },
    closeDocumentModal: (state) => {
      state.documentModalOpen = false
      state.selectedClaim = null
    },
    openDeleteModal: (state, action: PayloadAction<ClaimRecord>) => {
      state.selectedClaim = action.payload
      state.deleteModalOpen = true
    },
    closeDeleteModal: (state) => {
      state.deleteModalOpen = false
      state.selectedClaim = null
    },
  },
})

export const {
  toggleSidebar,
  setSidebarCollapsed,
  openEditModal,
  closeEditModal,
  openAssignModal,
  closeAssignModal,
  openDocumentModal,
  closeDocumentModal,
  openDeleteModal,
  closeDeleteModal,
} = uiSlice.actions

export const uiReducer = uiSlice.reducer
