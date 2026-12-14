
import { SidebarHeader } from '../ui/sidebar'
import { BarChart3 } from 'lucide-react'

const sidebarBrand = () => {
  return (
    <SidebarHeader className="flex items-center justify-center border-b border-border p-3 transition-all group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-3 w-full group-data-[collapsible=icon]:justify-center">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <BarChart3 className="h-5 w-5" />
        </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-base font-black tracking-wider text-foreground leading-tight">
              MoniQ
            </span>
            <span className="text-xs font-bold tracking-widest text-primary uppercase">
              SMART FINANCE
            </span>
          </div>
        </div>
      </SidebarHeader>
  )
}

export default sidebarBrand
