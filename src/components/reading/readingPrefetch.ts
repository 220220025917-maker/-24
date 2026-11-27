let readingPrefetched = false;

export function prefetchReadingProgram(): void {
  if (readingPrefetched || typeof document === 'undefined') return;
  readingPrefetched = true;
  const assets: Array<{ href: string; as?: string; crossOrigin?: string }> = [
    { href: '/reading-tailwind.css', as: 'style' },
    { href: '/noor-bayan-data.js', as: 'script' },
    { href: '/fonts/KFGQPC-Hafs.ttf?v=2', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/KFGQPC-Hafs-Red.ttf?v=1', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/NotoNaskhArabic-Bold.ttf', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/NotoNaskhArabic-Regular.ttf', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/AmiriQuranColored.ttf', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/Amiri-Regular.ttf', as: 'font', crossOrigin: 'anonymous' },
    { href: '/fonts/Amiri-Bold.ttf', as: 'font', crossOrigin: 'anonymous' },
    { href: '/reading-program.html', as: 'document' },
  ];
  for (const asset of assets) {
    if (!document.head.querySelector(`link[rel="prefetch"][href="${asset.href}"]`)) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = asset.href;
      if (asset.as) link.as = asset.as;
      if (asset.crossOrigin) link.crossOrigin = asset.crossOrigin;
      document.head.appendChild(link);
    }
  }
}
