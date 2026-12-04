import { NotePencilIcon, PiggyBankIcon } from "@phosphor-icons/react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DebtLedger from "@/components/savings/DebtLedger";
import SavingGoals from "@/components/savings/SavingGoals";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SavingsPage() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-dvh min-w-0 flex-col overflow-hidden bg-background">
        <DashboardHeader />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:p-6">
          <div className="mx-auto grid max-w-7xl gap-5">
            <header>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Tiết kiệm &amp; Sổ nợ</h1>
              <p className="mt-1 text-sm text-muted-foreground">Theo dõi mục tiêu tiết kiệm và các khoản phải trả.</p>
            </header>
            <Tabs defaultValue="goals" className="gap-5">
              <TabsList aria-label="Tiết kiệm và sổ nợ" className="w-full sm:w-fit">
                <TabsTrigger value="goals"><PiggyBankIcon aria-hidden="true" /> Tiết kiệm</TabsTrigger>
                <TabsTrigger value="debts"><NotePencilIcon aria-hidden="true" /> Sổ nợ</TabsTrigger>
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
