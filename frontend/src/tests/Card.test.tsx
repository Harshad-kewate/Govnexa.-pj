import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

describe('Card Component', () => {
  it('renders card title, subtitle, and children', () => {
    render(
      <Card title="Recurrence Velocity" subtitle="Past 30 Days">
        <p>Metric content here</p>
      </Card>
    );

    expect(screen.getByText('Recurrence Velocity')).toBeInTheDocument();
    expect(screen.getByText('Past 30 Days')).toBeInTheDocument();
    expect(screen.getByText('Metric content here')).toBeInTheDocument();
  });
});

describe('LoadingSpinner Component', () => {
  it('renders default message', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText(/loading\.\.\./i)).toBeInTheDocument();
  });

  it('renders custom message', () => {
    render(<LoadingSpinner message="Evaluating ML clusters..." />);
    expect(screen.getByText('Evaluating ML clusters...')).toBeInTheDocument();
  });
});
