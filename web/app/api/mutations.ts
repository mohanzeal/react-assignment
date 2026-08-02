import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateClaim, assignClaim, deleteClaim } from "./api-client"
import { useAppSelector } from "../store"
import type { ClaimRecord } from "../store/ui-slice"

export function useUpdateClaimMutation() {
  const queryClient = useQueryClient()
  const token = useAppSelector((state) => state.auth.token)

  return useMutation({
    mutationFn: ({
      claimId,
      changes,
    }: {
      claimId: string
      changes: Partial<Pick<ClaimRecord, "status" | "priority" | "amount">>
    }) => updateClaim(claimId, changes, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] })
    },
  })
}

export function useAssignClaimMutation() {
  const queryClient = useQueryClient()
  const token = useAppSelector((state) => state.auth.token)

  return useMutation({
    mutationFn: ({ claimId, userId }: { claimId: string; userId: string }) =>
      assignClaim(claimId, userId, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] })
    },
  })
}

export function useDeleteClaimMutation() {
  const queryClient = useQueryClient()
  const token = useAppSelector((state) => state.auth.token)

  return useMutation({
    mutationFn: (claimId: string) => deleteClaim(claimId, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] })
    },
  })
}
