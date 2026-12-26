import React from 'react';
import { LegalScreen } from '../components/LegalScreen';
import { PRIVACY } from '../lib/legal';

// Text lives in lib/legal.ts, which also builds the standalone /privacy page.
export default function PrivacyPolicyScreen({ onClose, onBack }: { onClose?: () => void; onBack?: () => void }) {
  return <LegalScreen doc={PRIVACY} onClose={onClose} onBack={onBack} />;
}
