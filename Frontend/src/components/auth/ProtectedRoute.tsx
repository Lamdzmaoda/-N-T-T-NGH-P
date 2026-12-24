import { hasSessionHint } from "@/lib/session";
import { useWebSocket } from '@/hooks/useWebSocket';
import { useAuthStore } from '@/stores/useAuthStore'
import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router';
import MobileNavigation from "@/components/layout/MobileNavigation";
import "@/styles/mobile-layout.css";

const ProtectedRoute = () => {

    const {token, user, loading, refresh} = useAuthStore();
    const { pathname } = useLocation();
    const [starting, setStarting] = useState(true);
    const hasCalledRef = useRef(false);
    
    useWebSocket();
    useEffect(() => {
      if (hasCalledRef.current) return;
      hasCalledRef.current = true;
      const init = async () => {
         try {
          if (!token && hasSessionHint()) await refresh();
        } catch (error) {
          console.error("Phiên đăng nhập hết hạn:", error);
        } finally {
          setStarting(false);
        }
      };
      init();
    }, [refresh, token]);
    
    if(starting || loading) {
      return <div className='flex h-screen items-center justify-center'>Đang tải ...</div>
    }

    if(!token){
        return(
            <Navigate to="/Signin" replace />
        )
    }
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return <Outlet />;
    return (
      <div className="mobile-user-layout">
        <Outlet key={user?.id} />
        <MobileNavigation />
      </div>
    );
}

export default ProtectedRoute
