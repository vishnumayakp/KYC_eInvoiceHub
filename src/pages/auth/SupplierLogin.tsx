import { useEffect, useState, type KeyboardEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthLayout from '../../components/common/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { authService, type ApiError } from '../../services/authService';

const supplierLoginSchema = z.object({
  supplierCode: z.string().min(1, 'Supplier ID is required').trim(),
  password: z.string().min(1, 'Password is required'),
});

type SupplierLoginFormValues = z.infer<typeof supplierLoginSchema>;

interface ErrorState {
  severity: 'error' | 'warning';
  message: string;
}

export default function SupplierLogin() {
  usePageTitle('Supplier Sign In | SupplierKYC Connect');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [errorState, setErrorState] = useState<ErrorState | null>(null);
  const [forgotDialogOpen, setForgotDialogOpen] = useState(false);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      setSessionExpiredNotice(true);
    }
  }, [location.search]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SupplierLoginFormValues>({
    resolver: zodResolver(supplierLoginSchema),
    defaultValues: {
      supplierCode: '',
      password: '',
    },
  });

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  const onSubmit = async (data: SupplierLoginFormValues) => {
    setErrorState(null);
    setSessionExpiredNotice(false);

    try {
      const response = await authService.supplierLogin({
        supplierCode: data.supplierCode.trim(),
        password: data.password,
      });

      login({
        token: response.token,
        role: 'Supplier',
        supplierCode: response.supplier.supplierCode,
        username: response.supplier.username,
        isDefaultPassword: response.isDefaultPassword,
      });

      if (response.isDefaultPassword) {
        navigate('/supplier/change-password', { replace: true });
      } else {
        navigate('/supplier/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: {
            status?: number;
            data?: ApiError;
          };
        };

        const status = axiosErr.response?.status;
        const apiData = axiosErr.response?.data;

        if (status === 429) {
          setErrorState({
            severity: 'warning',
            message:
              apiData?.message ||
              `Account is locked due to too many failed attempts. Please try again in ${apiData?.remainingMinutes ?? 15} minute(s).`,
          });
        } else if (status === 403 && apiData?.code === 'TEMP_PASSWORD_EXPIRED') {
          setErrorState({
            severity: 'warning',
            message:
              apiData.message ||
              'Your temporary password has expired. Please contact Safari Hypermarket to receive a new one.',
          });
        } else if (status === 401) {
          setErrorState({
            severity: 'error',
            message: apiData?.message || 'Invalid Supplier ID or password',
          });
        } else {
          setErrorState({
            severity: 'error',
            message: apiData?.message || 'Unable to connect to the authentication server. Please try again.',
          });
        }
      } else {
        setErrorState({
          severity: 'error',
          message: 'Network error. Please check your connection and try again.',
        });
      }
    }
  };

  return (
    <AuthLayout
      portal="supplier"
      heading="Supplier Sign In"
      subtitle="Use the Supplier ID and temporary password issued by Safari Hypermarket"
    >
      {sessionExpiredNotice && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Session expired. Please sign in again.
        </Alert>
      )}

      {errorState && (
        <Alert severity={errorState.severity} sx={{ mb: 2 }}>
          {errorState.message}
        </Alert>
      )}

      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}
      >
        <TextField
          label="Supplier ID"
          fullWidth
          size="small"
          autoFocus
          autoComplete="username"
          error={Boolean(errors.supplierCode)}
          helperText={errors.supplierCode?.message}
          disabled={isSubmitting}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <BadgeOutlinedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            },
          }}
          {...register('supplierCode')}
        />

        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          fullWidth
          size="small"
          autoComplete="current-password"
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyDown}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
          disabled={isSubmitting}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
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
          {...register('password')}
        />

        {capsLockActive && (
          <Alert severity="warning" sx={{ py: 0.25, px: 1.5, fontSize: '0.8rem' }}>
            Caps Lock is ON
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          disabled={isSubmitting}
          sx={{ mt: 0.5 }}
        >
          {isSubmitting ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
        </Button>

        {/* Info note */}
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', px: 1, mt: 0.5 }}>
          First time here? Log in with your temporary password. You will be asked to create your own password.
        </Typography>

        {/* Forgot password dialog button */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
          <Link
            component="button"
            type="button"
            variant="body2"
            onClick={() => setForgotDialogOpen(true)}
            sx={{ color: 'text.secondary', textDecoration: 'underline', cursor: 'pointer' }}
          >
            Forgot password?
          </Link>

          <Link
            component={RouterLink}
            to="/admin/login"
            variant="body2"
            sx={{ color: 'primary.main', fontWeight: 600 }}
          >
            Admin login &rarr;
          </Link>
        </Box>
      </Box>

      {/* Forgot Password modal */}
      <Dialog
        open={forgotDialogOpen}
        onClose={() => setForgotDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Reset Password</DialogTitle>
        <DialogContent>
          <DialogContentText variant="body2" color="text.secondary">
            Please contact Safari Hypermarket LLC. The administrator will issue you a new temporary password.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setForgotDialogOpen(false)} variant="contained" size="small">
            Understood
          </Button>
        </DialogActions>
      </Dialog>
    </AuthLayout>
  );
}
