import { useEffect, useRef, useState } from 'react';

// A small difference can be absorbed without cutting off poster borders.
const MAX_STRETCH = 1.035;

export default function AutoFitImage({ src, width, height }: {
  src: string; width: number; height: number;
}) {
  const image = useRef<HTMLImageElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(0);
  const relative = ratio / (width / height);
  const fill = relative >= 1 / MAX_STRETCH && relative <= MAX_STRETCH;
  const portrait = relative < 1;

  useEffect(() => {
    const photo = image.current;
    const canvas = backdrop.current;
    if (!photo || !canvas || !ratio) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    // Sample only the two exposed edges. The full-resolution photo stays on top.
    const { naturalWidth: w, naturalHeight: h } = photo;
    if (portrait) {
      context.drawImage(photo, 0, 0, 1, h, 0, 0, 1, 16);
      context.drawImage(photo, w - 1, 0, 1, h, 1, 0, 1, 16);
    } else {
      context.drawImage(photo, 0, 0, w, 1, 0, 0, 16, 1);
      context.drawImage(photo, 0, h - 1, w, 1, 0, 1, 16, 1);
    }
  }, [ratio, portrait, fill]);

  return (
    <div className="b-auto-image">
      {!fill && <canvas ref={backdrop} width={portrait ? 2 : 16} height={portrait ? 16 : 2} aria-hidden="true" />}
      <img ref={image} src={src} alt="" style={{ objectFit: fill ? 'fill' : 'contain' }}
        onLoad={({ currentTarget }) => setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)} />
    </div>
  );
}
