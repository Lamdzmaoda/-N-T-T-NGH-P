import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import SigninPage from "./pages/User/SigninPage";
import SignupPage from "./pages/User/SignupPage";
import HomePage from "./pages/User/DashboardPage";
import { Toaster } from "sonner";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminUserListPage from "./pages/Admin/AdminUserListPage";
import AdminLayout from "./components/admin/layout/AdminLayout";
import AdminCategoryListPage from "./pages/Admin/AdminCategoryListPage";
import OAuth2CallbackPage from "./pages/auth/OAuth2CallbackPage";
import ProfilePage from "./pages/User/ProfilePage";
import WalletsPage from "./pages/User/WalletsPage";
import TransactionsPage from "./pages/User/TransactionsPage";
import CategoriesPage from "./pages/User/CategoriesPage";
import BudgetsPage from "./pages/User/BudgetsPage";
import SavingsPage from "./pages/User/SavingsPage";
import DebtsPage from "./pages/User/DebtsPage";
import ReportsPage from "./pages/User/ReportsPage";
import RecurringPage from "./pages/User/RecurringPage";
import AiAssistantPage from "./pages/User/AiAssistantPage";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { AppMotion } from "./components/motion/AppMotion";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import GroupsPage from "./pages/User/GroupsPage";

function App() {
  return (
    <AnimateUIProvider tempo={1.2} reducedMotion="never">
      <Toaster richColors />
      <BrowserRouter>
        <AppMotion>
        <Routes>
          {/* public routes */}
          <Route path="/signin" element={<SigninPage />} />

          <Route path="/signup" element={<SignupPage />} />

          <Route path="/oauth2/callback" element={<OAuth2CallbackPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage/>}/>

          {/* private routes */}
          <Route element={<ProtectedRoute />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/wallets" element={<WalletsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/recurring-transactions" element={<RecurringPage />} />
              <Route path="/savings" element={<SavingsPage />} />
              <Route path="/debts" element={<DebtsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/ai-assistant" element={<AiAssistantPage/>} />
<<<<<<< HEAD
              <Route path="/groups" element={<GroupsPage />} />
=======
>>>>>>> origin/main
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/users" replace />} />
                <Route path="users" element={<AdminUserListPage />} />
                <Route path="categories" element={<AdminCategoryListPage />} />
                <Route path="user/list" element={<AdminUserListPage />} />

              </Route>
          </Route>
        </Routes>
        </AppMotion>
      </BrowserRouter>
    </AnimateUIProvider>
  );
}

export default App;
