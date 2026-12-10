import React from 'react';
import { motion } from 'motion/react';
import { Feather, Lock, MailOpen, Sparkles, X } from 'lucide-react';
import { HiddenLayerContent } from '../types/scrapbook';
import { PrivacyIndicator } from './PrivacyBadge';

interface SecretLayerModalProps {
  hiddenLayer: HiddenLayerContent;
  onClose: () => void;
}

export const SecretLayerModal: React.FC<SecretLayerModalProps> = ({ hiddenLayer, onClose }) => {
  const animVariants = {
    unfold: {
      initial: { opacity: 0, scaleY: 0.25, rotateX: 35 },
      animate: { opacity: 1, scaleY: 1, rotateX: 0 },
    },
    envelope: {
      initial: { opacity: 0, y: 40, scale: 0.92 },
      animate: { opacity: 1, y: 0, scale: 1 },
    },
    flip: {
      initial: { opacity: 0, rotateY: 90 },
      animate: { opacity: 1, rotateY: 0 },
    },
    peel: {
      initial: { opacity: 0, rotate: -10, scale: 0.85 },
      animate: { opacity: 1, rotate: 0, scale: 1 },
    },
    compartment: {
      initial: { opacity: 0, x: -24, scale: 0.94 },
      animate: { opacity: 1, x: 0, scale: 1 },
    },
  }[hiddenLayer.animation];

  const animationLabel = {
    unfold: 'Unfolding paper note',
    envelope: 'Opened secret envelope',
    flip: 'Back of photograph',
    peel: 'Beneath the sticker',
    compartment: 'Hidden keepsake compartment',
  }[hiddenLayer.animation];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#230916]/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={animVariants.initial}
        animate={animVariants.animate}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full stationery-card paper-sheet-shadow rounded-2xl p-6 sm:p-8 relative"
      >
        {/* Decorative Envelope/Pocket Flap Line */}
        {hiddenLayer.animation === 'envelope' && (
          <div className="flex items-center gap-2 text-xs text-[#A4524C] mb-2">
            <MailOpen className="w-4 h-4 text-[#A4524C]" />
            <span className="font-typewriter tracking-wider uppercase">{animationLabel}</span>
          </div>
        )}
        {hiddenLayer.animation !== 'envelope' && (
          <div className="flex items-center gap-2 text-xs text-[#A4524C] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#EDA062]" />
            <span className="font-typewriter tracking-wider uppercase">{animationLabel}</span>
          </div>
        )}

        <button
          onClick={onClose}
          aria-label="Close hidden memory"
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[#EEDCC5] text-[#633F34] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-serif-display text-2xl font-semibold text-[#5B0435] pr-8">
          {hiddenLayer.title}
        </h2>

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <PrivacyIndicator privacy={hiddenLayer.privacy} />
          {hiddenLayer.isSecretDiaryParagraph && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#5B0435] text-[#EDA062] text-[10px] font-semibold uppercase tracking-wider">
              <Feather className="w-3 h-3" />
              <span>Secret Diary Paragraph</span>
            </span>
          )}
          {hiddenLayer.privacy === 'private' && (
            <span className="text-[11px] text-[#633F34] flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#5B0435]" /> Hidden from shared views
            </span>
          )}
        </div>

        {hiddenLayer.photoSrc && (
          <div className="mt-4 bg-white p-2.5 pb-4 border border-[#E0AE7F]/50 paper-sheet-shadow photo-gloss-sheen -rotate-1 max-w-xs mx-auto">
            <img
              src={hiddenLayer.photoSrc}
              alt={hiddenLayer.title}
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
        )}

        <div
          className={`mt-5 p-4 rounded-xl border ${
            hiddenLayer.isSecretDiaryParagraph
              ? 'bg-[#FFFDF8] border-[#5B0435]/25 shadow-inner'
              : 'bg-white/85 border-[#633F34]/15'
          }`}
        >
          <p
            className={`${
              hiddenLayer.isSecretDiaryParagraph
                ? 'font-serif-display italic text-lg text-[#5B0435]'
                : 'font-handwritten text-2xl text-[#633F34]'
            } leading-relaxed whitespace-pre-wrap`}
          >
            {hiddenLayer.story}
          </p>
        </div>
      </motion.div>
    </div>
  );
};
