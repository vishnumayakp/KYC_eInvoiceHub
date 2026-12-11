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
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminUserService } from '../../../services/adminUserService';
import {
  ADMIN_USERNAME_REGEX,
  AdminUserApiError,
  type AdminUserItem,
} from '../../../types/adminUser';
import { copyToClipboard } from '../../../utils/clipboard';
import PasswordStrengthChecklist from './PasswordStrengthChecklist';

const createAdminUserSchema = z
  .object({
    userName: z
      .string()
      .trim()
      .min(4, 'User name must be at least 4 characters.')
      .max(50, 'User name must not exceed 50 characters.')
      .regex(
        ADMIN_USERNAME_REGEX,
        'User name may contain only letters, digits, dot, underscore, and hyphen.',
      ),
    fullName: z.string().trim().max(200, 'Full name must not exceed 200 characters.').optional(),
    role: z.enum(['Admin', 'User']),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(64, 'Password must not exceed 64 characters.')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
      .regex(/[0-9]/, 'Password must contain at least one digit.')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one symbol.'),
    confirmPassword: z.string().min(1, 'Please confirm the password.'),
  })
  .refine(
    (data) => data.password.toLowerCase() !== data.userName.trim().toLowerCase(),
    {
      path: ['password'],
      message: 'Password must not be the same as the user name.',
    },
  )
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type CreateAdminFormValues = z.infer<typeof createAdminUserSchema>;

interface AddUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (created: AdminUserItem) => void;
}

export default function AddUserDialog({ open, onClose, onSuccess }: AddUserDialogProps) {
  const submittingRef = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<CreateAdminFormValues>({
    resolver: zodResolver(createAdminUserSchema),
    mode: 'onChange',
    defaultValues: {
      userName: '',
      fullName: '',
      role: 'User',
      password: '',
      confirmPassword: '',
    },
  });

  const watchedUserName = useWatch({ control, name: 'userName' }) ?? '';
  const watchedPassword = useWatch({ control, name: 'password' }) ?? '';

  // Clear all form fields (including passwords) whenever dialog closes
  useEffect(() => {
    if (!open) {
      reset({ userName: '', fullName: '', role: 'User', password: '', confirmPassword: '' });
      setShowPassword(false);
      setShowConfirm(false);
      setCopied(false);
      setServerError(null);
      submittingRef.current = false;
    }
  }, [open, reset]);

  const handleClose = () => {
    if (isSubmitting) return;
    reset({ userName: '', fullName: '', password: '', confirmPassword: '' });
    onClose();
  };

  const handleGenerate = async () => {
    if (generating || isSubmitting) return;
    setGenerating(true);
    setServerError(null);
    try {
      const generated = await adminUserService.generatePassword();
      setValue('password', generated, { shouldValidate: true, shouldDirty: true });
      setValue('confirmPassword', generated, { shouldValidate: true, shouldDirty: true });
      setShowPassword(true);
      setCopied(false);
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to generate password.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!watchedPassword) return;
    const ok = await copyToClipboard(watchedPassword);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const onSubmit = async (values: CreateAdminFormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setServerError(null);

    try {
      const created = await adminUserService.create({
        userName: values.userName.trim(),
        password: values.password,
        fullName: values.fullName?.trim() || undefined,
        role: values.role,
      });
      reset({ userName: '', fullName: '', role: 'User', password: '', confirmPassword: '' });
      onSuccess(created);
    } catch (err: unknown) {
      if (err instanceof AdminUserApiError) {
        if (err.code === 'USERNAME_EXISTS') {
          setError('userName', { type: 'server', message: err.message });
        } else if (err.fieldErrors) {
          for (const [field, messages] of Object.entries(err.fieldErrors)) {
            if (field === 'userName' || field === 'password' || field === 'fullName') {
              setError(field, { type: 'server', message: messages[0] });
            }
          }
          setServerError(err.message);
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Failed to create admin user. Please try again.');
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
      aria-labelledby="add-admin-user-title"
      data-testid="add-user-dialog"
    >
      <DialogTitle id="add-admin-user-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonAddAlt1Icon color="primary" aria-hidden />
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          Add Admin User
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

            <TextField
              label="User Name"
              fullWidth
              size="small"
              required
              autoComplete="off"
              disabled={isSubmitting}
              error={Boolean(errors.userName)}
              helperText={
                errors.userName?.message ?? '4–50 characters: letters, digits, dot, underscore, or hyphen'
              }
              {...register('userName')}
              slotProps={{ htmlInput: { 'data-testid': 'add-user-username-input' } }}
            />

            <TextField
              label="Full Name (optional)"
              fullWidth
              size="small"
              autoComplete="off"
              disabled={isSubmitting}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName?.message}
              {...register('fullName')}
              slotProps={{ htmlInput: { 'data-testid': 'add-user-fullname-input' } }}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Role"
                  fullWidth
                  size="small"
                  required
                  disabled={isSubmitting}
                  error={Boolean(errors.role)}
                  helperText={
                    field.value === 'Admin'
                      ? 'Admin: Full access to manage suppliers, review KYC forms, and manage admin users.'
                      : 'User: Can add/import suppliers and manage the Review Queue.'
                  }
                  slotProps={{
                    htmlInput: { 'data-testid': 'add-user-role-input' },
                    select: { 'aria-label': 'Role' },
                  }}
                  data-testid="add-user-role-select"
                >
                  <MenuItem value="User">User (Review & View)</MenuItem>
                  <MenuItem value="Admin">Admin (Full access)</MenuItem>
                </TextField>
              )}
            />

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={
                  generating ? <CircularProgress size={14} color="inherit" /> : <AutoFixHighIcon />
                }
                onClick={() => void handleGenerate()}
                disabled={generating || isSubmitting}
                data-testid="generate-password-btn"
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
                    onClick={() => void handleCopyPassword()}
                    disabled={!watchedPassword || isSubmitting}
                    data-testid="copy-generated-password-btn"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </span>
              </Tooltip>
            </Stack>

            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              size="small"
              required
              autoComplete="new-password"
              disabled={isSubmitting}
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              {...register('password')}
              slotProps={{
                htmlInput: { 'data-testid': 'add-user-password-input' },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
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
              label="Confirm Password"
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
                htmlInput: { 'data-testid': 'add-user-confirm-password-input' },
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

            <PasswordStrengthChecklist password={watchedPassword} userName={watchedUserName} />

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
            sx={{ minWidth: 120 }}
            data-testid="add-user-submit-btn"
          >
            {isSubmitting ? <CircularProgress size={18} color="inherit" /> : 'Create User'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
