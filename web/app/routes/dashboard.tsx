import { DashboardContainer } from "~/components/dashboard/dashboard-container"
import { Stats } from "~/components/dashboard/stats"
import { ClaimsTable } from "~/components/dashboard/claims-grid/claims-table"

export default function DashboardRoute() {
  return (
    <DashboardContainer greeting="Hello">
      <div className="space-y-4">
        <Stats />
        <ClaimsTable />
      </div>
    </DashboardContainer>
  )
}

