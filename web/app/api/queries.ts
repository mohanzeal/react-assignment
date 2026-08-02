import { useQuery, keepPreviousData } from "@tanstack/react-query"
import { fetchClaims, fetchClaimDocuments, type GetClaimsParams } from "./api-client"
import { useAppSelector } from "../store"

export function useClaimsQuery(params: GetClaimsParams) {
  const token = useAppSelector((state) => state.auth.token)

  return useQuery({
    queryKey: [
      "claims",
      params.page,
      params.pageSize,
      params.search,
      params.statusFilter ?? params.status ?? "",
      params.priorityFilter ?? params.priority ?? "",
      params.claimNumberFilter ?? params.claimNumber ?? "",
      params.claimantFilter ?? params.claimant ?? "",
      params.policyNumberFilter ?? params.policyNumber ?? "",
      params.sortBy,
      params.sortDirection,
      token,
    ],
    queryFn: () => fetchClaims(params, token),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30, // 30 seconds
  })
}

export function useClaimDocumentsQuery(claimId: string | undefined) {
  const token = useAppSelector((state) => state.auth.token)

  return useQuery({
    queryKey: ["claim-documents", claimId, token],
    queryFn: () => fetchClaimDocuments(claimId!, token),
    enabled: Boolean(claimId),
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}
