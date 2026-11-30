import type { ReactNode } from 'react';
import {
  Box,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
} from '@mui/material';
import { Controller, type Control, type FieldValues, type Path, type RegisterOptions } from 'react-hook-form';

/** Shared props for all Phase 7 field components (React Hook Form integrated). */
export interface BaseFieldProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  required?: boolean;
  helperText?: string;
  readOnly?: boolean;
  rules?: Omit<RegisterOptions<T, Path<T>>, 'valueAsNumber' | 'valueAsDate' | 'setValueAs' | 'disabled'>;
}

/** Label with a red asterisk for mandatory fields. */
export function FieldLabel({ label, required }: { label: string; required?: boolean }): ReactNode {
  return (
    <>
      {label}
      {required && (
        <Box component="span" aria-hidden sx={{ color: 'error.main', ml: 0.5 }}>
          *
        </Box>
      )}
    </>
  );
}

const requiredRule = (required: boolean | undefined, label: string) =>
  required ? { required: `${label} is required` } : {};

interface TextLikeProps<T extends FieldValues> extends BaseFieldProps<T> {
  type?: 'text' | 'date' | 'email' | 'tel' | 'url';
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  children?: ReactNode;
  select?: boolean;
}

function TextLikeField<T extends FieldValues>({
  name,
  control,
  label,
  required,
  helperText,
  readOnly,
  rules,
  type = 'text',
  multiline,
  rows,
  maxLength,
  select,
  children,
}: TextLikeProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      rules={{ ...requiredRule(required, label), ...rules }}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={field.value ?? ''}
          label={<FieldLabel label={label} required={required} />}
          type={type}
          select={select}
          multiline={multiline}
          minRows={rows}
          fullWidth
          size="small"
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
          slotProps={{
            inputLabel: type === 'date' ? { shrink: true } : undefined,
            htmlInput: { readOnly, maxLength, 'aria-required': required, 'aria-readonly': readOnly },
          }}
          sx={readOnly ? { '& .MuiInputBase-root': { bgcolor: 'action.hover' } } : undefined}
        >
          {children}
        </TextField>
      )}
    />
  );
}

export function FormTextField<T extends FieldValues>(props: BaseFieldProps<T> & { type?: 'text' | 'email' | 'tel' | 'url'; maxLength?: number }) {
  return <TextLikeField {...props} />;
}

export function FormTextArea<T extends FieldValues>(props: BaseFieldProps<T> & { rows?: number; maxLength?: number }) {
  return <TextLikeField {...props} multiline rows={props.rows ?? 3} />;
}

export function FormDateField<T extends FieldValues>(props: BaseFieldProps<T>) {
  return <TextLikeField {...props} type="date" />;
}

export interface SelectOption {
  value: string;
  label: string;
}

export function FormSelectField<T extends FieldValues>({ options, ...props }: BaseFieldProps<T> & { options: SelectOption[] }) {
  return (
    <TextLikeField {...props} select>
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value} disabled={props.readOnly}>
          {o.label}
        </MenuItem>
      ))}
    </TextLikeField>
  );
}

export function FormYesNoField<T extends FieldValues>({ name, control, label, required, helperText, readOnly, rules }: BaseFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      rules={{ ...requiredRule(required, label), ...rules }}
      render={({ field, fieldState }) => {
        const isBool = typeof field.value === 'boolean';
        const radioValue = isBool ? (field.value ? 'Yes' : 'No') : (field.value ?? '');
        return (
          <FormControl error={Boolean(fieldState.error)} component="fieldset" variant="standard">
            <FormLabel component="legend" sx={{ fontSize: '0.875rem' }}>
              <FieldLabel label={label} required={required} />
            </FormLabel>
            <RadioGroup
              row
              name={field.name}
              value={radioValue}
              onBlur={field.onBlur}
              onChange={(e) => {
                const raw = e.target.value;
                field.onChange(isBool ? raw === 'Yes' : raw);
              }}
            >
              <FormControlLabel value="Yes" control={<Radio size="small" />} label="Yes" disabled={readOnly} />
              <FormControlLabel value="No" control={<Radio size="small" />} label="No" disabled={readOnly} />
            </RadioGroup>
            {(fieldState.error?.message ?? helperText) && <FormHelperText>{fieldState.error?.message ?? helperText}</FormHelperText>}
          </FormControl>
        );
      }}
    />
  );
}
