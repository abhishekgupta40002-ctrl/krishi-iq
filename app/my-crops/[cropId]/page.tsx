import { Suspense } from 'react';
import { CropDetailClient } from '@/components/crop-detail-client';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';

export default function CropDetailPage({
  params,
}: PageProps<'/my-crops/[cropId]'>) {
  return (
    <Suspense fallback={<PageLoadingSkeleton />}>
      <CropDetailClient params={params} />
    </Suspense>
  );
}
