import { useState, type KeyboardEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Link,
  TextField,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AuthLayout from '../../components/common/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import usePageTitle from '../../hooks/usePageTitle';

const adminLoginSchema = z.object({
  usernameOrEmail: z.string().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export default function AdminLogin() {
  usePageTitle('Admin Sign In');
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionOutdated = searchParams.get('reason') === 'session_outdated';
  const sessionExpired = searchParams.get('expired') === 'true';

  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleKeyEvent = (e: KeyboardEvent<HTMLDivElement>) => {
    setCapsLockActive(Boolean(e.getModifierState && e.getModifierState('CapsLock')));
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      usernameOrEmail: '',
      password: '',
    },
  });

  const onSubmit = async (data: AdminLoginFormValues) => {
    setServerError(null);
    try {
      const result = await authService.adminLogin({
        usernameOrEmail: data.usernameOrEmail.trim(),
        password: data.password,
      });
      const resolvedRole = result.role === 'User' ? 'User' : 'Admin';
      login({
        token: result.token,
        role: resolvedRole,
        username: result.username,
        isDefaultPassword: false,
      });
      navigate('/admin/dashboard', { replace: true });
    } catch (err: unknown) {
      const apiMessage =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setServerError(apiMessage || 'Invalid credentials or server unreachable.');
    }
  };

  return (
    <AuthLayout
      portal="admin"
      heading="Admin Sign In"
      showStatusFooter={false}
    >
      {sessionOutdated && !serverError && (
        <Alert severity="warning" sx={{ mb: 2.5 }} data-testid="session-outdated-alert">
          Your access changed. Please sign in again.
        </Alert>
      )}

      {sessionExpired && !sessionOutdated && !serverError && (
        <Alert severity="info" sx={{ mb: 2.5 }}>
          Your session has expired. Please sign in again.
        </Alert>
      )}

      {serverError && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {serverError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
        <TextField
          label="Username or Email"
          fullWidth
          size="small"
          autoComplete="username"
          error={Boolean(errors.usernameOrEmail)}
          helperText={errors.usernameOrEmail?.message}
          disabled={isSubmitting}
          {...register('usernameOrEmail')}
        />

        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          fullWidth
          size="small"
          autoComplete="current-password"
          onKeyDown={handleKeyEvent}
          onKeyUp={handleKeyEvent}
          error={Boolean(errors.password)}
          helperText={errors.password?.message}
          disabled={isSubmitting}
          {...register('password')}
          slotProps={{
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
          sx={{ mt: 1 }}
        >
          {isSubmitting ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
        </Button>

        <Box sx={{ mt: 1.5, textAlign: 'center' }}>
          <Link component={RouterLink} to="/login" variant="body2" sx={{ color: 'primary.main', fontWeight: 600 }}>
            Switch to Supplier Login &rarr;
          </Link>
        </Box>
      </Box>
    </AuthLayout>
  );
}
