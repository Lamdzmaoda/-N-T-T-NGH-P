import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/dashboard/dashboard-motion.css'
import App from './App.tsx'
import { initPreferences } from './stores/usePreferencesStore.ts';
import { useAuthStore } from './stores/useAuthStore.ts';
import { useWalletStore } from './stores/useWalletStore.ts';
import { useCategoryStore } from './stores/useCategoryStore.ts';
import { useTransactionStore } from './stores/useTransactionStore.ts';

// A sign-in can also happen without leaving the SPA (e.g. after session expiry).
const unsubscribe = useAuthStore.subscribe((next, previous) => {
  if (next.user?.id === previous.user?.id) return;
  useWalletStore.setState(useWalletStore.getInitialState(), true);
  useCategoryStore.setState(useCategoryStore.getInitialState(), true);
  useTransactionStore.setState(useTransactionStore.getInitialState(), true);
});
if (import.meta.hot) import.meta.hot.dispose(unsubscribe);

initPreferences();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
