import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LockResetIcon from '@mui/icons-material/LockReset';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminUserService } from '../../../services/adminUserService';
import { AdminUserApiError, type AdminUserItem } from '../../../types/adminUser';
import { copyToClipboard } from '../../../utils/clipboard';
import PasswordStrengthChecklist from './PasswordStrengthChecklist';

const makeResetSchema = (userName: string) =>
  z
    .object({
      newPassword: z
        .string()
        .min(8, 'Password must be at least 8 characters.')
        .max(64, 'Password must not exceed 64 characters.')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
        .regex(/[0-9]/, 'Password must contain at least one digit.')
        .regex(/[^A-Za-z0-9]/, 'Password must contain at least one symbol.'),
      confirmPassword: z.string().min(1, 'Please confirm the new password.'),
    })
    .refine((data) => data.newPassword.toLowerCase() !== userName.trim().toLowerCase(), {
      path: ['newPassword'],
      message: 'Password must not be the same as the user name.',
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Passwords do not match.',
    });

type ResetFormValues = {
  newPassword: string;
  confirmPassword: string;
};

interface ResetPasswordDialogProps {
  open: boolean;
  user: AdminUserItem | null;
  onClose: () => void;
  onSuccess: (user: AdminUserItem) => void;
}

export default function ResetPasswordDialog({
  open,
  user,
  onClose,
  onSuccess,
}: ResetPasswordDialogProps) {
  const submittingRef = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = makeResetSchema(user?.userName ?? '');

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const watchedPassword = useWatch({ control, name: 'newPassword' }) ?? '';

  useEffect(() => {
    if (!open) {
      reset({ newPassword: '', confirmPassword: '' });
      setShowPassword(false);
      setShowConfirm(false);
      setCopied(false);
      setServerError(null);
      submittingRef.current = false;
    }
  }, [open, reset]);

  const handleClose = () => {
    if (isSubmitting) return;
    reset({ newPassword: '', confirmPassword: '' });
    onClose();
  };

  const handleGenerate = async () => {
    if (generating || isSubmitting) return;
    setGenerating(true);
    setServerError(null);
    try {
      const generated = await adminUserService.generatePassword();
      setValue('newPassword', generated, { shouldValidate: true, shouldDirty: true });
      setValue('confirmPassword', generated, { shouldValidate: true, shouldDirty: true });
      setShowPassword(true);
      setCopied(false);
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to generate password.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!watchedPassword) return;
    const ok = await copyToClipboard(watchedPassword);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const onSubmit = async (values: ResetFormValues) => {
    if (!user || submittingRef.current) return;
    submittingRef.current = true;
    setServerError(null);
    try {
      await adminUserService.resetPassword(user.id, { newPassword: values.newPassword });
      reset({ newPassword: '', confirmPassword: '' });
      onSuccess(user);
    } catch (err: unknown) {
      if (err instanceof AdminUserApiError) {
        setServerError(err.message);
      } else {
        setServerError('Failed to reset password. Please try again.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="reset-admin-pwd-title"
      data-testid="reset-password-dialog"
    >
      <DialogTitle id="reset-admin-pwd-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <LockResetIcon color="primary" aria-hidden />
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          Reset Password — {user?.userName}
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          <Stack spacing={2}>
            {serverError && (
              <Alert severity="error" role="alert">
                {serverError}
              </Alert>
            )}

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={
                  generating ? <CircularProgress size={14} color="inherit" /> : <AutoFixHighIcon />
                }
                onClick={() => void handleGenerate()}
                disabled={generating || isSubmitting}
                data-testid="reset-generate-password-btn"
              >
                Generate strong password
              </Button>
              <Tooltip title={copied ? 'Copied!' : 'Copy password'}>
                <span>
                  <Button
                    variant="outlined"
                    size="small"
                    color={copied ? 'success' : 'inherit'}
                    startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                    onClick={() => void handleCopy()}
                    disabled={!watchedPassword || isSubmitting}
                    data-testid="reset-copy-password-btn"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </span>
              </Tooltip>
            </Stack>

            <TextField
              label="New Password"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              size="small"
              required
              autoComplete="new-password"
              disabled={isSubmitting}
              error={Boolean(errors.newPassword)}
              helperText={errors.newPassword?.message}
              {...register('newPassword')}
              slotProps={{
                htmlInput: { 'data-testid': 'reset-new-password-input' },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              label="Confirm New Password"
              type={showConfirm ? 'text' : 'password'}
              fullWidth
              size="small"
              required
              autoComplete="new-password"
              disabled={isSubmitting}
              error={Boolean(errors.confirmPassword)}
              helperText={errors.confirmPassword?.message}
              {...register('confirmPassword')}
              slotProps={{
                htmlInput: { 'data-testid': 'reset-confirm-password-input' },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        onClick={() => setShowConfirm((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showConfirm ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <PasswordStrengthChecklist
              password={watchedPassword}
              userName={user?.userName ?? ''}
            />

            <Alert severity="info">
              Share the password with the user securely. It cannot be viewed again.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!isValid || isSubmitting}
            sx={{ minWidth: 130 }}
            data-testid="reset-password-submit-btn"
          >
            {isSubmitting ? <CircularProgress size={18} color="inherit" /> : 'Reset Password'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
