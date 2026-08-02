import { useState, useEffect, type FormEvent } from "react"
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react"
import { useAppDispatch, useAppSelector } from "~/store"
import { closeEditModal } from "~/store/ui-slice"
import { useUpdateClaimMutation } from "~/api/mutations"
import { Button } from "~/components/ui/button"

const STATUSES = ["New", "In review", "Pending", "Approved", "Closed"]
const PRIORITIES = ["Low", "Medium", "High"]

export function ClaimEditModal() {
  const dispatch = useAppDispatch()
  const { selectedClaim, editModalOpen } = useAppSelector((state) => state.ui)
  const updateClaimMutation = useUpdateClaimMutation()

  const [status, setStatus] = useState("")
  const [priority, setPriority] = useState("")
  const [amount, setAmount] = useState<number | "">("")
  const [errorMessage, setErrorMessage] = useState("")

  useEffect(() => {
    if (selectedClaim) {
      setStatus(selectedClaim.status)
      setPriority(selectedClaim.priority)
      setAmount(selectedClaim.amount)
      setErrorMessage("")
    }
  }, [selectedClaim])

  if (!editModalOpen || !selectedClaim) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage("")

    try {
      await updateClaimMutation.mutateAsync({
        claimId: selectedClaim.id,
        changes: {
          status,
          priority,
          amount: Number(amount),
        },
      })
      dispatch(closeEditModal())
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to update claim")
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Edit Claim Details</h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedClaim.claimNumber}</p>
          </div>
          <button
            onClick={() => dispatch(closeEditModal())}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Claim Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Priority Level
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
            >
              {PRIORITIES.map((pr) => (
                <option key={pr} value={pr}>
                  {pr} Priority
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Claim Amount ($)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
              min={0}
              step={100}
              required
              className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => dispatch(closeEditModal())}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <Button
              type="submit"
              disabled={updateClaimMutation.isPending}
              className="h-10 gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-5"
            >
              {updateClaimMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" /> Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
