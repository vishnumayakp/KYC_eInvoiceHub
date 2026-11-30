import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';

interface UnsavedChangesDialogProps {
  open: boolean;
  onStay: () => void;
  onDiscard: () => void;
}

export default function UnsavedChangesDialog({ open, onStay, onDiscard }: UnsavedChangesDialogProps) {
  return (
    <Dialog open={open} onClose={onStay} maxWidth="xs" fullWidth aria-labelledby="unsaved-changes-title">
      <DialogTitle id="unsaved-changes-title" sx={{ fontWeight: 700 }}>
        Unsaved changes
      </DialogTitle>
      <DialogContent>
        <DialogContentText variant="body2">
          You have changes in this section that have not been saved. If you leave now, they will be lost.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onDiscard} color="warning">
          Discard changes
        </Button>
        <Button onClick={onStay} variant="contained" autoFocus>
          Stay on section
        </Button>
      </DialogActions>
    </Dialog>
  );
}
