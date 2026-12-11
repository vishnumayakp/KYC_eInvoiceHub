import React from 'react';
import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { evaluateAdminPasswordRules } from '../../../types/adminUser';

interface PasswordStrengthChecklistProps {
  password: string;
  userName?: string;
}

export const PasswordStrengthChecklist: React.FC<PasswordStrengthChecklistProps> = ({
  password,
  userName = '',
}) => {
  const result = evaluateAdminPasswordRules(password, userName);
  const percent = (result.score / 5) * 100;
  const barColor: 'error' | 'warning' | 'info' | 'success' =
    result.strengthLabel === 'Strong'
      ? 'success'
      : result.strengthLabel === 'Good'
        ? 'info'
        : result.strengthLabel === 'Fair'
          ? 'warning'
          : 'error';

  const rules = [
    { key: 'len', label: 'At least 8 characters (max 64)', ok: result.minLength && result.maxLength },
    { key: 'upper', label: 'At least one uppercase letter (A-Z)', ok: result.hasUpper },
    { key: 'lower', label: 'At least one lowercase letter (a-z)', ok: result.hasLower },
    { key: 'digit', label: 'At least one digit (0-9)', ok: result.hasDigit },
    { key: 'symbol', label: 'At least one symbol (!@#$...)', ok: result.hasSymbol },
    { key: 'notUser', label: 'Must not equal the user name', ok: result.notUserName },
  ];

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 1.5,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.default',
      }}
      data-testid="password-strength-checklist"
    >
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          Password strength
        </Typography>
        <Typography
          variant="caption"
          color={password.length === 0 ? 'text.secondary' : `${barColor}.main`}
          sx={{ fontWeight: 700 }}
          data-testid="password-strength-label"
        >
          {password.length === 0 ? 'Enter password' : result.strengthLabel}
        </Typography>
      </Stack>

      <LinearProgress
        variant="determinate"
        value={percent}
        color={barColor}
        aria-label="Password strength meter"
        sx={{
          height: 6,
          borderRadius: 1,
          mb: 1.25,
          '@media (prefers-reduced-motion: reduce)': {
            '& .MuiLinearProgress-bar': { transition: 'none' },
          },
        }}
      />

      <Stack spacing={0.5} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {rules.map((rule) => (
          <Stack
            key={rule.key}
            component="li"
            direction="row"
            spacing={0.75}
            sx={{ alignItems: 'center' }}
          >
            {rule.ok && password.length > 0 ? (
              <CheckCircleIcon fontSize="inherit" color="success" aria-hidden />
            ) : (
              <RadioButtonUncheckedIcon fontSize="inherit" color="disabled" aria-hidden />
            )}
            <Typography
              variant="caption"
              color={rule.ok && password.length > 0 ? 'success.main' : 'text.secondary'}
            >
              {rule.label}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
};

export default PasswordStrengthChecklist;
