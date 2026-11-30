import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthLayout from '../../components/common/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { authService, type ApiError } from '../../services/authService';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Minimum 8 characters')
      .max(64, 'Maximum 64 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must differ from current password',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export default function ChangeDefaultPassword() {
  usePageTitle('Create Your Password | SupplierKYC Connect');
  const { updateToken, logout } = useAuth();
  const navigate = useNavigate();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Block browser back button from returning to login
  useEffect(() => {
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const currentPasswordValue = watch('currentPassword') || '';
  const newPasswordValue = watch('newPassword') || '';
  const confirmPasswordValue = watch('confirmPassword') || '';

  // Real-time rules checklist
  const hasMinLength = newPasswordValue.length >= 8 && newPasswordValue.length <= 64;
  const hasUpper = /[A-Z]/.test(newPasswordValue);
  const hasLower = /[a-z]/.test(newPasswordValue);
  const hasDigit = /[0-9]/.test(newPasswordValue);
  const isDifferent = newPasswordValue.length > 0 && newPasswordValue !== currentPasswordValue;
  const isMatching = newPasswordValue.length > 0 && newPasswordValue === confirmPasswordValue;

  const allRulesPassed =
    hasMinLength && hasUpper && hasLower && hasDigit && isDifferent && isMatching && currentPasswordValue.length > 0;

  // Strength calculation
  const strengthScore = [hasMinLength, hasUpper, hasLower, hasDigit].filter(Boolean).length;
  const strengthPercent = (strengthScore / 4) * 100;
  const strengthLabel =
    strengthScore <= 1 ? 'Weak' : strengthScore === 2 ? 'Fair' : strengthScore === 3 ? 'Good' : 'Strong';
  const strengthColor =
    strengthScore <= 1 ? 'error' : strengthScore === 2 ? 'warning' : strengthScore === 3 ? 'info' : 'success';

  const onSubmit = async (data: ChangePasswordFormValues) => {
    setServerError(null);
    try {
      const response = await authService.changeDefaultPassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      // Update token in AuthContext
      updateToken(response.token, false);
      setIsSuccess(true);

      setTimeout(() => {
        navigate('/supplier/dashboard', { replace: true });
      }, 1500);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: {
            data?: ApiError & { errors?: Array<{ message: string }> };
          };
        };
        const errorMsg =
          axiosErr.response?.data?.errors?.[0]?.message ||
          axiosErr.response?.data?.message ||
          'Failed to update password. Please check your credentials.';
        setServerError(errorMsg);
      } else {
        setServerError('Network error. Please try again.');
      }
    }
  };

  const handleSignOut = async () => {
    await authService.logout();
    logout();
    navigate('/supplier/login', { replace: true });
  };

  return (
    <AuthLayout
      heading="Create Your Password"
      subtitle="For your security, replace the temporary password before you continue"
    >
      {/* 2-Step Progress Indicator */}
      <Box sx={{ mb: 2.5, px: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: 'text.secondary',
              fontSize: '0.85rem',
            }}
          >
            <Box
              sx={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                bgcolor: 'action.selected',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              ✓
            </Box>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              1. Sign In
            </Typography>
          </Box>
          <Box sx={{ width: 32, height: 2, bgcolor: 'primary.main' }} />
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: 'primary.main',
              fontSize: '0.85rem',
            }}
          >
            <Box
              sx={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              2
            </Box>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>
              2. Set New Password
            </Typography>
          </Box>
        </Stack>
      </Box>

      {isSuccess ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <TaskAltIcon color="success" sx={{ fontSize: 56, mb: 1.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            Password Updated
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Your new password has been set. Redirecting to your dashboard...
          </Typography>
        </Box>
      ) : (
        <>
          {serverError && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {serverError}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <TextField
              label="Current (Temporary) Password"
              type={showCurrent ? 'text' : 'password'}
              fullWidth
              size="small"
              autoComplete="current-password"
              error={Boolean(errors.currentPassword)}
              helperText={errors.currentPassword?.message}
              disabled={isSubmitting}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showCurrent ? 'Hide password' : 'Show password'}
                        onClick={() => setShowCurrent((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showCurrent ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              {...register('currentPassword')}
            />

            <TextField
              label="New Password"
              type={showNew ? 'text' : 'password'}
              fullWidth
              size="small"
              autoComplete="new-password"
              error={Boolean(errors.newPassword)}
              helperText={errors.newPassword?.message}
              disabled={isSubmitting}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showNew ? 'Hide password' : 'Show password'}
                        onClick={() => setShowNew((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showNew ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              {...register('newPassword')}
            />

            {/* Password strength meter */}
            {newPasswordValue.length > 0 && (
              <Box sx={{ mt: -0.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    Password Strength
                  </Typography>
                  <Typography variant="caption" color={`${strengthColor}.main`} sx={{ fontWeight: 600 }}>
                    {strengthLabel}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={strengthPercent}
                  color={strengthColor}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            )}

            {/* Live rules checklist */}
            <Stack spacing={0.5} sx={{ bgcolor: 'action.hover', p: 1.5, borderRadius: 2 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                Password Rules:
              </Typography>
              {[
                { label: 'At least 8 characters (max 64)', met: hasMinLength },
                { label: 'At least one uppercase letter (A-Z)', met: hasUpper },
                { label: 'At least one lowercase letter (a-z)', met: hasLower },
                { label: 'At least one number (0-9)', met: hasDigit },
                { label: 'Must differ from temporary password', met: isDifferent },
                { label: 'Matches confirmation password', met: isMatching },
              ].map((req, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {req.met ? (
                    <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                  ) : (
                    <RadioButtonUncheckedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                  )}
                  <Typography
                    variant="caption"
                    color={req.met ? 'text.primary' : 'text.secondary'}
                    sx={{ fontWeight: req.met ? 600 : 400 }}
                  >
                    {req.label}
                  </Typography>
                </Box>
              ))}
            </Stack>

            <TextField
              label="Confirm New Password"
              type={showConfirm ? 'text' : 'password'}
              fullWidth
              size="small"
              autoComplete="new-password"
              error={Boolean(errors.confirmPassword)}
              helperText={errors.confirmPassword?.message}
              disabled={isSubmitting}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showConfirm ? 'Hide password' : 'Show password'}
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
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={!allRulesPassed || isSubmitting}
              sx={{ mt: 1 }}
            >
              {isSubmitting ? <CircularProgress size={22} color="inherit" /> : 'Set Password and Continue'}
            </Button>

            <Box sx={{ mt: 1, textAlign: 'center' }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => void handleSignOut()}
                sx={{ color: 'text.secondary', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Sign out
              </Link>
            </Box>
          </Box>
        </>
      )}
    </AuthLayout>
  );
}
