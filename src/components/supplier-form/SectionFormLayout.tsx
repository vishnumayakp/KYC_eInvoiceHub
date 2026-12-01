import { useEffect, useRef } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SaveIcon from '@mui/icons-material/Save';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { FieldErrors, FieldValues } from 'react-hook-form';
import { formatSavedTime } from './SectionCard';
import LoadingState from '../common/LoadingState';

interface SectionFormLayoutProps<T extends FieldValues> {
  title: string;
  subtitle?: string;
  lastSavedAt: string | null;
  loading: boolean;
  saving: boolean;
  isDirty: boolean;
  isLocked: boolean;
  saveSuccess: boolean;
  setSaveSuccess: (val: boolean) => void;
  errorBanner: string | null;
  concurrencyError: boolean;
  onReload: () => void;
  onSave: () => void;
  onSaveAndNext?: () => void;
  errors: FieldErrors<T>;
  serverWarnings?: Record<string, string[]>;
  children: React.ReactNode;
}

export default function SectionFormLayout<T extends FieldValues>({
  lastSavedAt,
  loading,
  saving,
  isDirty,
  isLocked,
  saveSuccess,
  setSaveSuccess,
  errorBanner,
  concurrencyError,
  onReload,
  onSave,
  onSaveAndNext,
  errors,
  serverWarnings,
  children,
}: SectionFormLayoutProps<T>) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const errorKeys = Object.keys(errors);
  const firstErrorKey = errorKeys[0];

  // Move focus to the first invalid field when validation fails
  useEffect(() => {
    if (!firstErrorKey || !formRef.current) return;
    const target = formRef.current.querySelector<HTMLElement>(
      `[name="${CSS.escape(firstErrorKey)}"], [aria-invalid="true"]`,
    );
    if (target && typeof target.focus === 'function') {
      target.focus();
    }
  }, [firstErrorKey, errorBanner]);

  if (loading) {
    return <LoadingState variant="form" />;
  }

  return (
    <Box
      ref={formRef}
      component="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      {/* Concurrency Error Prompt */}
      {concurrencyError && (
        <Alert
          severity="warning"
          role="alert"
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={onReload}>
              Reload Section
            </Button>
          }
        >
          {errorBanner}
        </Alert>
      )}

      {/* Validation / Generic Error Summary Alert */}
      {!concurrencyError && errorBanner && (
        <Alert severity="error" role="alert" aria-live="assertive" sx={{ mb: 2.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {errorBanner}
          </Typography>
          {errorKeys.length > 0 && (
            <Box component="ul" sx={{ pl: 2, mb: 0, mt: 0.5 }}>
              {errorKeys.map((key) => (
                <li key={key}>
                  <Typography variant="caption" color="error">
                    {(errors[key]?.message as string) || key}
                  </Typography>
                </li>
              ))}
            </Box>
          )}
        </Alert>
      )}

      {children}

      {/* Non-blocking Server Warnings after Save */}
      {serverWarnings && Object.keys(serverWarnings).length > 0 && (
        <Alert severity="info" sx={{ mt: 2.5 }} data-testid="server-warnings-alert">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Cross-section notices:
          </Typography>
          <Box component="ul" sx={{ pl: 2, mb: 0, mt: 0.5 }}>
            {Object.entries(serverWarnings).flatMap(([field, msgs]) =>
              msgs.map((msg, idx) => (
                <li key={`${field}-${idx}`}>
                  <Typography variant="caption">{msg}</Typography>
                </li>
              )),
            )}
          </Box>
        </Alert>
      )}

      {/* Sticky Save Bar */}
      <Box
        sx={{
          mt: 3,
          pt: 2,
          borderTop: 1,
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box aria-live="polite">
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Last saved: {formatSavedTime(lastSavedAt)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            <Box component="span" sx={{ color: 'error.main', fontWeight: 700 }}>
              *
            </Box>{' '}
            Mandatory fields
          </Typography>
          {isDirty && !isLocked && (
            <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 700, display: 'block' }}>
              &bull; Unsaved changes
            </Typography>
          )}
          {saveSuccess && !isDirty && (
            <Typography
              variant="caption"
              sx={{
                color: 'success.main',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                mt: 0.25,
              }}
            >
              <CheckCircleIcon sx={{ fontSize: 14 }} /> Saved just now
            </Typography>
          )}
        </Box>

        {!isLocked && (
          <Stack direction="row" spacing={1.5}>
            <Button
              type="button"
              variant="outlined"
              startIcon={
                saving ? (
                  <CircularProgress size={16} />
                ) : saveSuccess && !isDirty ? (
                  <CheckCircleIcon color="success" />
                ) : (
                  <SaveIcon />
                )
              }
              onClick={onSave}
              disabled={saving}
            >
              Save Section
            </Button>
            {onSaveAndNext && (
              <Button
                type="button"
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={onSaveAndNext}
                disabled={saving}
              >
                Save &amp; Next
              </Button>
            )}
          </Stack>
        )}
      </Box>

      <Snackbar
        open={saveSuccess}
        autoHideDuration={3000}
        onClose={() => setSaveSuccess(false)}
        message="Section saved successfully"
      />
    </Box>
  );
}
