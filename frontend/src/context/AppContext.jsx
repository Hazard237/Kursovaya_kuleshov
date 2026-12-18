import { createContext, useContext, useMemo } from 'react';
import { api } from '../api/client';
import { useApi } from '../hooks/useApi';
import BootScreen from '../components/BootScreen';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { data: meta, loading, error, reload } = useApi(() => api.getMeta(), []);

  const value = useMemo(
    () => ({ meta, refreshMeta: reload }),
    [meta, reload],
  );

  if (!meta) {
    return <BootScreen error={loading ? null : error || new Error('Сервер не вернул параметры приложения.')} onRetry={reload} />;
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
