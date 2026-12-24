import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/dashboard/dashboard-motion.css'
import App from './App.tsx'
import { initPreferences } from './stores/usePreferencesStore.ts';
import { useAuthStore } from './stores/useAuthStore.ts';
import { clearFamilyCache } from './stores/familyLedgerStore.ts';
import { resetReportCache } from './stores/useReportStore.ts';
import { useWalletStore } from './stores/useWalletStore.ts';
import { useSavingStore } from './stores/useSavingsStore.ts';
import { useDebtStore } from './stores/useDebtStore.ts';
import { useReceivableStore } from './stores/useReceivableStore.ts';
import { useRecurringStore } from './stores/useRecurringStore.ts';
import { useGroupStore } from './stores/useGroupStore.ts';
import { useFriendStore } from './stores/useFriendStore.ts';
import { useAiStore } from './stores/useAiStore.ts';
import { useBudgetStore } from './stores/useBudgetStore.ts';
import { useCategoryStore } from './stores/useCategoryStore.ts';
import { useTransactionStore } from './stores/useTransactionStore.ts';

// A sign-in can also happen without leaving the SPA (e.g. after session expiry).
const unsubscribe = useAuthStore.subscribe((next, previous) => {
  if (next.user?.id === previous.user?.id) return;
  clearFamilyCache();
  resetReportCache();
  useWalletStore.setState(useWalletStore.getInitialState(), true);
  useSavingStore.setState(useSavingStore.getInitialState(), true);
  useDebtStore.setState(useDebtStore.getInitialState(), true);
  useReceivableStore.setState(useReceivableStore.getInitialState(), true);
  useRecurringStore.setState(useRecurringStore.getInitialState(), true);
  useGroupStore.setState(useGroupStore.getInitialState(), true);
  useFriendStore.setState(useFriendStore.getInitialState(), true);
  useAiStore.getState().abortStream();
  useAiStore.setState(useAiStore.getInitialState(), true);
  useBudgetStore.setState(useBudgetStore.getInitialState(), true);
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
