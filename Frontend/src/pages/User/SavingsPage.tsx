import { NotebookPen, PiggyBank } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DebtLedger from "@/components/savings/DebtLedger";
import SavingGoals from "@/components/savings/SavingGoals";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SavingsPage() {
  const tabClass = "min-h-9 rounded-lg px-4 text-sm font-semibold data-active:bg-white data-active:text-blue-700 data-active:shadow-xs";

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-dvh min-w-0 flex-col overflow-hidden bg-slate-50">
        <DashboardHeader />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:p-6">
          <div className="mx-auto grid max-w-7xl gap-5">
            <header>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tiết kiệm &amp; Sổ nợ</h1>
              <p className="mt-1 text-sm text-slate-600">Theo dõi mục tiêu tiết kiệm và các khoản phải trả.</p>
            </header>
            <Tabs defaultValue="goals" className="gap-5">
              <TabsList aria-label="Tiết kiệm và sổ nợ" className="h-auto min-h-11 w-full rounded-xl bg-slate-200/70 p-1 sm:w-fit">
                <TabsTrigger value="goals" className={tabClass}><PiggyBank aria-hidden="true" /> Tiết kiệm</TabsTrigger>
                <TabsTrigger value="debts" className={tabClass}><NotebookPen aria-hidden="true" /> Sổ nợ</TabsTrigger>
              </TabsList>
              <TabsContent value="goals"><SavingGoals /></TabsContent>
              <TabsContent value="debts"><DebtLedger /></TabsContent>
            </Tabs>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
