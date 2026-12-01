import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FORM_SECTIONS, TOTAL_SECTIONS } from '../constants/formSections';
import { supplierFormService } from '../services/supplierFormService';
import {
  SubmitFormError,
  type SubmissionReport,
  type SubmitResponse,
} from '../types/submission';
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
  report: SubmissionReport | null;
  missingCount: number;
  missingSections: MissingSection[];
  submissionReference: string | null;
  submittedAt: string | null;
  adminRemarks: string | null;
  isResubmission: boolean;
  isSubmitting: boolean;
  lastSubmitted: SubmitResponse | null;
  submit: () => Promise<SubmitResponse>;
  applyReport: (nextReport: SubmissionReport) => void;
  firstIncompleteSection: SectionCode;
  activeSection: SectionCode;
  setActiveSection: (code: SectionCode) => void;
  navigateToSection: (code: SectionCode, focusField?: string) => void;
  pendingFocusField: string | null;
  clearPendingFocusField: () => void;
  isDirty: boolean;
  setDirty: (dirty: boolean) => void;
}

const LOCKED: readonly OverallStatus[] = ['Approved', 'Rejected'];

function synthesizeReport(
  status: FormStatusResponse | null,
  sections: SectionInfo[],
): SubmissionReport | null {
  if (!status) return null;
  if (status.report) {
    return status.report;
  }

  const missingSet = new Set(status.missingSections.map((m) => m.sectionCode));
  const reportSections = sections.map((sec) => {
    const isComplete = sec.status === 'Completed' && !missingSet.has(sec.sectionCode);
    return {
      sectionCode: sec.sectionCode,
      title: sec.title,
      isComplete,
      errors: isComplete
        ? []
        : [{ field: 'section', message: `${sec.title} is not complete.` }],
    };
  });

  return {
    canSubmit: status.canSubmit,
    sections: reportSections,
    missingDocuments: status.missingDocuments ?? [],
    crossSectionErrors: status.crossSectionErrors ?? [],
    warnings: status.warnings ?? [],
  };
}

export function countMissingItems(report: SubmissionReport | null): number {
  if (!report) return 0;
  const incompleteSections = report.sections.filter((s) => !s.isComplete && s.sectionCode !== 'G').length;
  const missingDocs = report.missingDocuments.length;
  // If Section G is incomplete without listed missingDocuments, count it once.
  const sectionGIncomplete = report.sections.some((s) => s.sectionCode === 'G' && !s.isComplete);
  const docCount = missingDocs > 0 ? missingDocs : sectionGIncomplete ? 1 : 0;
  return incompleteSections + docCount + report.crossSectionErrors.length;
}

export function useSupplierForm(initialSection?: SectionCode): UseSupplierFormResult {
  const [status, setStatus] = useState<FormStatusResponse | null>(null);
  const [form, setForm] = useState<FormSkeletonResponse | null>(null);
  const [reportOverride, setReportOverride] = useState<SubmissionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSectionState] = useState<SectionCode | null>(initialSection ?? null);
  const [pendingFocusField, setPendingFocusField] = useState<string | null>(null);
  const [isDirty, setDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<SubmitResponse | null>(null);
  const submittingRef = useRef(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, f] = await Promise.all([supplierFormService.getFormStatus(), supplierFormService.getForm()]);
      setStatus(s);
      setForm(f);
      setReportOverride(null);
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
  const isResubmission =
    overallStatus === 'AdditionalInformationRequired' ||
    overallStatus === 'FormSubmitted' ||
    overallStatus === 'UnderAdminReview';

  const report = useMemo<SubmissionReport | null>(
    () => reportOverride ?? synthesizeReport(status, sections),
    [reportOverride, status, sections],
  );

  const canSubmit = !isLocked && (reportOverride ? reportOverride.canSubmit : (status?.canSubmit ?? false));
  const missingCount = useMemo(() => (canSubmit ? 0 : countMissingItems(report)), [canSubmit, report]);

  const submissionReference =
    lastSubmitted?.submissionReference ??
    form?.submissionReference ??
    status?.submissionReference ??
    null;

  const submittedAt =
    lastSubmitted?.submittedAt ??
    form?.submittedAt ??
    status?.submittedAt ??
    null;

  const adminRemarks = form?.adminRemarks ?? status?.adminRemarks ?? null;

  const setActiveSection = useCallback((code: SectionCode) => setActiveSectionState(code), []);

  const navigateToSection = useCallback((code: SectionCode, focusField?: string) => {
    setActiveSectionState(code);
    if (focusField) {
      setPendingFocusField(focusField);
    }
  }, []);

  const clearPendingFocusField = useCallback(() => setPendingFocusField(null), []);

  const applyReport = useCallback((nextReport: SubmissionReport) => {
    setReportOverride(nextReport);
  }, []);

  const submit = useCallback(async (): Promise<SubmitResponse> => {
    if (submittingRef.current) {
      throw new SubmitFormError('conflict', 'Submission is already in progress.');
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await supplierFormService.submitForm();
      setLastSubmitted(result);
      setDirty(false);
      // Refresh form & status in background so locked state, reference, and 100% progress stay in sync.
      try {
        const [s, f] = await Promise.all([supplierFormService.getFormStatus(), supplierFormService.getForm()]);
        setStatus(s);
        setForm(f);
        setReportOverride(null);
      } catch {
        // Keep lastSubmitted visible even if the follow-up refresh fails transiently.
      }
      return result;
    } catch (err: unknown) {
      if (err instanceof SubmitFormError && err.kind === 'validation' && err.report) {
        setReportOverride(err.report);
      }
      throw err;
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, []);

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
    canSubmit,
    report,
    missingCount,
    missingSections: status?.missingSections ?? [],
    submissionReference,
    submittedAt,
    adminRemarks,
    isResubmission,
    isSubmitting,
    lastSubmitted,
    submit,
    applyReport,
    firstIncompleteSection,
    activeSection: activeSection ?? firstIncompleteSection,
    setActiveSection,
    navigateToSection,
    pendingFocusField,
    clearPendingFocusField,
    isDirty,
    setDirty,
  };
}

export default useSupplierForm;
