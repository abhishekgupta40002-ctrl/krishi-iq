'use client';

import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, RefreshCw, Shrink, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '@/components/safe-image';
import { Button } from '@/components/ui/button';
import { formatBytes, resizeImageForDiagnosis } from '@/lib/image-resize';
import { cn } from '@/lib/utils';
import type { DiagnosisImageStats } from '@/types/krishi';

interface ImageUploaderProps {
  imageUrl: string | null;
  imageStats?: DiagnosisImageStats | null;
  maxDimension?: number;
  onImageProcessed: (payload: { dataUrl: string; stats: DiagnosisImageStats } | null) => void;
  onError?: (message: string) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function ImageUploader({
  imageUrl,
  imageStats,
  maxDimension = 640,
  onImageProcessed,
  onError,
  title = 'Upload Crop or Leaf Photo',
  subtitle = 'Drag and drop an image here, or capture directly from your phone camera. Images are automatically resized to save tokens.',
  compact = false,
}: ImageUploaderProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onError?.('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setResizing(true);
    try {
      const resized = await resizeImageForDiagnosis(file, {
        maxDimension,
        quality: 0.8,
      });
      onImageProcessed({ dataUrl: resized.dataUrl, stats: resized.stats });
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setResizing(false);
    }
  };

  const savedPercent =
    imageStats && imageStats.originalBytes > 0
      ? Math.max(
          0,
          Math.round(
            ((imageStats.originalBytes - imageStats.resizedBytes) / imageStats.originalBytes) * 100
          )
        )
      : null;

  return (
    <div className="space-y-3">
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />

      {imageUrl ? (
        <div className="overflow-hidden rounded-2xl border border-[#DCE6DA] bg-white">
          <div className={cn('relative w-full bg-[#EFF4EC]', compact ? 'h-44' : 'h-64 sm:h-72')}>
            <SafeImage
              src={imageUrl}
              alt="Selected crop preview"
              fill
              className="object-cover"
            />
            {resizing ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white backdrop-blur-xs">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-bold">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Resizing image...
                </span>
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF3EC] bg-[#FAFDF9] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#14532D]">
                <Shrink className="h-3.5 w-3.5 text-[#15803D]" />
                {imageStats
                  ? `Resized: ${imageStats.originalWidth}×${imageStats.originalHeight} (${formatBytes(
                      imageStats.originalBytes
                    )}) → ${imageStats.resizedWidth}×${imageStats.resizedHeight} (${formatBytes(
                      imageStats.resizedBytes
                    )})${savedPercent && savedPercent > 0 ? ` · ${savedPercent}% smaller` : ''}`
                  : 'Resized & ready for Gemini'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => galleryRef.current?.click()}
                disabled={resizing}
                className="h-8 rounded-lg px-2.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Replace</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onImageProcessed(null)}
                disabled={resizing}
                className="h-8 rounded-lg px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            'flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-5 text-center transition-all',
            compact ? 'py-6' : 'py-9',
            dragging
              ? 'border-[#15803D] bg-[#DCFCE7]/50'
              : 'border-[#C8D9C5] bg-[#FAFDF9] hover:border-[#86EFAC]'
          )}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
            {resizing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
          </div>
          <p className="text-sm font-bold text-[#14281D]">
            {resizing ? 'Resizing image for lower token cost...' : title}
          </p>
          <p className="mt-1 max-w-md text-xs text-[#52665A]">{subtitle}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              size="sm"
              disabled={resizing}
              onClick={() => cameraRef.current?.click()}
              className="rounded-xl"
            >
              <Camera className="h-4 w-4" />
              <span>Take Photo</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={resizing}
              onClick={() => galleryRef.current?.click()}
              className="rounded-xl"
            >
              <ImagePlus className="h-4 w-4 text-[#15803D]" />
              <span>Choose File</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
