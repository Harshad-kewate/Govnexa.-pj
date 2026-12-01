import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { MapPin } from 'lucide-react';
import { SectionHeader } from '../components/common/SectionHeader';
import { LoginPage } from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';

describe('SectionHeader Component', () => {
  it('renders title, subtitle, and badge', () => {
    render(
      <BrowserRouter>
        <SectionHeader
          title="District Map"
          subtitle="Madhya Pradesh spatial intelligence"
          icon={MapPin}
          badgeText="12 Districts"
        />
      </BrowserRouter>
    );

    expect(screen.getByText('District Map')).toBeInTheDocument();
    expect(screen.getByText('Madhya Pradesh spatial intelligence')).toBeInTheDocument();
    expect(screen.getByText('12 Districts')).toBeInTheDocument();
  });
});

describe('LoginPage Component', () => {
  it('renders email, password toggle, and validation errors', () => {
    render(
      <AuthProvider>
        <BrowserRouter>
          <LoginPage />
        </BrowserRouter>
      </AuthProvider>
    );

    expect(screen.getByText('GOVNEXA')).toBeInTheDocument();
    const pwdInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(pwdInput.type).toBe('password');

    const toggleBtn = screen.getByLabelText('Show password');
    fireEvent.click(toggleBtn);
    expect(pwdInput.type).toBe('text');

    const loginBtn = screen.getByRole('button', { name: /^login$/i });
    fireEvent.click(loginBtn);

    expect(screen.getByText(/enter a valid official email address/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your account password/i)).toBeInTheDocument();
  });
});
