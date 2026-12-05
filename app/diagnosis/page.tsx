import { Suspense } from 'react';
import { DiagnosisClient } from '@/components/diagnosis-client';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';

export default function DiagnosisPage() {
  return (
    <Suspense fallback={<PageLoadingSkeleton />}>
      <DiagnosisClient />
    </Suspense>
  );
}
