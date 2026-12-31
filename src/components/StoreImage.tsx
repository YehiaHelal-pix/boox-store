import manifest from '@/lib/optimized-images.json'

type Props = { src: string; alt: string; className?: string; sizes?: string; priority?: boolean; width?: number; height?: number }

export default function StoreImage({ src, alt, className, sizes = '(max-width: 700px) 90vw, 50vw', priority = false, width, height }: Props) {
  const variants = (manifest as Record<string, { width: number; src: string }[]>)[src]
  const fallback = variants?.find(item => item.width >= 720) ?? variants?.[variants.length - 1]
  return <img src={fallback?.src ?? src} srcSet={variants?.map(item => item.src + ' ' + item.width + 'w').join(', ')}
    sizes={variants ? sizes : undefined} alt={alt} className={className} width={width} height={height}
    loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" draggable={false} />
}
