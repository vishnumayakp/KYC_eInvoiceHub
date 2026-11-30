import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';

describe('useUnsavedChangesGuard', () => {
  it('is silent when clean: runs action immediately without opening dialog', () => {
    const { result } = renderHook(() => useUnsavedChangesGuard(false));
    const action = vi.fn();

    act(() => {
      result.current.confirmNavigation(action);
    });

    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.dialogOpen).toBe(false);
  });

  it('warns when dirty: opens dialog and does not run action immediately', () => {
    const { result } = renderHook(() => useUnsavedChangesGuard(true));
    const action = vi.fn();

    act(() => {
      result.current.confirmNavigation(action);
    });

    expect(action).not.toHaveBeenCalled();
    expect(result.current.dialogOpen).toBe(true);

    // Cancel leaves dialog and does not execute action
    act(() => {
      result.current.cancel();
    });
    expect(result.current.dialogOpen).toBe(false);
    expect(action).not.toHaveBeenCalled();
  });

  it('runs deferred action on confirmDiscard when dirty', () => {
    const { result } = renderHook(() => useUnsavedChangesGuard(true));
    const action = vi.fn();

    act(() => {
      result.current.confirmNavigation(action);
    });
    expect(result.current.dialogOpen).toBe(true);

    act(() => {
      result.current.confirmDiscard();
    });
    expect(result.current.dialogOpen).toBe(false);
    expect(action).toHaveBeenCalledTimes(1);
  });
});
