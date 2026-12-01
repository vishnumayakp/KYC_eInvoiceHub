import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  GlobalStyles,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/Error';
import HistoryIcon from '@mui/icons-material/History';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReportProblemOutlinedIcon from '@mui/icons-material/WarningAmber';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RateReview';
import { useNavigate, useParams } from 'react-router-dom';
import StatusChip from '../../components/common/StatusChip';
import {
  ApproveSupplierDialog,
  RejectSupplierDialog,
  RequestInfoDialog,
} from '../../components/admin/review/AdminActionDialogs';
import AdminDocumentsTab from '../../components/admin/review/AdminDocumentsTab';
import {
  DeclarationTab,
  OverviewTab,
  SectionA1Tab,
  SectionA2Tab,
  SectionA3Tab,
  SectionBTab,
  SectionCTab,
  SectionDTab,
  SectionETab,
  SectionFTab,
} from '../../components/admin/review/DossierReadOnlyTabs';
import SectionIFormTab from '../../components/admin/review/SectionIFormTab';
import UnsavedChangesDialog from '../../components/supplier-form/UnsavedChangesDialog';
import { useAuth } from '../../context/AuthContext';
import useDossier from '../../hooks/useDossier';
import {
  downloadKycDocument,
  loadAdminDossierPrintData,
  printKycDocument,
} from '../../utils/kycPrintTemplate';
import usePageTitle from '../../hooks/usePageTitle';
import useUnsavedChangesGuard from '../../hooks/useUnsavedChangesGuard';
import { adminVerificationService } from '../../services/adminVerificationService';
import {
  getAdminActionAvailability,
  type AuditHistoryItem,
  type RiskSeverity,
  type SnapshotDetail,
  type SnapshotSummary,
} from '../../types/adminReview';

const DOSSIER_TABS = [
  { key: 'OVERVIEW', label: 'Overview' },
  { key: 'A1', label: 'Legal (A1)' },
  { key: 'A2', label: 'Address (A2)' },
  { key: 'A3', label: 'e-Invoicing (A3)' },
  { key: 'B', label: 'Representatives (B)' },
  { key: 'C', label: 'Risk (C)' },
  { key: 'D', label: 'Business (D)' },
  { key: 'E', label: 'Bank (E)' },
  { key: 'F', label: 'Enhanced Verification (F)' },
  { key: 'G', label: 'Documents (G)' },
  { key: 'H', label: 'Declaration (H)' },
  { key: 'I', label: 'Section I (Internal)' },
  { key: 'HISTORY', label: 'History' },
  { key: 'SUBMISSIONS', label: 'Submissions' },
] as const;

function tabIndexForSection(section: string): number {
  const norm = section.trim().toUpperCase();
  const idx = DOSSIER_TABS.findIndex((t) => t.key === norm);
  return idx >= 0 ? idx : 0;
}

function severityIcon(severity: RiskSeverity) {
  if (severity === 'High') return <ErrorOutlineIcon fontSize="small" color="error" aria-hidden />;
  if (severity === 'Medium') return <ReportProblemOutlinedIcon fontSize="small" color="warning" aria-hidden />;
  return <InfoOutlinedIcon fontSize="small" color="info" aria-hidden />;
}

export default function VerificationDetailPage() {
  const { supplierId: rawId } = useParams<{ supplierId: string }>();
  const supplierId = Number(rawId);
  const navigate = useNavigate();
  const { username } = useAuth();

  const {
    dossier,
    loading,
    error,
    status,
    riskFlags,
    isReadOnly,
    transitionedToUnderReview,
    staleVersionMessage,
    refresh,
    saveSectionI,
  } = useDossier(supplierId);

  usePageTitle(dossier ? `Review: ${dossier.supplierCode}` : 'Verification Detail');

  const [activeTab, setActiveTab] = useState(0);
  const [sectionIDirty, setSectionIDirty] = useState(false);
  const guard = useUnsavedChangesGuard(sectionIDirty);

  const [requestInfoOpen, setRequestInfoOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [shownReviewStarted, setShownReviewStarted] = useState(false);

  // Lazy-loaded History & Snapshots tabs
  const [history, setHistory] = useState<AuditHistoryItem[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [snapshots, setSnapshots] = useState<SnapshotSummary[] | null>(null);
  const [snapshotsLoading, setSnapshotsLoading] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<SnapshotDetail | null>(null);

  useEffect(() => {
    if (transitionedToUnderReview && !shownReviewStarted) {
      setShownReviewStarted(true);
      setToast('Review started. Status moved to Under Admin Review.');
    }
  }, [transitionedToUnderReview, shownReviewStarted]);

  const loadHistory = useCallback(async () => {
    if (!Number.isFinite(supplierId) || supplierId <= 0) return;
    setHistoryLoading(true);
    try {
      const items = await adminVerificationService.getHistory(supplierId);
      setHistory(items);
    } finally {
      setHistoryLoading(false);
    }
  }, [supplierId]);

  const loadSnapshots = useCallback(async () => {
    if (!Number.isFinite(supplierId) || supplierId <= 0) return;
    setSnapshotsLoading(true);
    try {
      const items = await adminVerificationService.getSnapshots(supplierId);
      setSnapshots(items);
    } finally {
      setSnapshotsLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    if (DOSSIER_TABS[activeTab]?.key === 'HISTORY' && history === null) {
      void loadHistory();
    }
    if (DOSSIER_TABS[activeTab]?.key === 'SUBMISSIONS' && snapshots === null) {
      void loadSnapshots();
    }
  }, [activeTab, history, snapshots, loadHistory, loadSnapshots]);

  const switchTab = (nextIndex: number) => {
    if (nextIndex === activeTab) return;
    guard.confirmNavigation(() => {
      setSectionIDirty(false);
      setActiveTab(nextIndex);
    });
  };

  const handleActionSuccess = async (message: string) => {
    setToast(message);
    setHistory(null);
    await refresh();
  };

  const handleViewSnapshot = async (version: number) => {
    try {
      const detail = await adminVerificationService.getSnapshotByVersion(supplierId, version);
      setSelectedSnapshot(detail);
    } catch {
      setToast('Failed to load snapshot details.');
    }
  };

  if (loading && !dossier) {
    return (
      <Box aria-busy="true" data-testid="dossier-loading">
        <Skeleton variant="rounded" height={96} sx={{ borderRadius: 3, mb: 3 }} />
        <Skeleton variant="rounded" height={72} sx={{ borderRadius: 2.5, mb: 2 }} />
        <Skeleton variant="rounded" height={420} sx={{ borderRadius: 3 }} />
      </Box>
    );
  }

  if (error || !dossier) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void refresh()}>
            Retry
          </Button>
        }
      >
        {error ?? 'Unable to load supplier dossier.'}
      </Alert>
    );
  }

  const actions = getAdminActionAvailability(status);

  return (
    <Box data-testid="verification-detail-page">
      <GlobalStyles
        styles={{
          '@media print': {
            'header, nav, .no-print': {
              display: 'none !important',
            },
          },
        }}
      />

      {/* Back link */}
      <Box className="no-print" sx={{ mb: 1.5 }}>
        <Button
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={() => guard.confirmNavigation(() => navigate('/admin/reviews'))}
        >
          Back to Review Queue
        </Button>
      </Box>

      {/* Sticky Header */}
      <Paper
        elevation={0}
        data-testid="dossier-sticky-header"
        sx={{
          position: 'sticky',
          top: 72,
          zIndex: (t) => t.zIndex.appBar - 1,
          p: { xs: 2, sm: 2.5 },
          mb: 2.5,
          borderRadius: 3,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: (t) => t.shadows[1],
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.75 }}>
              <Typography variant="h6" component="h1" sx={{ fontWeight: 700 }}>
                {dossier.supplierName || dossier.supplierCode}
              </Typography>
              <Chip label={dossier.supplierCode} size="small" variant="outlined" sx={{ fontFamily: 'monospace', fontWeight: 700 }} />
              <StatusChip status={status} />
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              {dossier.submissionReference ? `Ref: ${dossier.submissionReference} • ` : ''}
              Submitted: {dossier.submittedAt ? new Date(dossier.submittedAt).toLocaleString() : 'Not submitted'}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} className="no-print" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            <Tooltip title="Print official Safari KYC dossier (includes Section I)">
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                startIcon={<PrintOutlinedIcon />}
                onClick={() => {
                  void loadAdminDossierPrintData(dossier).then((data) => printKycDocument(data));
                }}
                data-testid="dossier-print-btn"
              >
                Print
              </Button>
            </Tooltip>

            <Tooltip title="Download official Safari KYC dossier (HTML / Save as PDF)">
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                startIcon={<DownloadOutlinedIcon />}
                onClick={() => {
                  void loadAdminDossierPrintData(dossier).then((data) => downloadKycDocument(data));
                }}
                data-testid="dossier-download-btn"
              >
                Download
              </Button>
            </Tooltip>

            <Tooltip title={actions.requestInfoReason} arrow>
              <span>
                <Button
                  size="small"
                  variant="outlined"
                  color="warning"
                  startIcon={<RequestQuoteOutlinedIcon />}
                  disabled={!actions.canRequestInfo}
                  onClick={() => setRequestInfoOpen(true)}
                  data-testid="action-request-info-btn"
                >
                  Request Information
                </Button>
              </span>
            </Tooltip>

            <Tooltip title={actions.approveReason} arrow>
              <span>
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  startIcon={<CheckCircleOutlineIcon />}
                  disabled={!actions.canApprove}
                  onClick={() => setApproveOpen(true)}
                  data-testid="action-approve-btn"
                >
                  Approve
                </Button>
              </span>
            </Tooltip>

            <Tooltip title={actions.rejectReason} arrow>
              <span>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<BlockIcon />}
                  disabled={!actions.canReject}
                  onClick={() => setRejectOpen(true)}
                  data-testid="action-reject-btn"
                >
                  Reject
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </Box>
      </Paper>

      {/* Risk Summary Card */}
      {riskFlags.length > 0 && (
        <Card
          variant="outlined"
          sx={{ mb: 2.5, borderRadius: 2.5, borderColor: 'warning.main' }}
          data-testid="risk-summary-card"
        >
          <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
              Risk &amp; Compliance Flags ({riskFlags.length})
            </Typography>
            <Stack spacing={1}>
              {riskFlags.map((flag) => (
                <Box
                  key={`${flag.code}-${flag.message}`}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    flexWrap: 'wrap',
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {severityIcon(flag.severity)}
                    <Chip
                      size="small"
                      label={flag.severity}
                      color={flag.severity === 'High' ? 'error' : flag.severity === 'Medium' ? 'warning' : 'info'}
                      variant="outlined"
                      sx={{ height: 22, fontWeight: 700 }}
                    />
                    <Typography variant="body2">{flag.message}</Typography>
                  </Stack>
                  <Button
                    size="small"
                    variant="text"
                    className="no-print"
                    onClick={() => switchTab(tabIndexForSection(flag.relatedSection))}
                  >
                    View {flag.relatedSection}
                  </Button>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* 14 Scrollable Keyboard-Accessible Tabs */}
      <Paper variant="outlined" className="no-print" sx={{ mb: 2.5, borderRadius: 2.5 }}>
        <Tabs
          value={activeTab}
          onChange={(_, idx: number) => switchTab(idx)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Supplier verification dossier tabs"
        >
          {DOSSIER_TABS.map((t) => (
            <Tab
              key={t.key}
              label={t.label}
              data-testid={`dossier-tab-btn-${t.key}`}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            />
          ))}
        </Tabs>
      </Paper>

      {/* Active Tab Panel */}
      <Box role="tabpanel">
        {activeTab === 0 && <OverviewTab dossier={dossier} />}
        {activeTab === 1 && <SectionA1Tab dossier={dossier} />}
        {activeTab === 2 && <SectionA2Tab dossier={dossier} />}
        {activeTab === 3 && <SectionA3Tab dossier={dossier} />}
        {activeTab === 4 && <SectionBTab dossier={dossier} />}
        {activeTab === 5 && <SectionCTab dossier={dossier} />}
        {activeTab === 6 && <SectionDTab dossier={dossier} />}
        {activeTab === 7 && <SectionETab dossier={dossier} />}
        {activeTab === 8 && <SectionFTab dossier={dossier} />}
        {activeTab === 9 && (
          <AdminDocumentsTab
            supplierId={dossier.supplierId}
            documents={dossier.documents}
            isReadOnly={isReadOnly}
            onDocumentUpdated={async () => {
              setHistory(null);
              await refresh();
            }}
            onToast={(m) => setToast(m)}
          />
        )}
        {activeTab === 10 && <DeclarationTab dossier={dossier} />}
        {activeTab === 11 && (
          <SectionIFormTab
            sectionI={dossier.sectionI}
            isReadOnly={isReadOnly}
            canEdit={actions.canEditSectionI}
            staleVersionMessage={staleVersionMessage}
            onReloadLatest={refresh}
            onSave={saveSectionI}
            onDirtyChange={setSectionIDirty}
            onSavedToast={(m) => {
              setHistory(null);
              setToast(m);
            }}
          />
        )}

        {/* History Tab */}
        {activeTab === 12 && (
          <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-history">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Audit History
              </Typography>
              {historyLoading ? (
                <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                  <CircularProgress size={28} />
                </Box>
              ) : !history || history.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No history events recorded yet.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {history.map((item) => (
                    <Paper key={item.id} variant="outlined" sx={{ p: 1.75, borderRadius: 2 }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                          <HistoryIcon fontSize="small" color="primary" aria-hidden />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {item.action}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item.performedByRole}
                              {item.performedByUsername ? ` (${item.performedByUsername})` : ` #${item.performedByUserId}`}
                              {item.remarks ? ` • ${item.remarks}` : ''}
                            </Typography>
                          </Box>
                        </Stack>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                          <Chip label={item.previousStatus} size="small" variant="outlined" />
                          <ArrowForwardIcon sx={{ fontSize: 14 }} aria-hidden />
                          <Chip label={item.newStatus} size="small" color="primary" variant="outlined" />
                          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            {new Date(item.createdAt).toLocaleString()}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        )}

        {/* Submissions Snapshots Tab */}
        {activeTab === 13 && (
          <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-submissions">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Submission Snapshots
              </Typography>
              {snapshotsLoading ? (
                <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                  <CircularProgress size={28} />
                </Box>
              ) : !snapshots || snapshots.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No submission snapshots found.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {snapshots.map((snap) => (
                    <Paper
                      key={snap.id}
                      variant="outlined"
                      sx={{ p: 2, borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
                    >
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          Version {snap.version} —{' '}
                          <Box component="span" sx={{ fontFamily: 'monospace' }}>
                            {snap.submissionReference}
                          </Box>
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Submitted {new Date(snap.submittedAt).toLocaleString()} • SHA-256: {snap.dataHash.slice(0, 12)}…
                        </Typography>
                      </Box>
                      <Button size="small" variant="outlined" onClick={() => void handleViewSnapshot(snap.version)}>
                        View Snapshot
                      </Button>
                    </Paper>
                  ))}

                  {selectedSnapshot && (
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                        Snapshot v{selectedSnapshot.version} ({selectedSnapshot.submissionReference})
                      </Typography>
                      <Box
                        component="pre"
                        sx={{
                          m: 0,
                          p: 1.5,
                          overflowX: 'auto',
                          maxHeight: 360,
                          fontSize: '0.78rem',
                          fontFamily: 'monospace',
                          bgcolor: 'background.paper',
                          borderRadius: 1.5,
                          border: 1,
                          borderColor: 'divider',
                        }}
                      >
                        {(() => {
                          try {
                            return JSON.stringify(JSON.parse(selectedSnapshot.dataJson), null, 2);
                          } catch {
                            return selectedSnapshot.dataJson;
                          }
                        })()}
                      </Box>
                    </Paper>
                  )}
                </Stack>
              )}
            </CardContent>
          </Card>
        )}
      </Box>

      {/* Action Dialogs */}
      <RequestInfoDialog
        open={requestInfoOpen}
        supplierId={dossier.supplierId}
        onClose={() => setRequestInfoOpen(false)}
        onSuccess={(msg) => void handleActionSuccess(msg)}
      />

      <ApproveSupplierDialog
        open={approveOpen}
        supplierId={dossier.supplierId}
        sectionI={dossier.sectionI}
        defaultApprover={username ?? undefined}
        onClose={() => setApproveOpen(false)}
        onSuccess={(msg) => void handleActionSuccess(msg)}
      />

      <RejectSupplierDialog
        open={rejectOpen}
        supplierId={dossier.supplierId}
        onClose={() => setRejectOpen(false)}
        onSuccess={(msg) => void handleActionSuccess(msg)}
      />

      <UnsavedChangesDialog open={guard.dialogOpen} onStay={guard.cancel} onDiscard={guard.confirmDiscard} />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4500}
        onClose={() => setToast(null)}
        message={toast ?? ''}
      />
    </Box>
  );
}
