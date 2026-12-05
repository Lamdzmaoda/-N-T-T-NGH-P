import React, { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { useAuthStore } from "@/stores/useAuthStore"
import AddTransactionModal from '../transaction/dialog/AddTransactionModal'

// Chốt thời điểm một lần lúc mở app — không đọc Date trong lúc render
const openedAt = new Date()

export function DashboardGreeting() {
  const user = useAuthStore((s) => s.user)
  const username = user?.username || "Minh"
  
  // 3. State quản lý đóng/mở Modal
  const [openAddModal, setOpenAddModal] = useState(false);
  // Tự động lấy tháng và năm hiện tại (VD: tháng 10/2026)
  const currentMonthYear = openedAt.toLocaleDateString('vi-VN', { 
    month: '2-digit', 
    year: 'numeric' 
  })

  // Lời chào theo giờ thay vì luôn "buổi sáng"
  const hour = openedAt.getHours()
  const greeting = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối"

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-xl lg:text-2xl font-medium text-foreground">
          {greeting}, {username}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Đây là tổng quan tài chính của bạn trong {currentMonthYear}.
        </p>
      </div>
      {/* Nút hành động chính: + Thêm giao dịch */}
      <Button onClick={() => setOpenAddModal(true)} className="h-10 px-4 text-sm font-medium rounded-lg gap-2 self-start sm:self-auto">
        <Plus className="h-4 w-4" />
        <span>Thêm giao dịch</span>
      </Button>

      <AddTransactionModal onOpenChange={setOpenAddModal} open={openAddModal}/>
    </div>
  )
}
export default DashboardGreeting