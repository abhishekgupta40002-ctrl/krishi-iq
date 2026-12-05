'use client';

import Image, { type ImageProps } from 'next/image';

interface SafeImageProps extends Omit<ImageProps, 'src'> {
  src: string;
}

export function SafeImage({ src, alt, className, fill, width, height, priority, sizes }: SafeImageProps) {
  const isDynamicOrSvg =
    src.startsWith('data:') || src.startsWith('blob:') || src.toLowerCase().endsWith('.svg');

  if (isDynamicOrSvg) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={fill ? `absolute inset-0 h-full w-full ${className ?? ''}` : className}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? '(max-width: 768px) 100vw, 50vw'}
        className={className}
        priority={priority}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width ?? 800}
      height={height ?? 500}
      className={className}
      priority={priority}
    />
  );
}
