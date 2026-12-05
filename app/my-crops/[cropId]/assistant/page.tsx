import { Suspense } from 'react';
import { CropAssistantClient } from '@/components/crop-assistant-client';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';

export default function CropAssistantPage({
  params,
  searchParams,
}: PageProps<'/my-crops/[cropId]/assistant'>) {
  return (
    <Suspense fallback={<PageLoadingSkeleton />}>
      <CropAssistantClient params={params} searchParams={searchParams} />
    </Suspense>
  );
}
