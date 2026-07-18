import React from 'react';

// Coloured dot per social platform + tooltip with mention counts.
// Renders nothing when no reception data is available (graceful pre-Phase-4).

const PLATFORM_COLOURS = {
  reddit: '#ff4500',
  youtube: '#ff0000',
  bluesky: '#0085ff',
  mastodon: '#6364ff',
};

export default function ReceptionBadges({ mentions, score }) {
  if (!mentions || Object.keys(mentions).length === 0) return null;

  const total = Object.values(mentions).reduce((a, b) => a + b, 0);
  const scorePct = score !== undefined ? Math.round(score * 100) : null;
  const tooltip = Object.entries(mentions)
    .map(([p, n]) => `${p}: ${n}`)
    .join(' · ');

  return (
    <div
      title={`Reception ${scorePct !== null ? `${scorePct}%` : ''} · ${tooltip} · total ${total}`}
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 4,
        marginTop: 8,
        alignItems: 'center',
      }}
    >
      {Object.entries(mentions).map(([platform, count]) => (
        <span
          key={platform}
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: PLATFORM_COLOURS[platform] || '#888',
            opacity: count > 0 ? 1 : 0.3,
          }}
        />
      ))}
      {scorePct !== null && (
        <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 4 }}>
          {scorePct}%
        </span>
      )}
    </div>
  );
}
