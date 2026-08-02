import { useState } from "react"
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react"
import { useAppDispatch, useAppSelector } from "~/store"
import { closeDeleteModal } from "~/store/ui-slice"
import { useDeleteClaimMutation } from "~/api/mutations"
import { Button } from "~/components/ui/button"

export function ClaimDeleteDialog() {
  const dispatch = useAppDispatch()
  const { selectedClaim, deleteModalOpen } = useAppSelector((state) => state.ui)
  const deleteClaimMutation = useDeleteClaimMutation()
  const [errorMessage, setErrorMessage] = useState("")

  if (!deleteModalOpen || !selectedClaim) return null

  const handleDelete = async () => {
    setErrorMessage("")

    try {
      await deleteClaimMutation.mutateAsync(selectedClaim.id)
      dispatch(closeDeleteModal())
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to delete claim")
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 text-rose-600">
            <div className="grid size-10 place-items-center rounded-xl bg-rose-100">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Delete Claim</h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedClaim.claimNumber}</p>
            </div>
          </div>
          <button
            onClick={() => dispatch(closeDeleteModal())}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to permanently delete claim{" "}
            <strong className="text-slate-900 font-mono">{selectedClaim.claimNumber}</strong> for{" "}
            <strong className="text-slate-900">{selectedClaim.claimant}</strong>? This action cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => dispatch(closeDeleteModal())}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <Button
              type="button"
              onClick={handleDelete}
              disabled={deleteClaimMutation.isPending}
              className="h-10 gap-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold px-5"
            >
              {deleteClaimMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" /> Delete Permanently
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
