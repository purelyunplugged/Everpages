import React from 'react';
import { BookTheme, ScrapbookPage } from '../types/scrapbook';
import { resolvePageAppearance } from '../data/scrapbookPalettes';

interface ScrapbookPageSurfaceProps {
  page: ScrapbookPage;
  bookTheme?: BookTheme;
  className?: string;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  style?: React.CSSProperties;
}

/**
 * Renders a scrapbook spread with independent:
 * 1. Outer page mat / background color (backgroundColor)
 * 2. Inner paper sheet color (paperColor)
 * 3. Pure layered texture overlay (.paper-texture-*) with adjustable textureIntensity (0..100)
 */
export const ScrapbookPageSurface: React.FC<ScrapbookPageSurfaceProps> = ({
  page,
  bookTheme,
  className = '',
  children,
  onClick,
  style,
}) => {
  const appearance = resolvePageAppearance(page, bookTheme);
  const hasDistinctMat =
    appearance.backgroundColor.toUpperCase() !== appearance.paperColor.toUpperCase();

  const isTransparentVellum = appearance.paperStyle === 'transparent';

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundColor: appearance.backgroundColor,
        color: appearance.textColor,
        ...style,
      }}
    >
      {/* Inner Paper Sheet Layer (respects inset mat when background differs from paper) */}
      <div
        className={`absolute transition-colors duration-200 ${
          hasDistinctMat ? 'inset-3 rounded-[4px] shadow-[0_2px_10px_rgba(0,0,0,0.08)]' : 'inset-0'
        }`}
        style={{
          backgroundColor: isTransparentVellum ? 'transparent' : appearance.paperColor,
        }}
        aria-hidden="true"
      >
        {isTransparentVellum && (
          <div
            className="absolute inset-0 backdrop-blur-[3px]"
            style={{ backgroundColor: appearance.paperColor, opacity: 0.64 }}
          />
        )}

        {/* Independent Layered Texture Overlay controlled strictly by textureIntensity */}
        <div
          className={`absolute inset-0 pointer-events-none ${appearance.paperMeta.textureClass}`}
          style={{ opacity: appearance.textureIntensity / 100 }}
        />
      </div>

      {/* Interactive Elements & Canvas Children */}
      {children}
    </div>
  );
};
