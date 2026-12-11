'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { templates } from '@/lib/templates';
import TemplateClayIcon from '@/components/TemplateClayIcon';

const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

export function HeroPills() {
  const [displayTemplates, setDisplayTemplates] = useState(templates);

  useEffect(() => {
    setDisplayTemplates(shuffleArray(templates));
  }, []);

  return (
    <div className="hero-pills-container">
      <div className="hero-pills">
        {displayTemplates.slice(0, 8).map((t) => (
          <Link key={t.id} href={`/create?template=${t.id}`} className="hero-pill-item">
            <TemplateClayIcon templateId={t.id} size={18} />
            <span>{t.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BentoGrid() {
  const [displayTemplates, setDisplayTemplates] = useState(templates);

  useEffect(() => {
    setDisplayTemplates(shuffleArray(templates));
  }, []);

  return (
    <div className="bento-grid">
      {displayTemplates.map((t) => (
        <Link key={t.id} href={`/create?template=${t.id}`} className="bento-card">
          <div>
            <div className="bento-card-header">
              <span className="bento-emoji">
                <TemplateClayIcon templateId={t.id} size={32} />
              </span>
              <h3 className="bento-card-title">{t.title}</h3>
            </div>
            <p className="bento-card-desc">{t.description}</p>
          </div>

          <div className="bento-card-footer" style={{ justifyContent: 'flex-end' }}>
            <span className="bento-cta">
              Create Now →
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
