import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import Button from '../ui/Button';

/** Finger or mouse signature box. Calls onChange with a PNG data URL, or null when cleared. */
export default function SignaturePad({ onChange, label = 'Signature' }) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);

  useEffect(() => {
    const c = canvas.current;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0B132B';
  }, []);

  const point = (e) => { const r = canvas.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const start = (e) => { drawing.current = true; canvas.current.setPointerCapture(e.pointerId); const ctx = canvas.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...point(e)); };
  const move = (e) => { if (!drawing.current) return; const ctx = canvas.current.getContext('2d'); ctx.lineTo(...point(e)); ctx.stroke(); hasInk.current = true; };
  const end = () => { if (!drawing.current) return; drawing.current = false; if (hasInk.current) onChange(canvas.current.toDataURL('image/png')); };
  const clear = () => { const c = canvas.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); hasInk.current = false; onChange(null); };

  return (
    <div className="space-y-xs">
      <div className="flex items-center justify-between"><span className="font-label text-label text-logo-slate">{label}</span><Button size="sm" variant="ghost" onClick={clear}>Clear</Button></div>
      <canvas ref={canvas} role="img" aria-label={`${label} box. Draw with your finger.`} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        className="w-full h-44 rounded-md border-2 border-dashed border-secondary bg-surface touch-none cursor-crosshair" />
    </div>
  );
}

SignaturePad.propTypes = { onChange: PropTypes.func.isRequired, label: PropTypes.string };
