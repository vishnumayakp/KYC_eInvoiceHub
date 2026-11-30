import { useState } from 'react';
import { Alert, Box, Card, CardContent, FormControlLabel, Grid, Switch, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { FormDateField, FormSelectField, FormTextArea, FormTextField, FormYesNoField } from './FormFields';

interface PreviewValues {
  legalName: string;
  issueDate: string;
  legalForm: string;
  vatRegistered: string;
  notes: string;
}

/**
 * DEV-ONLY preview of the Phase 7 field components.
 * Rendered only when import.meta.env.DEV and the URL contains ?fieldsPreview.
 */
export default function FieldsPreview() {
  const [readOnly, setReadOnly] = useState(false);
  const { control, handleSubmit } = useForm<PreviewValues>({
    mode: 'onTouched',
    defaultValues: { legalName: '', issueDate: '', legalForm: '', vatRegistered: '', notes: '' },
  });

  return (
    <Card variant="outlined" sx={{ mt: 3, borderStyle: 'dashed' }} data-testid="fields-preview">
      <CardContent>
        <Alert severity="info" sx={{ mb: 2 }}>
          Developer preview of Phase 7 field components. Not visible to suppliers.
        </Alert>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Field components
          </Typography>
          <FormControlLabel control={<Switch checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} />} label="Read-only" />
        </Box>
        <Box component="form" noValidate onSubmit={handleSubmit(() => undefined)}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormTextField control={control} name="legalName" label="Legal Name" required readOnly={readOnly} helperText="As shown on the trade licence" />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormDateField control={control} name="issueDate" label="Licence Issue Date" required readOnly={readOnly} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormSelectField
                control={control}
                name="legalForm"
                label="Legal Form"
                required
                readOnly={readOnly}
                options={[
                  { value: 'LLC', label: 'LLC' },
                  { value: 'Sole', label: 'Sole Proprietorship' },
                  { value: 'FZ', label: 'Free Zone Company' },
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormYesNoField control={control} name="vatRegistered" label="VAT Registered?" required readOnly={readOnly} />
            </Grid>
            <Grid size={12}>
              <FormTextArea control={control} name="notes" label="Notes" readOnly={readOnly} helperText="Optional" />
            </Grid>
          </Grid>
        </Box>
      </CardContent>
    </Card>
  );
}
