import type { ClaimRecord } from "../store/ui-slice"

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000"

export type GetClaimsParams = {
  page: number
  pageSize: number
  search?: string
  status?: string
  statusFilter?: string
  priority?: string
  priorityFilter?: string
  claimNumber?: string
  claimNumberFilter?: string
  claimant?: string
  claimantFilter?: string
  policyNumber?: string
  policyNumberFilter?: string
  sortBy?: string
  sortDirection?: "asc" | "desc"
}

export type ClaimsResponse = {
  data: ClaimRecord[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export type AdjusterUser = {
  id: string
  name: string
  email: string
  role: string
}

function getAuthHeader(token?: string | null): Record<string, string> {
  const authToken =
    token ||
    (typeof window !== "undefined" ? sessionStorage.getItem("claims-token") : null)
  return authToken ? { Authorization: `Bearer ${authToken}` } : {}
}

export async function fetchClaims(
  params: GetClaimsParams,
  token?: string | null
): Promise<ClaimsResponse> {
  const queryParams = new URLSearchParams()
  queryParams.set("page", String(params.page))
  queryParams.set("pageSize", String(params.pageSize))
  if (params.search) queryParams.set("search", params.search)
  
  const activeStatus = params.statusFilter ?? params.status
  if (activeStatus) queryParams.set("status", activeStatus)

  const activePriority = params.priorityFilter ?? params.priority
  if (activePriority) queryParams.set("priority", activePriority)

  const activeClaimNumber = params.claimNumberFilter ?? params.claimNumber
  if (activeClaimNumber) queryParams.set("claimNumber", activeClaimNumber)

  const activeClaimant = params.claimantFilter ?? params.claimant
  if (activeClaimant) queryParams.set("claimant", activeClaimant)

  const activePolicyNumber = params.policyNumberFilter ?? params.policyNumber
  if (activePolicyNumber) queryParams.set("policyNumber", activePolicyNumber)

  if (params.sortBy) queryParams.set("sortBy", params.sortBy)
  if (params.sortDirection) queryParams.set("sortDirection", params.sortDirection)

  const response = await fetch(`${API_BASE_URL}/claims?${queryParams.toString()}`, {
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(token),
    },
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to fetch claims (${response.status})`)
  }

  return response.json()
}

export async function updateClaim(
  claimId: string,
  changes: Partial<Pick<ClaimRecord, "status" | "priority" | "amount">>,
  token?: string | null
): Promise<{ claim: ClaimRecord }> {
  const response = await fetch(`${API_BASE_URL}/claims/${claimId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(token),
    },
    body: JSON.stringify(changes),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to update claim (${response.status})`)
  }

  return response.json()
}

export async function assignClaim(
  claimId: string,
  userId: string,
  token?: string | null
): Promise<{ claim: ClaimRecord }> {
  const response = await fetch(`${API_BASE_URL}/claims/${claimId}/assign`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(token),
    },
    body: JSON.stringify({ userId }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to assign claim (${response.status})`)
  }

  return response.json()
}

export async function deleteClaim(
  claimId: string,
  token?: string | null
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/claims/${claimId}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeader(token),
    },
  })

  if (!response.ok && response.status !== 204) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to delete claim (${response.status})`)
  }
}

export type ClaimDocument = {
  id: string
  claimId: string
  name: string
  fileName: string
  contentType: string
  sizeBytes: number
  pageCount: number
  createdAt: string
}

export async function fetchClaimDocuments(
  claimId: string,
  token?: string | null
): Promise<ClaimDocument[]> {
  const response = await fetch(`${API_BASE_URL}/claims/${claimId}/documents`, {
    headers: {
      ...getAuthHeader(token),
    },
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Failed to fetch claim documents (${response.status})`)
  }

  const json = await response.json()
  return json.data || []
}

export function getDocumentStreamUrl(documentId: string): string {
  return `${API_BASE_URL}/documents/${documentId}/stream`
}

export function getDocumentPageStreamUrl(documentId: string, pageNumber: number): string {
  return `${API_BASE_URL}/documents/${documentId}/pages/${pageNumber}`
}
