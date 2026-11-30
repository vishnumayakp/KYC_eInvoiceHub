import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { adminSupplierService } from '../../services/adminSupplierService';
import type { CreatedCredentials } from '../../types/supplier';

const formulaRegex = /^[=+\-@]/;

const addSupplierSchema = z.object({
  supplierCode: z
    .string()
    .trim()
    .min(1, 'Supplier ID / Code is required')
    .max(100, 'Supplier ID cannot exceed 100 characters')
    .refine((val) => !formulaRegex.test(val), 'Supplier ID cannot start with =, +, -, or @'),
  username: z
    .string()
    .trim()
    .min(1, 'Username / Company Name is required')
    .max(150, 'Username cannot exceed 150 characters')
    .refine((val) => !formulaRegex.test(val), 'Username cannot start with =, +, -, or @'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .max(200, 'Email cannot exceed 200 characters')
    .optional()
    .or(z.literal('')),
});

type AddSupplierFormData = z.infer<typeof addSupplierSchema>;

interface AddSupplierDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (credentials: CreatedCredentials) => void;
}

export default function AddSupplierDialog({ open, onClose, onSuccess }: AddSupplierDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddSupplierFormData>({
    resolver: zodResolver(addSupplierSchema),
    defaultValues: {
      supplierCode: '',
      username: '',
      email: '',
    },
  });

  const handleClose = () => {
    if (submitting) return;
    reset();
    setServerError(null);
    onClose();
  };

  const onSubmit = async (data: AddSupplierFormData) => {
    setServerError(null);
    setSubmitting(true);

    try {
      const credentials = await adminSupplierService.createSupplier({
        supplierCode: data.supplierCode.trim(),
        username: data.username.trim(),
        email: data.email?.trim() || null,
      });

      reset();
      onSuccess(credentials);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { message?: string; errors?: Array<{ message: string }> } } };
        const msg = axiosErr.response?.data?.message || axiosErr.response?.data?.errors?.[0]?.message || 'Failed to create supplier account.';
        setServerError(msg);
      } else {
        setServerError('An unexpected error occurred. Please check network connection.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonAddIcon color="primary" />
        <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
          Add New Supplier Account
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {serverError && <Alert severity="error">{serverError}</Alert>}

          <TextField
            {...register('supplierCode')}
            label="Supplier ID / Code"
            placeholder="e.g. SUP-2026-001"
            fullWidth
            required
            error={!!errors.supplierCode}
            helperText={errors.supplierCode?.message || 'Unique code used by supplier to sign in'}
            disabled={submitting}
          />

          <TextField
            {...register('username')}
            label="Username / Company Name"
            placeholder="e.g. Gulf Trading LLC"
            fullWidth
            required
            error={!!errors.username}
            helperText={errors.username?.message}
            disabled={submitting}
          />

          <TextField
            {...register('email')}
            label="Email Address (Optional)"
            placeholder="e.g. accounts@gulftrading.ae"
            type="email"
            fullWidth
            error={!!errors.email}
            helperText={errors.email?.message || 'If provided, credentials will be emailed to this address'}
            disabled={submitting}
          />

          <Alert severity="info" sx={{ mt: 1 }}>
            A random 8-character temporary password will be generated automatically. The supplier must change it at first login.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleClose} disabled={submitting} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
          >
            {submitting ? 'Generating Account...' : 'Create Supplier'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
