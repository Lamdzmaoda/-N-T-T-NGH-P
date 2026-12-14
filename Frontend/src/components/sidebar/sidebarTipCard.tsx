import { ArrowRight, Sparkles } from 'lucide-react'
import React from 'react'
import { Link } from 'react-router'

const sidebarTipCard = () => {
  return (
    <div className="mx-2 mt-auto rounded-2xl border border-primary/20 bg-primary/10 p-3.5 group-data-[collapsible=icon]:hidden">
      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span>Mẹo tài chính</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Bạn đã tiết kiệm tốt hơn 12% so với tháng trước!
      </p>
      <Link
        to="/reports"
        className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary transition hover:underline"
      >
        <span>Xem phân tích</span>
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  )
}

export default sidebarTipCard
