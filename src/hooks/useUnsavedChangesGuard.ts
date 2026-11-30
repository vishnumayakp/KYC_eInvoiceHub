import { useCallback, useEffect, useRef, useState } from 'react';

export interface UnsavedChangesGuard {
  /** Runs `action` immediately when clean; otherwise opens the confirm dialog and defers it. */
  confirmNavigation: (action: () => void) => void;
  dialogOpen: boolean;
  /** User chose to discard changes: runs the pending action. */
  confirmDiscard: () => void;
  /** User chose to stay. */
  cancel: () => void;
}

/**
 * Guards against losing unsaved section changes:
 * - browser refresh / tab close (beforeunload) while dirty
 * - in-app navigation between sections via confirmNavigation()
 */
export function useUnsavedChangesGuard(isDirty: boolean): UnsavedChangesGuard {
  const [dialogOpen, setDialogOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isDirty) return undefined;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Legacy browsers require returnValue to be set.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const confirmNavigation = useCallback(
    (action: () => void) => {
      if (!isDirty) {
        action();
        return;
      }
      pending.current = action;
      setDialogOpen(true);
    },
    [isDirty],
  );

  const confirmDiscard = useCallback(() => {
    setDialogOpen(false);
    const action = pending.current;
    pending.current = null;
    action?.();
  }, []);

  const cancel = useCallback(() => {
    pending.current = null;
    setDialogOpen(false);
  }, []);

  return { confirmNavigation, dialogOpen, confirmDiscard, cancel };
}

export default useUnsavedChangesGuard;
