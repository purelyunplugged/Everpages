import React from 'react';

interface SpotifyBrandMarkProps {
  className?: string;
  tone?: 'green' | 'light' | 'dark';
}

// Official Spotify icon mark (rounded circle + three curved acoustic bars)
// Strictly used for Spotify attribution per https://developer.spotify.com/documentation/design
export const SpotifyBrandMark: React.FC<SpotifyBrandMarkProps> = ({
  className = 'w-5 h-5',
  tone = 'green',
}) => {
  const fill =
    tone === 'green' ? '#1ED760' : tone === 'light' ? '#FBF4EC' : '#191414';
  const barFill = tone === 'green' ? '#191414' : tone === 'light' ? '#5B0435' : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label="Spotify"
    >
      <circle cx="12" cy="12" r="11" fill={fill} />
      <path
        d="M17.2 10.6C14 8.7 8.7 8.5 5.6 9.5c-.5.1-1-.2-1.1-.6-.1-.5.2-1 .6-1.1 3.6-1.1 9.5-.9 13.1 1.3.4.3.6.8.3 1.2-.3.4-.8.5-1.3.3Zm-.1 2.9c-.2.4-.7.5-1.1.3-2.7-1.6-6.8-2.1-10-1.1-.4.1-.9-.1-1-.5-.1-.4.1-.9.5-1 3.7-1.1 8.2-.6 11.3 1.3.4.2.5.7.3 1Zm-1.2 2.7c-.2.3-.6.4-.9.2-2.3-1.4-5.2-1.7-8.7-.9-.3.1-.7-.1-.8-.5-.1-.3.1-.7.5-.8 3.8-.9 7-.5 9.6 1.1.4.2.5.6.3.9Z"
        fill={barFill}
      />
    </svg>
  );
};
