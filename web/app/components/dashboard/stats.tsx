import { useMemo, type ComponentType } from "react"
import { Clock, DollarSign, FileText } from "lucide-react"
import { useClaimsQuery } from "~/api/queries"

export type Stat = {
  label: string
  value: string
  trend?: string
  trendType?: "up" | "down"
  icon: ComponentType<{ className?: string }>
}

export function Stats({ stats: customStats }: { stats?: Stat[] }) {
  const { data: claimsResponse, isLoading } = useClaimsQuery({
    page: 1,
    pageSize: 100,
  })

  const computedStats = useMemo<Stat[]>(() => {
    if (customStats) return customStats

    const totalClaims = claimsResponse?.pagination.total ?? 0
    const claims = claimsResponse?.data ?? []

    const pendingCount = claims.filter((c) =>
      ["New", "In review", "Pending"].includes(c.status)
    ).length
    const highPriorityCount = claims.filter((c) => c.priority === "High").length
    const approvedCount = claims.filter((c) => c.status === "Approved").length
    const totalAmount = claims.reduce((acc, c) => acc + (Number(c.amount) || 0), 0)

    return [
      {
        label: "Total Claims",
        value: totalClaims > 0 ? totalClaims.toLocaleString() : "0",
        trend: `${approvedCount} approved`,
        trendType: "up",
        icon: FileText,
      },
      {
        label: "Pending & Review",
        value: pendingCount.toLocaleString(),
        trend: `${highPriorityCount} high priority`,
        trendType: highPriorityCount > 0 ? "down" : "up",
        icon: Clock,
      },
      {
        label: "Total Claim Amount",
        value: `$${totalAmount.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        trend: `${claims.length} records sampled`,
        trendType: "up",
        icon: DollarSign,
      },
    ]
  }, [claimsResponse, customStats])

  if (!customStats && isLoading) {
    return (
      <section className="grid overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgba(101,116,157,0.05)] md:grid-cols-3">
        {/* loader */}
        {[1, 2, 3].map((index) => (
          <article
            key={index}
            className={`flex items-center gap-3.5 px-5 py-4 animate-pulse ${
              index > 0 ? "md:border-l md:border-slate-100" : ""
            }`}
          >
            <div className="size-12 shrink-0 rounded-full bg-slate-100" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-20 rounded bg-slate-100" />
              <div className="h-6 w-28 rounded bg-slate-200" />
              <div className="h-2.5 w-16 rounded bg-slate-100" />
            </div>
          </article>
        ))}
      </section>
    )
  }

  return (
    <section className="border  grid overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgba(101,116,157,0.05)] md:grid-cols-3">
      {computedStats.map(({ label, value, trend, trendType, icon: Icon }, index) => (
        <article
          key={label}
          className={`flex items-center gap-3.5 px-5 py-4 ${
            index > 0 ? "md:border-l md:border-slate-100" : ""
          }`}
        >
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#dbfff0] text-[#00ac62]">
            <Icon className="size-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{label}</p>
            <p className="mt-0.5 text-2xl font-bold leading-tight tracking-tight text-[#2a2b32]">
              {value}
            </p>
          </div>
        </article>
      ))}
    </section>
  )
}

