'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import WaxSealEnvelope from '@/components/WaxSealEnvelope';
import VoiceNotePlayer from '@/components/VoiceNotePlayer';
import ExperienceProgress from '@/components/templates/common/ExperienceProgress';
import FinalGiftScreen from '@/components/templates/common/FinalGiftScreen';
import CountdownLockScreen from '@/components/templates/common/CountdownLockScreen';
import {
  BackgroundMusicProvider,
  useBackgroundMusic,
} from '@/components/templates/common/BackgroundMusic';
import { normalizeGiftNote } from '@/lib/mechanics-config';
import { trackGiftEvent } from '@/lib/analytics';

function RecipientExperienceInner({ normalized, templateId }) {
  const reduceMotion = useReducedMotion();
  const bgMusic = useBackgroundMusic();
  const customDetails = normalized.custom_details || {};
  const hasPasscode = Boolean(customDetails.passcode || customDetails.secret_question);

  const [isUnlocked, setIsUnlocked] = useState(!hasPasscode);
  const [isEnvelopeOpened, setIsEnvelopeOpened] = useState(false);
  const [isAtEnd, setIsAtEnd] = useState(false);

  const targetSlug = normalized?.slug || normalized?.custom_slug || normalized?.id || '';
  const reactUrl = targetSlug ? `/p/${encodeURIComponent(targetSlug)}/react` : `/p/${encodeURIComponent(normalized?.id || '')}/react`;
  const firstPhotoUrl = Array.isArray(normalized.image_urls) && normalized.image_urls.length > 0
    ? (typeof normalized.image_urls[0] === 'string' ? normalized.image_urls[0] : normalized.image_urls[0]?.url || null)
    : null;

  const handleGoToReact = useCallback(() => {
    if (reactUrl) {
      window.location.href = reactUrl;
    }
  }, [reactUrl]);

  // Track view event once per session
  useEffect(() => {
    if (!normalized?.id) return;
    const viewKey = `viewed_note_${normalized.id}`;
    if (!sessionStorage.getItem(viewKey)) {
      sessionStorage.setItem(viewKey, '1');
      fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noteId: normalized.id, action: 'view' }),
      }).catch((e) => console.warn('Could not record view', e));
    }
  }, [normalized?.id]);

  const handleEnvelopeOpen = useCallback(() => {
    bgMusic?.start?.();
    setIsEnvelopeOpened(true);
    trackGiftEvent('gift_open', {
      template: templateId,
      templateId,
      ...(normalized.themeId ? { themeId: normalized.themeId } : {}),
      mechanicsVersion: normalized.mechanicsVersion,
      hasVoice: normalized.hasVoice,
      hasCountdown: normalized.hasCountdown,
    });
  }, [bgMusic, templateId, normalized.themeId, normalized.mechanicsVersion, normalized.hasVoice, normalized.hasCountdown]);

  const handleReachEnd = useCallback((ended) => {
    setIsAtEnd(Boolean(ended));
  }, []);

  // Keep the sealed envelope / gift box visible while the optional passcode prompt is shown.
  if (!isEnvelopeOpened) {
    return (
      <WaxSealEnvelope
        template={templateId}
        recipientName={normalized.recipient_name}
        senderName={customDetails.sender_name}
        showSenderName={normalized.mechanicConfig.showSenderName}
        preloadImageUrl={firstPhotoUrl}
        isLocked={!isUnlocked}
        passcode={customDetails.passcode}
        secretQuestion={customDetails.secret_question}
        onUnlocked={() => setIsUnlocked(true)}
        onOpen={handleEnvelopeOpen}
      />
    );
  }

  return (
    <div className="recipient-experience-container">
      <ExperienceProgress
        template={templateId}
        currentStep={isAtEnd ? 5 : 2}
        totalSteps={5}
      />

      {/* Main Experience Template — mobile-first centered column */}
      <motion.div
        className="recipient-template-entry"
        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <TemplateRenderer
          note={normalized}
          isPreview={false}
          onReachEnd={handleReachEnd}
          onGoToReact={handleGoToReact}
          reactUrl={reactUrl}
        />
      </motion.div>

      {/* §3.8 + §3.9 Final Screen — ONLY after last scene */}
      <AnimatePresence>
        {isAtEnd && (
          <div className="experience-completion-section">
            <FinalGiftScreen
              template={templateId}
              themeId={normalized.themeId || null}
              recipientName={normalized.recipient_name}
              senderName={customDetails.sender_name}
              showSenderName={normalized.mechanicConfig.showSenderName}
              photoUrl={firstPhotoUrl}
              reactUrl={reactUrl}
              onGoToReact={handleGoToReact}
              voicePlayerSlot={
                normalized.voiceNoteUrl ? (
                  <VoiceNotePlayer
                    audioUrl={normalized.voiceNoteUrl}
                    senderName={normalized.mechanicConfig.showSenderName ? customDetails.sender_name : ''}
                    template={templateId}
                    durationSec={normalized.voiceNoteDurationSec}
                  />
                ) : null
              }
            />
          </div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .recipient-experience-container {
          position: relative;
          min-height: 100dvh;
          width: 100%;
          max-width: 100vw;
          overflow-x: hidden;
        }

        .experience-completion-section {
          width: 100%;
          max-width: 430px;
          margin: 0 auto;
          z-index: 20;
          position: relative;
        }
      `}</style>
    </div>
  );
}

export default function RecipientExperienceWrapper({ note }) {
  const router = useRouter();
  const normalized = useMemo(() => normalizeGiftNote(note), [note]);
  const templateId = normalized.template || 'proposal';

  const handleCountdownUnlocked = useCallback(() => {
    router.refresh();
  }, [router]);

  // "My 2027 Begins With You" owns its own opening, scenes, toast & final branding screen.
  if (templateId === 'new-year-2027') {
    return (
      <div className="recipient-experience-container" style={{ width: '100%', minHeight: '100dvh' }}>
        <TemplateRenderer note={normalized} isPreview={false} />
      </div>
    );
  }

  // Server-enforced countdown lock: show only themed countdown screen with zero content.
  if (note?.isLocked === true) {
    return (
      <CountdownLockScreen
        note={note}
        onUnlocked={handleCountdownUnlocked}
      />
    );
  }

  return (
    <BackgroundMusicProvider
      template={templateId}
      musicTrack={normalized.musicTrack}
    >
      <RecipientExperienceInner
        normalized={normalized}
        templateId={templateId}
      />
    </BackgroundMusicProvider>
  );
}
