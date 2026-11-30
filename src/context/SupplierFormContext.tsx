import { createContext, useContext, type ReactNode } from 'react';
import type { UseSupplierFormResult } from '../hooks/useSupplierForm';

const SupplierFormContext = createContext<UseSupplierFormResult | null>(null);

export function SupplierFormProvider({ value, children }: { value: UseSupplierFormResult; children: ReactNode }) {
  return <SupplierFormContext.Provider value={value}>{children}</SupplierFormContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSupplierFormContext(): UseSupplierFormResult {
  const ctx = useContext(SupplierFormContext);
  if (!ctx) {
    throw new Error('useSupplierFormContext must be used inside <SupplierFormProvider>.');
  }
  return ctx;
}
