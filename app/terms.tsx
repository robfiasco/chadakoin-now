import React from 'react';
import { LegalScreen } from '../components/LegalScreen';
import { TERMS } from '../lib/legal';

// Text lives in lib/legal.ts, which also builds the standalone /terms page.
export default function TermsOfUseScreen({ onClose, onBack }: { onClose?: () => void; onBack?: () => void }) {
  return <LegalScreen doc={TERMS} onClose={onClose} onBack={onBack} />;
}
