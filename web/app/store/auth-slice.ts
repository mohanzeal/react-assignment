import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export type UserRole = "admin" | "adjuster" | "viewer"

export type User = {
  id: string
  name: string
  email: string
  role: UserRole
}

export type AuthState = {
  token: string | null
  user: User | null
  initialized: boolean
}

const initialState: AuthState = {
  token: null,
  user: null,
  initialized: false,
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    rehydrateAuth: (state) => {
      if (typeof window !== "undefined") {
        const token = sessionStorage.getItem("claims-token")
        const userJson = sessionStorage.getItem("claims-user")
        let user: User | null = null
        if (userJson) {
          try {
            user = JSON.parse(userJson)
          } catch {
            user = null
          }
        }
        state.token = token
        state.user = user
      }
      state.initialized = true
    },
    setCredentials: (
      state,
      action: PayloadAction<{ token: string; user: User }>
    ) => {
      state.token = action.payload.token
      state.user = action.payload.user
      state.initialized = true
      if (typeof window !== "undefined") {
        sessionStorage.setItem("claims-token", action.payload.token)
        sessionStorage.setItem("claims-user", JSON.stringify(action.payload.user))
      }
    },
    switchDemoUser: (state, action: PayloadAction<UserRole>) => {
      let user: User
      if (action.payload === "admin") {
        user = {
          id: "usr-admin",
          name: "Avery Admin",
          email: "admin@abc-insurance.demo",
          role: "admin",
        }
      } else if (action.payload === "adjuster") {
        user = {
          id: "usr-adjuster",
          name: "Jordan Adjuster",
          email: "adjuster@abc-insurance.demo",
          role: "adjuster",
        }
      } else {
        user = {
          id: "usr-viewer",
          name: "Riley Viewer",
          email: "viewer@abc-insurance.demo",
          role: "viewer",
        }
      }
      state.user = user
      state.token = `demo-${user.role}-token`
      state.initialized = true
      if (typeof window !== "undefined") {
        sessionStorage.setItem("claims-token", state.token)
        sessionStorage.setItem("claims-user", JSON.stringify(user))
      }
    },
    logout: (state) => {
      state.token = null
      state.user = null
      state.initialized = true
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("claims-token")
        sessionStorage.removeItem("claims-user")
      }
    },
  },
})

export const { rehydrateAuth, setCredentials, switchDemoUser, logout } = authSlice.actions
export const authReducer = authSlice.reducer

// Role capability selectors
export const canEditClaim = (role?: UserRole) =>
  role === "admin" || role === "adjuster"

export const canAssignClaim = (role?: UserRole) => role === "admin"

export const canDeleteClaim = (role?: UserRole) => role === "admin"
