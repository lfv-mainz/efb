import { t } from './i18n';
import { useEffect, useState } from 'react';
import { useKeptMiddle } from './useKeptMiddle';
import { Icon } from './navigation/Icon';

interface Props {
  src: string;
  alt: string;
  className?: string;
  onError?: () => void;
}

const STEPS = [1, 1.5, 2, 3, 4, 5];
// A phone starts enlarged: fitted to its width, the picture would be no bigger than before.
const firstStep = () => (window.matchMedia?.('(max-width: 45.9rem)').matches ? 2 : 0);

function Overlay({ src, alt, onClose }: Props & { onClose: () => void }) {
  const [step, setStep] = useState(firstStep);
  const { view, keepMiddle, restoreMiddle } = useKeptMiddle(step);
  const zoomTo = (next: number) => {
    keepMiddle();
    setStep(next);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const tools = [
    { name: 'minus', label: t().zoom.shrink, off: step === 0, press: () => zoomTo(step - 1) },
    { name: 'plus', label: t().zoom.enlarge, off: step === STEPS.length - 1, press: () => zoomTo(step + 1) },
    { name: 'close', label: t().zoom.close, off: false, press: onClose },
  ] as const;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={alt}>
      <div className="overlay-tools">
        {tools.map(({ name, label, off, press }) => (
          <button
            key={name}
            type="button"
            aria-label={label}
            disabled={off}
            onClick={press}
            autoFocus={name === 'close'}
          >
            <Icon name={name} />
          </button>
        ))}
      </div>
      <div className="overlay-scroll" ref={view}>
        <img src={src} alt={alt} style={{ width: `${(STEPS[step] ?? 1) * 100}%` }} onLoad={restoreMiddle} />
      </div>
    </div>
  );
}

// Tap a picture to see it full screen; swipe to move around, pinch to zoom further.
export function ZoomableImage({ src, alt, className, onError }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="zoom" aria-label={t().zoom.open(alt)} onClick={() => setOpen(true)}>
        <img src={src} alt={alt} className={className} onError={onError} />
      </button>
      {open && <Overlay src={src} alt={alt} onClose={() => setOpen(false)} />}
    </>
  );
}
