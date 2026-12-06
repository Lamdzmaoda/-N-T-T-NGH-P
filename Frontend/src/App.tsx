import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { Toaster } from "sonner";
import BaoVeTuyen from "./components/bo-cuc/BaoVeTuyen";
import DangNhap from "./pages/DangNhap";
import DangKy from "./pages/DangKy";
import XacThucOtp from "./pages/XacThucOtp";
import XuLyOauth from "./pages/XuLyOauth";
import TongQuan from "./pages/TongQuan";
import ViCuaToi from "./pages/ViCuaToi";
import GiaoDich from "./pages/GiaoDich";
import BaoCao from "./pages/BaoCao";
import ToiVaTienIch from "./pages/ToiVaTienIch";
import ThongBao from "./pages/ThongBao";
import NganSach from "./pages/NganSach";
import TietKiem from "./pages/TietKiem";
import SoNo from "./pages/SoNo";
import TroLyAi from "./pages/TroLyAi";
import ThongTinCaNhan from "./pages/ThongTinCaNhan";
import AdminLayout from "./components/admin/layout/AdminLayout";
import AdminUserListPage from "./pages/Admin/AdminUserListPage";
import AdminCategoryListPage from "./pages/Admin/AdminCategoryListPage";

function App() {
  return (
    <>
      <Toaster richColors />
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/signin" element={<DangNhap />} />
          <Route path="/signup" element={<DangKy />} />
          <Route path="/xac-thuc-otp" element={<XacThucOtp />} />
          <Route path="/oauth2/callback" element={<XuLyOauth />} />

          {/* Private routes */}
          <Route element={<BaoVeTuyen />}>
            <Route path="/" element={<TongQuan />} />
            <Route path="/wallets" element={<ViCuaToi />} />
            <Route path="/transactions" element={<GiaoDich />} />
            <Route path="/bao-cao" element={<BaoCao />} />
            <Route path="/toi" element={<ToiVaTienIch />} />
            <Route path="/thong-bao" element={<ThongBao />} />
            <Route path="/ngan-sach" element={<NganSach />} />
            <Route path="/tiet-kiem" element={<TietKiem />} />
            <Route path="/so-no" element={<SoNo />} />
            <Route path="/tro-ly-ai" element={<TroLyAi />} />
            <Route path="/profile" element={<ThongTinCaNhan />} />

            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/users" replace />} />
              <Route path="users" element={<AdminUserListPage />} />
              <Route path="categories" element={<AdminCategoryListPage />} />
              <Route path="user/list" element={<AdminUserListPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
