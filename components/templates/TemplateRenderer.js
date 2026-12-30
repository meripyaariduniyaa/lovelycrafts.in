'use client';

import React from 'react';
import BirthdayExperience from './birthday/BirthdayExperience';
import ProposalExperience from './proposal/ProposalExperience';
import AnniversaryExperience from './anniversary/AnniversaryExperience';
import ApologyExperience from './apology/ApologyExperience';
import IMissYouExperience from './missyou/IMissYouExperience';
import NewYearExperience from './seasonal/NewYearExperience';
import NewYear2027Experience from './seasonal/NewYear2027Experience';
import ValentineWeekExperience from './seasonal/ValentineWeekExperience';

/**
 * 5-Template Experience Dispatcher
 * Templates:
 * - 'proposal'           -> ProposalExperience
 * - 'birthday'           -> BirthdayExperience
 * - 'anniversary'        -> AnniversaryExperience
 * - 'emotional-apology'  -> ApologyExperience
 * - 'i-miss-you'         -> IMissYouExperience
 */
export default function TemplateRenderer({ note, isPreview = false, onReachEnd, onGoToReact, reactUrl }) {
  if (!note) return null;

  const templateId = note.template || 'proposal';
  let experience;

  switch (templateId) {
    case 'proposal':
      experience = <ProposalExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
      break;
    case 'anniversary':
      experience = <AnniversaryExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
      break;
    case 'emotional-apology':
      experience = <ApologyExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
      break;
    case 'birthday':
      experience = <BirthdayExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
      break;
    case 'i-miss-you':
      experience = <IMissYouExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
      break;
    case 'new-year':
      experience = <NewYearExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} />;
      break;
    case 'new-year-2027':
      experience = <NewYear2027Experience note={note} isPreview={isPreview} />;
      break;
    case 'valentine-week':
      experience = <ValentineWeekExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} />;
      break;
    default:
      experience = <ProposalExperience note={note} isPreview={isPreview} onReachEnd={onReachEnd} onGoToReact={onGoToReact} reactUrl={reactUrl} />;
  }

  return (
    <div
      className={`experience-wrapper lc-clay-experience lc-clay-${templateId} ${isPreview ? 'is-preview-mockup' : ''}`}
      style={{
        width: '100%',
        height: isPreview ? '100%' : 'auto',
        minHeight: isPreview ? '100%' : '100vh',
        position: 'relative',
        overflow: isPreview ? 'hidden' : 'visible',
      }}
    >
      {experience}
    </div>
  );
}
