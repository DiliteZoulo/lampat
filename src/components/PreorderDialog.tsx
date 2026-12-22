import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FINISHES } from '../ovra/constants';
import { ArrowRightSvg } from './Icons';

interface PreorderDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PreorderDialog({ open, onClose }: PreorderDialogProps) {
  const [finish, setFinish] = useState<(typeof FINISHES)[number]['id']>('apricot');
  const [qty, setQty] = useState(1);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedFinish = FINISHES.find((f) => f.id === finish) ?? FINISHES[0];
  const total = qty * 249;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setError('');
    setEmail('');
    setQty(1);
    onClose();
  };

  return (
    <div
      className="preorder-dialog-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div
        className="preorder-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preorder-dialog-title"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2
              id="preorder-dialog-title"
              className="text-2xl font-semibold tracking-tight leading-none"
            >
              Reserve Ovra
            </h2>
            <p className="text-sm mt-2 opacity-75">
              $249 per lamp · Matte ceramic shade · Ships Spring 2027
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close preorder dialog"
            className="p-1 -mr-1 -mt-1 hover:opacity-60 transition-opacity cursor-pointer"
          >
            <X size={20} strokeWidth={1.6} />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-6">
            <div className="border-t border-b border-[#21170F]/20 py-5 space-y-2 text-sm">
              <p className="font-semibold text-base">Reservation confirmed</p>
              <p className="opacity-80">
                {qty} × Ovra Pendant ({selectedFinish.name}) — ${total}
              </p>
              <p className="opacity-70">
                A confirmation notice has been noted for {email.trim()}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="ovra-btn w-full h-12 px-5 cursor-pointer"
            >
              <span>Done</span>
              <ArrowRightSvg width={16} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <span className="block text-xs font-semibold mb-2.5">Finish</span>
              <div className="grid grid-cols-2 gap-2.5">
                {FINISHES.map((item) => {
                  const active = item.id === finish;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFinish(item.id)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 text-sm border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#21170F] bg-[#21170F] text-[#F6F1EC]'
                          : 'border-[#21170F]/25 text-[#21170F] hover:border-[#21170F]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-[#21170F]/20"
                        style={{ backgroundColor: item.swatch }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-xs font-semibold mb-1.5">Quantity</span>
                <div className="flex items-center border border-[#21170F]/40">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-[#21170F]/10 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-[#21170F]/10 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-xs opacity-70 mb-1">Total</span>
                <span className="text-2xl font-bold tracking-tight tabular-nums">
                  ${total}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="ovra-preorder-email" className="block text-xs font-semibold mb-1.5">
                Email address
              </label>
              <input
                id="ovra-preorder-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@studio.com"
                className="w-full h-11 px-3 border border-[#21170F]/40 bg-transparent text-sm focus:border-[#21170F] focus:outline-none"
                required
              />
              {error && (
                <p className="text-xs mt-1.5 text-[#8A2C1B]" role="alert">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="ovra-btn w-full h-12 px-5 cursor-pointer"
            >
              <span>Confirm preorder</span>
              <ArrowRightSvg width={16} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
