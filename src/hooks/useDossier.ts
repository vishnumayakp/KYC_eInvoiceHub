import { useCallback, useEffect, useState } from 'react';
import { adminVerificationService } from '../services/adminVerificationService';
import {
  AdminApiError,
  type FullDossierResponse,
  type RiskFlag,
  type SectionIData,
} from '../types/adminReview';
import type { OverallStatus } from '../types/supplierForm';

export interface UseDossierResult {
  dossier: FullDossierResponse | null;
  loading: boolean;
  error: string | null;
  status: OverallStatus;
  version: string;
  riskFlags: RiskFlag[];
  isReadOnly: boolean;
  transitionedToUnderReview: boolean;
  staleVersionMessage: string | null;
  clearStaleVersion: () => void;
  refresh: () => Promise<void>;
  saveSectionI: (dto: SectionIData) => Promise<SectionIData>;
}

export function useDossier(supplierId: number): UseDossierResult {
  const [dossier, setDossier] = useState<FullDossierResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transitionedToUnderReview, setTransitionedToUnderReview] = useState(false);
  const [staleVersionMessage, setStaleVersionMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!Number.isFinite(supplierId) || supplierId <= 0) {
      setError('Invalid supplier ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setStaleVersionMessage(null);
    try {
      const data = await adminVerificationService.getFullDossier(supplierId);
      setDossier(data);
      if (data.statusTransitionedToUnderReview) {
        setTransitionedToUnderReview(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load supplier dossier.');
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveSectionI = useCallback(
    async (dto: SectionIData): Promise<SectionIData> => {
      try {
        const saved = await adminVerificationService.saveSectionI(supplierId, {
          ...dto,
          version: dossier?.sectionI.version ?? dto.version,
        });
        setDossier((prev) => (prev ? { ...prev, sectionI: saved } : prev));
        setStaleVersionMessage(null);
        return saved;
      } catch (err: unknown) {
        if (err instanceof AdminApiError && err.statusCode === 409 && err.code === 'SECTION_CHANGED') {
          setStaleVersionMessage(
            err.message || 'Section I was updated by another admin. Reload the latest version before saving.',
          );
        }
        throw err;
      }
    },
    [supplierId, dossier?.sectionI.version],
  );

  const status: OverallStatus = dossier?.status ?? 'Draft';
  const version = dossier?.sectionI.version ?? '0';
  const riskFlags = dossier?.riskFlags ?? [];
  const isReadOnly = dossier?.isReadOnly ?? (status === 'Approved' || status === 'Rejected');

  return {
    dossier,
    loading,
    error,
    status,
    version,
    riskFlags,
    isReadOnly,
    transitionedToUnderReview,
    staleVersionMessage,
    clearStaleVersion: () => setStaleVersionMessage(null),
    refresh,
    saveSectionI,
  };
}

export default useDossier;
