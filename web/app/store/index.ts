import { configureStore } from "@reduxjs/toolkit"
import { useDispatch, useSelector, type TypedUseSelectorHook } from "react-redux"
import { authReducer } from "./auth-slice"
import { gridReducer } from "./grid-slice"
import { uiReducer } from "./ui-slice"

export const store = configureStore({
  reducer: {
    auth: authReducer,
    grid: gridReducer,
    ui: uiReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
