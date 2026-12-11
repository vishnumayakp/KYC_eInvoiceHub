import { useState, useRef, type ChangeEvent, type DragEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import RefreshIcon from '@mui/icons-material/Refresh';
import { adminSupplierService } from '../../services/adminSupplierService';
import type { ImportSummary } from '../../types/supplier';

interface ImportExcelDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const steps = ['Upload File', 'Processing', 'Summary & Credentials'];

export default function ImportExcelDialog({ open, onClose, onSuccess }: ImportExcelDialogProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [showPasswords, setShowPasswords] = useState(false);
  const [credentialsDownloaded, setCredentialsDownloaded] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [exportingCredentials, setExportingCredentials] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndSetFile = (file: File) => {
    setValidationError(null);

    const isXlsx = file.name.toLowerCase().endsWith('.xlsx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    if (!isXlsx) {
      setValidationError('Only Excel (.xlsx) files are supported.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setValidationError('File exceeds maximum size limit of 5 MB.');
      return;
    }

    setSelectedFile(file);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await adminSupplierService.downloadImportTemplate();
    } catch {
      setValidationError('Failed to download template. Please try again.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleStartImport = async () => {
    if (!selectedFile) return;

    setActiveStep(1);
    setValidationError(null);

    try {
      const summary = await adminSupplierService.importExcel(selectedFile);
      setImportSummary(summary);
      setActiveStep(2);
      onSuccess();
    } catch (err: unknown) {
      setActiveStep(0);
      if (err && typeof err === 'object') {
        const axiosErr = err as {
          code?: string;
          message?: string;
          response?: { status?: number; data?: { message?: string } };
        };
        if (axiosErr.response?.data?.message) {
          setValidationError(axiosErr.response.data.message);
        } else if (axiosErr.code === 'ECONNABORTED') {
          setValidationError('Import timed out while waiting for the server. Refresh the supplier list to check imported rows.');
        } else if (axiosErr.response?.status) {
          setValidationError(`Excel import failed (HTTP ${axiosErr.response.status}).`);
        } else {
          setValidationError(axiosErr.message || 'Failed to process Excel file.');
        }
      } else {
        setValidationError('Failed to process Excel file.');
      }
    }
  };

  const handleExportCredentials = async () => {
    if (!importSummary || importSummary.created.length === 0) return;

    try {
      setExportingCredentials(true);
      await adminSupplierService.exportCredentials(
        importSummary.created.map((c) => ({
          supplierCode: c.supplierCode,
          username: c.username,
          email: c.email,
          temporaryPassword: c.temporaryPassword,
          emailStatus: c.emailStatus,
        }))
      );
      setCredentialsDownloaded(true);
    } catch {
      setValidationError('Failed to export credentials file.');
    } finally {
      setExportingCredentials(false);
    }
  };

  const handleDownloadErrorReport = () => {
    if (!importSummary || importSummary.failed.length === 0) return;

    const headers = ['Row Number', 'Supplier ID', 'Reason'];
    const rows = importSummary.failed.map((f) => [f.rowNumber, `"${f.supplierCode}"`, `"${f.reason}"`]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Import_Errors_Report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setActiveStep(0);
    setSelectedFile(null);
    setValidationError(null);
    setImportSummary(null);
    setShowPasswords(false);
    setCredentialsDownloaded(false);
    setCurrentTab(0);
    setConfirmCloseOpen(false);
  };

  const handleCloseAttempt = () => {
    if (activeStep === 2 && importSummary && importSummary.created.length > 0 && !credentialsDownloaded) {
      setConfirmCloseOpen(true);
    } else {
      resetAll();
      onClose();
    }
  };

  const confirmForceClose = () => {
    resetAll();
    onClose();
  };

  return (
    <>
      <Dialog open={open} onClose={handleCloseAttempt} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <UploadFileIcon color="primary" />
          <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
            Bulk Import Suppliers from Excel
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {validationError && <Alert severity="error">{validationError}</Alert>}

          {/* STEP 1: Upload */}
          {activeStep === 0 && (
            <Stack spacing={2.5}>
              <Paper
                variant="outlined"
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                sx={{
                  p: 4,
                  textAlign: 'center',
                  borderRadius: 2,
                  borderStyle: 'dashed',
                  borderWidth: 2,
                  borderColor: dragActive ? 'primary.main' : 'divider',
                  bgcolor: dragActive ? 'action.hover' : 'background.default',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <UploadFileIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Click to browse or drag and drop Excel file here
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Only .xlsx spreadsheets up to 5 MB (max 2,000 rows) are accepted
                </Typography>
              </Paper>

              {selectedFile && (
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <InsertDriveFileIcon color="primary" />
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {selectedFile.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </Typography>
                    </Box>
                  </Stack>
                  <Button size="small" color="error" onClick={() => setSelectedFile(null)}>
                    Remove
                  </Button>
                </Paper>
              )}

              <Box sx={{ p: 2, bgcolor: 'background.default', borderRadius: 2 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Expected Excel Column Headers:
                  </Typography>
                  <Button
                    size="small"
                    startIcon={downloadingTemplate ? <CircularProgress size={14} color="inherit" /> : <DownloadIcon />}
                    onClick={handleDownloadTemplate}
                    disabled={downloadingTemplate}
                  >
                    Download Sample Template
                  </Button>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  • <strong>Supplier ID</strong> (required, max 100 chars, unique)
                  <br />
                  • <strong>Username</strong> (required, company name, max 150 chars)
                  <br />
                  • <strong>Email</strong> (optional, credentials delivery address)
                </Typography>
              </Box>
            </Stack>
          )}

          {/* STEP 2: Processing */}
          {activeStep === 1 && (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <CircularProgress size={48} sx={{ mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                Importing and Generating Accounts...
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Validating rows, generating secure 8-character passwords, and processing batches.
              </Typography>
              <LinearProgress sx={{ maxWidth: 400, mx: 'auto', borderRadius: 2 }} />
            </Box>
          )}

          {/* STEP 3: Result Summary & Credentials */}
          {activeStep === 2 && importSummary && (
            <Stack spacing={2.5}>
              <Alert severity="warning">
                <strong>Attention:</strong> Passwords are shown only now. Please download the credentials file before closing. Passwords cannot be viewed again once this dialog is closed.
              </Alert>

              {/* KPI Summary Cards */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Card variant="outlined" sx={{ flex: 1, textAlign: 'center' }}>
                  <CardContent sx={{ py: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      Total Rows Processed
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                      {importSummary.totalRows}
                    </Typography>
                  </CardContent>
                </Card>

                <Card variant="outlined" sx={{ flex: 1, textAlign: 'center', borderColor: 'success.main' }}>
                  <CardContent sx={{ py: 1.5 }}>
                    <Typography variant="caption" color="success.main" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <CheckCircleIcon fontSize="inherit" /> Successfully Created
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
                      {importSummary.createdCount}
                    </Typography>
                  </CardContent>
                </Card>

                <Card variant="outlined" sx={{ flex: 1, textAlign: 'center', borderColor: importSummary.failedCount > 0 ? 'error.main' : 'divider' }}>
                  <CardContent sx={{ py: 1.5 }}>
                    <Typography variant="caption" color={importSummary.failedCount > 0 ? 'error.main' : 'text.secondary'} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <ErrorIcon fontSize="inherit" /> Failed / Skipped
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: importSummary.failedCount > 0 ? 'error.main' : 'text.secondary' }}>
                      {importSummary.failedCount}
                    </Typography>
                  </CardContent>
                </Card>
              </Stack>

              {/* Action Buttons for Download */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                {importSummary.created.length > 0 && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={exportingCredentials ? <CircularProgress size={16} color="inherit" /> : <FileDownloadIcon />}
                    onClick={handleExportCredentials}
                    disabled={exportingCredentials}
                  >
                    Download Credentials (.xlsx)
                  </Button>
                )}

                {importSummary.failed.length > 0 && (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DownloadIcon />}
                    onClick={handleDownloadErrorReport}
                  >
                    Download Error Report (.csv)
                  </Button>
                )}

                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<RefreshIcon />}
                  onClick={resetAll}
                >
                  Import Another File
                </Button>
              </Stack>

              {/* Tabs for Created and Failed details */}
              <Box>
                <Tabs value={currentTab} onChange={(_, val) => setCurrentTab(val)}>
                  <Tab label={`Created Accounts (${importSummary.created.length})`} />
                  <Tab label={`Failed Rows (${importSummary.failed.length})`} />
                </Tabs>
                <Divider />

                {currentTab === 0 && (
                  <Box sx={{ mt: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                      <Button
                        size="small"
                        startIcon={showPasswords ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        onClick={() => setShowPasswords((prev) => !prev)}
                      >
                        {showPasswords ? 'Hide Passwords' : 'Show Passwords'}
                      </Button>
                    </Box>
                    <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 280 }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell>Supplier ID</TableCell>
                            <TableCell>Username</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Temporary Password</TableCell>
                            <TableCell>Email Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {importSummary.created.map((row) => (
                            <TableRow key={row.supplierCode}>
                              <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{row.supplierCode}</TableCell>
                              <TableCell>{row.username}</TableCell>
                              <TableCell>{row.email || '—'}</TableCell>
                              <TableCell sx={{ fontFamily: 'Consolas, monospace', fontWeight: 700, letterSpacing: 1 }}>
                                {showPasswords ? row.temporaryPassword : '••••••••'}
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={row.emailStatus}
                                  size="small"
                                  color={row.emailStatus === 'Sent' ? 'success' : row.emailStatus === 'Failed' ? 'error' : 'default'}
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

                {currentTab === 1 && (
                  <Box sx={{ mt: 1.5 }}>
                    {importSummary.failed.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                        No failed rows! All records were imported successfully.
                      </Typography>
                    ) : (
                      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 280 }}>
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell width={90}>Row #</TableCell>
                              <TableCell>Supplier ID</TableCell>
                              <TableCell>Failure Reason</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {importSummary.failed.map((fail, idx) => (
                              <TableRow key={idx}>
                                <TableCell>{fail.rowNumber}</TableCell>
                                <TableCell sx={{ fontFamily: 'monospace' }}>{fail.supplierCode || '—'}</TableCell>
                                <TableCell sx={{ color: 'error.main', fontWeight: 500 }}>{fail.reason}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                )}
              </Box>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          {activeStep === 0 && (
            <>
              <Button onClick={handleCloseAttempt} color="inherit">
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleStartImport}
                disabled={!selectedFile}
                startIcon={<UploadFileIcon />}
              >
                Start Import
              </Button>
            </>
          )}

          {activeStep === 2 && (
            <Button variant="contained" color="primary" onClick={handleCloseAttempt}>
              Close
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Confirmation Dialog before closing without downloading credentials */}
      <Dialog open={confirmCloseOpen} onClose={() => setConfirmCloseOpen(false)} maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 600 }}>Unsaved Credentials Warning</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            You have not downloaded the temporary credentials file. Once closed, these passwords cannot be viewed or recovered.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmCloseOpen(false)}>Back to Dialog</Button>
          <Button onClick={confirmForceClose} color="error" variant="contained">
            Close Anyway
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
