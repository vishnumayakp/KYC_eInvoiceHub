import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  GlobalStyles,
  IconButton,
  Stack,
  Step,
  StepContent,
  StepLabel,
  Stepper,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { keyframes, useTheme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { useNavigate } from 'react-router-dom';
import { FORM_SECTIONS } from '../../constants/formSections';
import usePageTitle from '../../hooks/usePageTitle';
import { useExport } from '../../hooks/useExport';
import { exportService } from '../../services/exportService';
import { ExportButton } from '../common/ExportButton';
import type { SectionInfo } from '../../types/supplierForm';
import {
  downloadKycDocument,
  loadSupplierPrintData,
  printKycDocument,
  type KycPrintData,
} from '../../utils/kycPrintTemplate';

const drawCircle = keyframes`
  from { stroke-dashoffset: 166; }
  to { stroke-dashoffset: 0; }
`;

const drawCheck = keyframes`
  from { stroke-dashoffset: 48; }
  to { stroke-dashoffset: 0; }
`;

const NEXT_STEPS = [
  {
    label: 'Under review by Safari Hypermarket',
    description: 'Our compliance and finance team will verify your details and uploaded documents.',
  },
  {
    label: 'You may be asked for more information',
    description: 'If any clarification or updated document is needed, your form will reopen with remarks on your dashboard.',
  },
  {
    label: 'Approval appears on your dashboard',
    description: 'Once verification is complete, your approval status will be updated in SupplierKYC Connect.',
  },
];

interface SubmissionSuccessScreenProps {
  submissionReference: string;
  submittedAt: string;
  wasResubmission: boolean;
  supplierName: string;
  supplierCode: string;
  sections: SectionInfo[];
  onEditForm?: () => void;
}

export default function SubmissionSuccessScreen({
  submissionReference,
  submittedAt,
  wasResubmission,
  supplierName,
  supplierCode,
  sections,
  onEditForm,
}: SubmissionSuccessScreenProps) {
  usePageTitle('Submitted');
  const theme = useTheme();
  const navigate = useNavigate();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [copied, setCopied] = useState(false);
  const [printData, setPrintData] = useState<KycPrintData | null>(null);
  const [exporting, setExporting] = useState(false);
  const {
    run: runExcelExport,
    isLoading: isExcelExporting,
    snackbar: exportSnackbar,
    liveMessage: exportLiveMessage,
    closeSnackbar: closeExportSnackbar,
    retryLast: retryExport,
  } = useExport();

  const handleDownloadExcel = () =>
    runExcelExport(() => exportService.downloadSupplierExcel(), 'Excel downloaded');

  useEffect(() => {
    let active = true;
    void loadSupplierPrintData({
      supplierCode,
      supplierName,
      submittedAt,
      submissionReference,
    })
      .then((d) => {
        if (active && (d.header || d.sectionA1 || d.declaration)) {
          setPrintData(d);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [supplierCode, supplierName, submittedAt, submissionReference]);

  const formattedDate = (() => {
    const d = new Date(submittedAt);
    return Number.isNaN(d.getTime()) ? submittedAt : d.toLocaleString();
  })();

  const handleCopyReference = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(submissionReference);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    if (printData) {
      printKycDocument(printData);
      return;
    }
    window.print();
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const data =
        printData ??
        (await loadSupplierPrintData({
          supplierCode,
          supplierName,
          submittedAt,
          submissionReference,
        }));
      downloadKycDocument(data);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Box data-testid="submission-success-screen" sx={{ maxWidth: 720, mx: 'auto', py: { xs: 1, sm: 3 } }}>
      <GlobalStyles
        styles={(theme) => ({
          '@media print': {
            'header, nav, footer, .no-print': {
              display: 'none !important',
            },
            '.print-only': {
              display: 'block !important',
            },
            body: {
              background: `${theme.palette.background.paper} !important`,
            },
          },
        })}
      />

      {/* Screen view card */}
      <Card
        variant="outlined"
        className="no-print"
        sx={{
          borderRadius: 3,
          boxShadow: (t) => t.shadows[2],
          overflow: 'visible',
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4.5 }, textAlign: 'center' }}>
          {/* Animated SVG Check */}
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }} aria-hidden>
            <Box
              component="svg"
              viewBox="0 0 56 56"
              sx={{
                width: 72,
                height: 72,
                display: 'block',
              }}
            >
              <Box
                component="circle"
                cx="28"
                cy="28"
                r="25"
                fill="none"
                stroke={theme.palette.success.main}
                strokeWidth="3"
                strokeDasharray="166"
                strokeDashoffset={reduceMotion ? 0 : 166}
                sx={{
                  animation: reduceMotion ? 'none' : `${drawCircle} 0.6s ease-out forwards`,
                }}
              />
              <Box
                component="path"
                d="M16 29l8 8 16-16"
                fill="none"
                stroke={theme.palette.success.main}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="48"
                strokeDashoffset={reduceMotion ? 0 : 48}
                sx={{
                  animation: reduceMotion ? 'none' : `${drawCheck} 0.4s 0.45s ease-out forwards`,
                }}
              />
            </Box>
          </Box>

          <Typography variant="h5" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
            {wasResubmission ? 'Form resubmitted successfully' : 'Form submitted successfully'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Thank you. Your Supplier KYC &amp; UAE e-Invoicing submission has been received by Safari Hypermarket LLC.
          </Typography>

          {/* Reference Chip + Copy */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: 'center', alignItems: 'center', mb: 1.5, flexWrap: 'wrap' }}
          >
            <Chip
              label={submissionReference}
              color="success"
              variant="outlined"
              data-testid="submission-reference-chip"
              sx={{
                fontFamily: 'monospace',
                fontWeight: 700,
                fontSize: '0.95rem',
                px: 1,
                height: 36,
              }}
            />
            <Tooltip title={copied ? 'Copied!' : 'Copy submission reference'}>
              <IconButton
                size="small"
                onClick={() => void handleCopyReference()}
                aria-label="Copy submission reference"
                color={copied ? 'success' : 'default'}
                data-testid="copy-reference-btn"
              >
                {copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <ExportButton
              label="Download Excel"
              onExcel={handleDownloadExcel}
              loading={isExcelExporting}
              size="small"
              variant="outlined"
              dataTestId="success-download-excel-btn"
              snackbar={exportSnackbar}
              liveMessage={exportLiveMessage}
              onCloseSnackbar={closeExportSnackbar}
              onRetry={retryExport}
            />
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadOutlinedIcon fontSize="small" />}
              onClick={() => void handleDownload()}
              disabled={exporting}
              data-testid="success-download-pdf-btn"
            >
              {exporting ? 'Preparing...' : 'Download PDF'}
            </Button>
          </Stack>

          <Typography
            variant="caption"
            color={copied ? 'success.main' : 'text.secondary'}
            aria-live="polite"
            sx={{ display: 'block', mb: 0.5, fontWeight: copied ? 700 : 400 }}
          >
            {copied ? 'Reference copied to clipboard' : `Submitted on ${formattedDate}`}
          </Typography>

          <Divider sx={{ my: 3 }} />

          {/* What happens next vertical stepper */}
          <Box sx={{ textAlign: 'left', maxWidth: 520, mx: 'auto', mb: 3 }}>
            <Typography variant="subtitle2" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
              What happens next
            </Typography>
            <Stepper orientation="vertical" activeStep={0}>
              {NEXT_STEPS.map((step) => (
                <Step key={step.label} active>
                  <StepLabel>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {step.label}
                    </Typography>
                  </StepLabel>
                  <StepContent>
                    <Typography variant="caption" color="text.secondary">
                      {step.description}
                    </Typography>
                  </StepContent>
                </Step>
              ))}
            </Stepper>
          </Box>

          {/* Actions */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ justifyContent: 'center' }}
          >
            <Button
              variant="contained"
              size="large"
              startIcon={<DashboardOutlinedIcon />}
              onClick={() => navigate('/supplier/dashboard')}
              data-testid="go-to-dashboard-btn"
            >
              Go to Dashboard
            </Button>
            {onEditForm && (
              <Button
                variant="outlined"
                size="large"
                startIcon={<EditOutlinedIcon />}
                onClick={onEditForm}
                data-testid="edit-submitted-form-btn"
              >
                Edit Form
              </Button>
            )}
            <Button
              variant="outlined"
              size="large"
              startIcon={<PrintOutlinedIcon />}
              onClick={handlePrint}
              data-testid="print-summary-btn"
            >
              Print summary
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<DownloadOutlinedIcon />}
              onClick={() => void handleDownload()}
              disabled={exporting}
              data-testid="download-form-btn"
            >
              {exporting ? 'Preparing...' : 'Download form'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Clean Print Summary (shown only when printing) */}
      <Box
        className="print-only"
        data-testid="print-summary-sheet"
        sx={{ display: 'none', p: 2, color: 'text.primary' }}
      >
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
          Safari Hypermarket LLC — Supplier KYC Submission Summary
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          SupplierKYC Connect Confirmation Receipt
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Stack spacing={0.75} sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Supplier Name:</strong> {supplierName}
          </Typography>
          <Typography variant="body2">
            <strong>Supplier ID:</strong> {supplierCode}
          </Typography>
          <Typography variant="body2">
            <strong>Submission Reference:</strong> {submissionReference}
          </Typography>
          <Typography variant="body2">
            <strong>Submitted Date:</strong> {formattedDate}
          </Typography>
        </Stack>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
          Completed Form Sections
        </Typography>
        <Box component="ol" sx={{ pl: 2.5, m: 0 }}>
          {FORM_SECTIONS.map((def) => {
            const info = sections.find((s) => s.sectionCode === def.code);
            return (
              <li key={def.code}>
                <Typography variant="body2">
                  <strong>{def.label}</strong> — {def.title}: {info?.status ?? 'Completed'}
                </Typography>
              </li>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
