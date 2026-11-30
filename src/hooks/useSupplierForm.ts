import { useCallback, useEffect, useMemo, useState } from 'react';
import { FORM_SECTIONS, TOTAL_SECTIONS } from '../constants/formSections';
import { supplierFormService } from '../services/supplierFormService';
import type {
  FormSkeletonResponse,
  FormStatusResponse,
  MissingSection,
  OverallStatus,
  SectionCode,
  SectionInfo,
} from '../types/supplierForm';

export interface UseSupplierFormResult {
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  status: FormStatusResponse | null;
  form: FormSkeletonResponse | null;
  sections: SectionInfo[];
  overallStatus: OverallStatus;
  completionPercent: number;
  completedCount: number;
  totalSections: number;
  isLocked: boolean;
  canSubmit: boolean;
  missingSections: MissingSection[];
  firstIncompleteSection: SectionCode;
  activeSection: SectionCode;
  setActiveSection: (code: SectionCode) => void;
  /** Dirty flag for the active section; section components set it once real fields exist (Phase 7). */
  isDirty: boolean;
  setDirty: (dirty: boolean) => void;
}

const LOCKED: readonly OverallStatus[] = ['FormSubmitted', 'UnderAdminReview', 'Approved'];

export function useSupplierForm(initialSection?: SectionCode): UseSupplierFormResult {
  const [status, setStatus] = useState<FormStatusResponse | null>(null);
  const [form, setForm] = useState<FormSkeletonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSectionState] = useState<SectionCode | null>(initialSection ?? null);
  const [isDirty, setDirty] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, f] = await Promise.all([supplierFormService.getFormStatus(), supplierFormService.getForm()]);
      setStatus(s);
      setForm(f);
    } catch {
      setError('Unable to load your form. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const sections = useMemo<SectionInfo[]>(() => {
    const source = status?.sections ?? form?.sections ?? [];
    const map = new Map(source.map((s) => [s.sectionCode, s]));
    return FORM_SECTIONS.map(
      (def) => map.get(def.code) ?? { sectionCode: def.code, title: def.title, status: 'NotStarted', lastSavedAt: null },
    );
  }, [status, form]);

  const firstIncompleteSection = useMemo<SectionCode>(
    () => sections.find((s) => s.status !== 'Completed')?.sectionCode ?? 'HEADER',
    [sections],
  );

  const overallStatus: OverallStatus = status?.overallStatus ?? form?.overallStatus ?? 'Draft';
  const isLocked = form?.isLocked ?? LOCKED.includes(overallStatus);

  const setActiveSection = useCallback((code: SectionCode) => setActiveSectionState(code), []);

  return {
    loading,
    error,
    refresh,
    status,
    form,
    sections,
    overallStatus,
    completionPercent: status?.completionPercent ?? 0,
    completedCount: status?.completedCount ?? 0,
    totalSections: status?.totalSections ?? TOTAL_SECTIONS,
    isLocked,
    canSubmit: status?.canSubmit ?? false,
    missingSections: status?.missingSections ?? [],
    firstIncompleteSection,
    activeSection: activeSection ?? firstIncompleteSection,
    setActiveSection,
    isDirty,
    setDirty,
  };
}

export default useSupplierForm;
