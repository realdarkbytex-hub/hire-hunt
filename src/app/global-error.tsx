'use client';

// Replaces the root layout when it fails, so it must define html/body and
// cannot rely on globals.css or theme tokens.
export default function GlobalError({ retry }: { error: Error; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#071D16',
          color: '#EAF7F0',
          fontFamily: 'system-ui, sans-serif',
          padding: '24px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: 420, textAlign: 'center' }}>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Something went wrong</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: '#A9CBB9', margin: '0 0 20px' }}>
            HireHunt could not load. Please try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: 44,
              padding: '0 20px',
              borderRadius: 10,
              border: 'none',
              background: '#5EBE97',
              color: '#071D16',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
