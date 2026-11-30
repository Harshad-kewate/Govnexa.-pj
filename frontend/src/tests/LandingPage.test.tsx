import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { LandingPage } from '../pages/LandingPage';
import { AuthProvider } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';

describe('LandingPage Component', () => {
  it('renders GOVNEXA branding and tagline correctly', () => {
    render(
      <AuthProvider>
        <BrowserRouter>
          <LandingPage />
        </BrowserRouter>
      </AuthProvider>
    );

    const taglines = screen.getAllByText(/Predict\. Prevent\./i);
    expect(taglines.length).toBeGreaterThan(0);

    const exploreBtns = screen.getAllByText(/Explore Platform/i);
    expect(exploreBtns.length).toBeGreaterThan(0);

    expect(screen.getByText(/View How It Works/i)).toBeInTheDocument();
  });
});

describe('Badge Component', () => {
  it('renders badge with correct text', () => {
    render(<Badge variant="success">Resolved</Badge>);
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });
});
