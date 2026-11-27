'use client';

import Link from 'next/link';

export default function GlobalError({ reset }) {
  return (
    <div style={{
      minHeight: '80vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '120px 24px 60px',
      textAlign: 'center',
      background: 'radial-gradient(circle at 50% 30%, rgba(212, 175, 55, 0.08) 0%, rgba(12, 11, 10, 1) 70%)',
    }}>
      <div style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '48px 32px',
        background: 'rgba(22, 20, 18, 0.85)',
        border: '1px solid rgba(212, 175, 55, 0.25)',
        borderRadius: '12px',
      }}>
        <span style={{
          display: 'inline-block',
          fontSize: '0.85rem',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: '#d4af37',
          marginBottom: '16px',
        }}>
          Atelier Interruption — 500
        </span>
        <h1 style={{
          fontFamily: 'var(--font-display, Georgia, serif)',
          fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)',
          fontWeight: 400,
          color: '#f5f0eb',
          margin: '0 0 16px',
        }}>
          Something Went Awry
        </h1>
        <p style={{ color: '#a89f91', fontSize: '1rem', lineHeight: 1.6, margin: '0 0 28px' }}>
          We encountered an unexpected issue while preparing this page. Please try again or return to our fragrance vault.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', justifyContent: 'center' }}>
          <button type="button" onClick={() => reset()} className="btn btn-primary">
            Try Again
          </button>
          <Link href="/" className="btn btn-ghost">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
