'use client';

import { useEffect } from 'react';
import { initFirebaseAnalytics } from '@/lib/firebase';

export function FirebaseAnalyticsInit() {
  useEffect(() => {
    void initFirebaseAnalytics();
  }, []);

  return null;
}
