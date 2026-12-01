import { createContext, useContext, type ReactNode } from 'react';
import type { UseSupplierFormResult } from '../hooks/useSupplierForm';

type Phase10bFields =
  | 'report'
  | 'missingCount'
  | 'submissionReference'
  | 'submittedAt'
  | 'adminRemarks'
  | 'isResubmission'
  | 'isSubmitting'
  | 'lastSubmitted'
  | 'submit'
  | 'applyReport'
  | 'navigateToSection'
  | 'pendingFocusField'
  | 'clearPendingFocusField';

export type SupplierFormProviderValue =
  Omit<UseSupplierFormResult, Phase10bFields> &
  Partial<Pick<UseSupplierFormResult, Phase10bFields>>;

const SupplierFormContext = createContext<UseSupplierFormResult | null>(null);

const noopAsyncSubmit = async () => {
  throw new Error('submit() is not configured in this context.');
};

export function SupplierFormProvider({
  value,
  children,
}: {
  value: SupplierFormProviderValue;
  children: ReactNode;
}) {
  const fullValue: UseSupplierFormResult = {
    ...value,
    report: value.report ?? null,
    missingCount: value.missingCount ?? value.missingSections.length,
    submissionReference: value.submissionReference ?? null,
    submittedAt: value.submittedAt ?? null,
    adminRemarks: value.adminRemarks ?? null,
    isResubmission:
      value.isResubmission ??
      (value.overallStatus === 'AdditionalInformationRequired' ||
        value.overallStatus === 'FormSubmitted' ||
        value.overallStatus === 'UnderAdminReview'),
    isSubmitting: value.isSubmitting ?? false,
    lastSubmitted: value.lastSubmitted ?? null,
    submit: value.submit ?? noopAsyncSubmit,
    applyReport: value.applyReport ?? (() => {}),
    navigateToSection: value.navigateToSection ?? ((code) => value.setActiveSection(code)),
    pendingFocusField: value.pendingFocusField ?? null,
    clearPendingFocusField: value.clearPendingFocusField ?? (() => {}),
  };

  return <SupplierFormContext.Provider value={fullValue}>{children}</SupplierFormContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSupplierFormContext(): UseSupplierFormResult {
  const ctx = useContext(SupplierFormContext);
  if (!ctx) {
    throw new Error('useSupplierFormContext must be used inside <SupplierFormProvider>.');
  }
  return ctx;
}
