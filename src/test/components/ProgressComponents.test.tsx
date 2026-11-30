import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProgressRing from '../../components/supplier-form/ProgressRing';
import FormProgressBar from '../../components/supplier-form/FormProgressBar';

describe('Progress Components', () => {
  it('renders percentage and ProgressRing text accurately', () => {
    render(<ProgressRing percent={45} />);
    expect(screen.getByTestId('progress-ring-value')).toHaveTextContent('45%');
    expect(screen.getByText('complete')).toBeInTheDocument();
  });

  it('clamps values below 0 and above 100 in ProgressRing', () => {
    const { rerender } = render(<ProgressRing percent={-10} />);
    expect(screen.getByTestId('progress-ring-value')).toHaveTextContent('0%');

    rerender(<ProgressRing percent={150} />);
    expect(screen.getByTestId('progress-ring-value')).toHaveTextContent('100%');
  });

  it('renders FormProgressBar with progress count and percent', () => {
    render(<FormProgressBar percent={55} completedCount={6} totalSections={11} />);
    expect(screen.getByTestId('progress-count')).toHaveTextContent('6 of 11 sections complete');
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('55%');
  });
});
