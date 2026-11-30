import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import { useSupplierFormContext } from '../context/SupplierFormContext';
import type { SectionCode } from '../types/supplierForm';

interface UseSectionFormOptions<T extends FieldValues> {
  sectionCode: SectionCode;
  schema: ZodType<T>;
  defaultValues: DefaultValues<T>;
  loadFn: () => Promise<T>;
  saveFn: (data: T) => Promise<T>;
  onSuccessNext?: () => void;
}

export function useSectionForm<T extends FieldValues>({
  sectionCode,
  schema,
  defaultValues,
  loadFn,
  saveFn,
  onSuccessNext,
}: UseSectionFormOptions<T>) {
  const { isLocked, refresh: refreshGlobalForm, setDirty: setGlobalDirty } = useSupplierFormContext();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [concurrencyError, setConcurrencyError] = useState(false);
  const [serverWarnings, setServerWarnings] = useState<Record<string, string[]>>({});

  const form = useForm<T>({
    resolver: zodResolver(schema as Parameters<typeof zodResolver>[0]) as Resolver<T>,
    defaultValues,
    mode: 'onTouched',
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isDirty, errors },
  } = form;

  const loadFnRef = useRef(loadFn);
  loadFnRef.current = loadFn;

  // Sync section-level dirty state to global context (for beforeunload and stepper guard)
  useEffect(() => {
    setGlobalDirty(isDirty);
    return () => setGlobalDirty(false);
  }, [isDirty, setGlobalDirty]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    setConcurrencyError(false);
    try {
      const data = await loadFnRef.current();
      reset(data);
    } catch {
      setErrorBanner('Failed to load section data. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    void loadData();
  }, [loadData, sectionCode]);

  const onSave = async (data: T, moveNext = false) => {
    if (isLocked) return;
    setSaving(true);
    setErrorBanner(null);
    setConcurrencyError(false);
    try {
      const updated = await saveFn(data);
      const warningsObj = (updated as { warnings?: Record<string, string[]> })?.warnings ?? {};
      setServerWarnings(warningsObj);
      reset(updated);
      setSaveSuccess(true);
      await refreshGlobalForm();
      if (moveNext && onSuccessNext) {
        onSuccessNext();
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { status: number; data?: { code?: string; message?: string; errors?: Record<string, string[]> } };
        };
        if (axiosErr.response?.status === 409) {
          setConcurrencyError(true);
          setErrorBanner('This section was modified in another session. Please reload to see the latest data.');
        } else if (axiosErr.response?.status === 403) {
          setErrorBanner('Your form has been submitted and is locked while under review.');
        } else if (axiosErr.response?.status === 400 && axiosErr.response.data?.errors) {
          const serverErrors = axiosErr.response.data.errors;
          Object.keys(serverErrors).forEach((field) => {
            setError(field as Path<T>, { message: serverErrors[field][0] });
          });
          setErrorBanner('Please review the highlighted errors below before saving.');
        } else {
          setErrorBanner(axiosErr.response?.data?.message || 'Failed to save section. Please try again.');
        }
      } else {
        setErrorBanner('Network error occurred while saving.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOnly = handleSubmit((data) => onSave(data as T, false));
  const handleSaveAndNext = handleSubmit((data) => onSave(data as T, true));

  return {
    form,
    loading,
    saving,
    saveSuccess,
    setSaveSuccess,
    errorBanner,
    concurrencyError,
    reload: loadData,
    handleSaveOnly,
    handleSaveAndNext,
    errors,
    isDirty,
    isLocked,
    sectionCode,
    serverWarnings,
  };
}
