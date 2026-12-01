import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

describe('ConfirmDialog Component', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={false}
        title="Test Modal"
        message="Are you sure?"
        onConfirm={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders title, message, and action buttons when open', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        title="Deploy Intervention"
        message="This will initiate deployment for Ward 12."
        confirmLabel="Deploy Now"
        cancelLabel="Discard"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Deploy Intervention')).toBeInTheDocument();
    expect(screen.getByText('This will initiate deployment for Ward 12.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deploy Now' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button is clicked', () => {
    const onConfirmMock = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        title="Confirm Step"
        message="Proceed?"
        onConfirm={onConfirmMock}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /confirm action/i }));
    expect(onConfirmMock).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when cancel button is clicked', () => {
    const onCloseMock = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        title="Confirm Step"
        message="Proceed?"
        onConfirm={vi.fn()}
        onClose={onCloseMock}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it('triggers close on Escape key press for keyboard accessibility', () => {
    const onCloseMock = vi.fn();
    render(
      <ConfirmDialog
        isOpen={true}
        title="Accessible Modal"
        message="Press Escape to exit"
        onConfirm={vi.fn()}
        onClose={onCloseMock}
      />
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });
});
