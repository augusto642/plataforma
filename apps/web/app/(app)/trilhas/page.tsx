'use client';

import React, { useState } from 'react';
import { AdultEligibilityGate } from '../../components/AdultEligibilityGate';
import { TrackCatalog } from './track-catalog';

export default function TrilhasPage() {
  const [confirmed, setConfirmed] = useState(false);

  if (!confirmed) {
    return <AdultEligibilityGate requireServerToken onConfirm={() => setConfirmed(true)} />;
  }

  return <TrackCatalog onReconfirmEligibility={() => setConfirmed(false)} />;
}
