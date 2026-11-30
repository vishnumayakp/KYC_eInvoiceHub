import { useEffect, useState } from 'react';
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
import EditIcon from '@mui/icons-material/Edit';
import { adminSupplierService } from '../../services/adminSupplierService';
import type { SupplierListItem } from '../../types/supplier';

const formulaRegex = /^[=+\-@]/;

const editSupplierSchema = z.object({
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

type EditSupplierFormData = z.infer<typeof editSupplierSchema>;

interface EditSupplierDialogProps {
  open: boolean;
  supplier: SupplierListItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditSupplierDialog({
  open,
  supplier,
  onClose,
  onSuccess,
}: EditSupplierDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditSupplierFormData>({
    resolver: zodResolver(editSupplierSchema),
    defaultValues: {
      username: '',
      email: '',
    },
  });

  useEffect(() => {
    if (supplier && open) {
      reset({
        username: supplier.username,
        email: supplier.email || '',
      });
      setServerError(null);
    }
  }, [supplier, open, reset]);

  const handleClose = () => {
    if (submitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = async (data: EditSupplierFormData) => {
    if (!supplier) return;
    setServerError(null);
    setSubmitting(true);

    try {
      await adminSupplierService.updateSupplier(supplier.supplierId, {
        username: data.username.trim(),
        email: data.email?.trim() || null,
      });
      onSuccess();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { data?: { message?: string; errors?: Array<{ message: string }> } };
        };
        const msg =
          axiosErr.response?.data?.message ||
          axiosErr.response?.data?.errors?.[0]?.message ||
          'Failed to update supplier details.';
        setServerError(msg);
      } else {
        setServerError('An unexpected error occurred.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!supplier) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <EditIcon color="primary" />
        <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
          Edit Supplier Account
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {serverError && <Alert severity="error">{serverError}</Alert>}

          <TextField
            label="Supplier ID / Code"
            value={supplier.supplierCode}
            fullWidth
            disabled
            helperText="Supplier ID cannot be changed after creation"
          />

          <TextField
            {...register('username')}
            label="Username / Company Name"
            fullWidth
            required
            error={!!errors.username}
            helperText={errors.username?.message}
            disabled={submitting}
          />

          <TextField
            {...register('email')}
            label="Email Address (Optional)"
            type="email"
            fullWidth
            error={!!errors.email}
            helperText={errors.email?.message}
            disabled={submitting}
          />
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
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

