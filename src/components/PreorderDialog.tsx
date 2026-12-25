import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FINISHES, UNIT_PRICE_DA } from '../ovra/constants';
import { formatDA, generateOrderRef } from '../ovra/math';
import { ALGERIAN_WILAYAS } from '../ovra/wilayas';
import { ArrowRightSvg } from './Icons';

interface PreorderDialogProps {
  open: boolean;
  onClose: () => void;
}

interface SavedPreorder {
  ref: string;
  finish: string;
  quantity: number;
  unitPrice: number;
  total: number;
  fullName: string;
  phone: string;
  email?: string;
  wilaya: string;
  address: string;
  createdAt: string;
}

interface FormErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  wilaya?: string;
  address?: string;
}

const STORAGE_KEY = 'ovra_preorders';

function savePreorder(record: SavedPreorder) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const list: SavedPreorder[] = raw ? JSON.parse(raw) : [];
    list.unshift(record);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function PreorderDialog({ open, onClose }: PreorderDialogProps) {
  const [finish, setFinish] = useState<(typeof FINISHES)[number]['id']>('abricot');
  const [qty, setQty] = useState(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmed, setConfirmed] = useState<SavedPreorder | null>(null);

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
  const total = qty * UNIT_PRICE_DA;

  const resetAndClose = () => {
    setConfirmed(null);
    setErrors({});
    setFullName('');
    setPhone('');
    setEmail('');
    setWilaya('');
    setAddress('');
    setQty(1);
    setFinish('abricot');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanAddress = address.trim();

    if (cleanName.length < 2) {
      nextErrors.fullName = 'Veuillez indiquer votre nom complet.';
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 13) {
      nextErrors.phone = 'Veuillez saisir un numéro de téléphone valide.';
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Adresse email invalide.';
    }
    if (!wilaya) {
      nextErrors.wilaya = 'Veuillez sélectionner une wilaya.';
    }
    if (cleanAddress.length < 4) {
      nextErrors.address = 'Veuillez renseigner votre adresse de livraison.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const record: SavedPreorder = {
      ref: generateOrderRef(),
      finish: selectedFinish.name,
      quantity: qty,
      unitPrice: UNIT_PRICE_DA,
      total,
      fullName: cleanName,
      phone: cleanPhone,
      email: cleanEmail || undefined,
      wilaya,
      address: cleanAddress,
      createdAt: new Date().toISOString(),
    };

    savePreorder(record);
    setErrors({});
    setConfirmed(record);
  };

  return (
    <div
      className="preorder-dialog-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div
        className="preorder-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preorder-dialog-title"
        onKeyDown={(e) => {
          if (e.key !== 'Escape') e.stopPropagation();
        }}
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#21170F]/15">
          <div>
            <h2
              id="preorder-dialog-title"
              className="text-2xl font-semibold tracking-tight leading-none"
            >
              {confirmed ? 'Précommande enregistrée' : 'Précommander Ovra'}
            </h2>
            {!confirmed && (
              <p className="text-sm mt-1.5 opacity-75">
                {formatDA(UNIT_PRICE_DA)} · Céramique mate · Paiement à la livraison
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fermer"
            className="p-1.5 -mr-1.5 -mt-1.5 hover:opacity-60 transition-opacity cursor-pointer"
          >
            <X size={20} strokeWidth={1.6} />
          </button>
        </div>

        {confirmed ? (
          <div className="pt-8 space-y-8">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.08em] opacity-60">Référence</p>
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                Réf. {confirmed.ref}
              </p>
              <p className="text-sm opacity-75 pt-1 leading-relaxed">
                Merci, {confirmed.fullName}. Notre équipe vous contactera par téléphone pour confirmer l’expédition.
              </p>
            </div>

            <div className="border-t border-b border-[#21170F]/15 py-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="opacity-65">Couleur</span>
                <span className="font-medium">{confirmed.finish}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="opacity-65">Quantité</span>
                <span className="font-medium tabular-nums">{confirmed.quantity}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="opacity-65">Client</span>
                <span className="font-medium">{confirmed.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="opacity-65">Téléphone</span>
                <span className="font-medium tabular-nums">{confirmed.phone}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="opacity-65">Wilaya</span>
                <span className="font-medium text-right">{confirmed.wilaya}</span>
              </div>
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#21170F]/10">
                <span className="font-semibold">Total</span>
                <span className="text-lg font-bold tracking-tight tabular-nums">
                  {formatDA(confirmed.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="ovra-btn w-full h-12 px-5 cursor-pointer"
            >
              <span>Retour au site</span>
              <ArrowRightSvg width={16} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 space-y-3.5" noValidate>
            {/* Color swatch selector */}
            <div>
              <span className="block text-xs font-semibold mb-2.5">Couleur de la lampe</span>
              <div className="grid grid-cols-2 gap-2.5">
                {FINISHES.map((item) => {
                  const active = item.id === finish;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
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

            {/* Quantity + live total */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <span className="block text-xs font-semibold mb-1.5">Quantité</span>
                <div className="flex items-center border-[1.5px] border-[#21170F]">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center text-base hover:bg-[#21170F]/10 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums" data-testid="preorder-qty">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    className="w-10 h-10 flex items-center justify-center text-base hover:bg-[#21170F]/10 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-xs opacity-65 mb-1">Total</span>
                <span className="text-2xl font-bold tracking-tight tabular-nums" data-testid="preorder-total">
                  {formatDA(total)}
                </span>
              </div>
            </div>

            {/* Full name */}
            <div>
              <label htmlFor="ovra-fullname" className="block text-xs font-semibold mb-1.5">
                Nom complet *
              </label>
              <input
                id="ovra-fullname"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                placeholder="Amine Benali"
                className="w-full h-11 px-3 border border-[#21170F]/35 bg-transparent text-sm focus:border-[#21170F] focus:outline-none"
                required
              />
              {errors.fullName && (
                <p className="text-xs mt-1 text-[#8A2C1B]" role="alert">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="ovra-phone" className="block text-xs font-semibold mb-1.5">
                Numéro de téléphone *
              </label>
              <input
                id="ovra-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="05XX XX XX XX"
                className="w-full h-11 px-3 border border-[#21170F]/35 bg-transparent text-sm focus:border-[#21170F] focus:outline-none"
                required
              />
              {errors.phone && (
                <p className="text-xs mt-1 text-[#8A2C1B]" role="alert">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Email (optional) */}
            <div>
              <label htmlFor="ovra-email" className="block text-xs font-semibold mb-1.5">
                Email <span className="font-normal opacity-60">(optionnel)</span>
              </label>
              <input
                id="ovra-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="vous@exemple.dz"
                className="w-full h-11 px-3 border border-[#21170F]/35 bg-transparent text-sm focus:border-[#21170F] focus:outline-none"
              />
              {errors.email && (
                <p className="text-xs mt-1 text-[#8A2C1B]" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Wilaya */}
            <div>
              <label htmlFor="ovra-wilaya" className="block text-xs font-semibold mb-1.5">
                Wilaya *
              </label>
              <select
                id="ovra-wilaya"
                value={wilaya}
                onChange={(e) => {
                  setWilaya(e.target.value);
                  if (errors.wilaya) setErrors((prev) => ({ ...prev, wilaya: undefined }));
                }}
                className="w-full h-11 px-3 border border-[#21170F]/35 bg-[#F6F1EC] text-sm focus:border-[#21170F] focus:outline-none"
                required
              >
                <option value="">Sélectionner une wilaya</option>
                {ALGERIAN_WILAYAS.map((w) => {
                  const label = `${w.code} — ${w.name}`;
                  return (
                    <option key={w.code} value={label}>
                      {label}
                    </option>
                  );
                })}
              </select>
              {errors.wilaya && (
                <p className="text-xs mt-1 text-[#8A2C1B]" role="alert">
                  {errors.wilaya}
                </p>
              )}
            </div>

            {/* Shipping address */}
            <div>
              <label htmlFor="ovra-address" className="block text-xs font-semibold mb-1.5">
                Adresse de livraison *
              </label>
              <input
                id="ovra-address"
                type="text"
                autoComplete="street-address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                placeholder="Rue, résidence, commune"
                className="w-full h-11 px-3 border border-[#21170F]/35 bg-transparent text-sm focus:border-[#21170F] focus:outline-none"
                required
              />
              {errors.address && (
                <p className="text-xs mt-1 text-[#8A2C1B]" role="alert">
                  {errors.address}
                </p>
              )}
            </div>

            {/* Payment notice */}
            <div className="pt-2 border-t border-[#21170F]/15 flex items-center justify-between text-xs">
              <span className="opacity-65">Mode de paiement</span>
              <span className="font-medium">Paiement à la livraison (Espèces)</span>
            </div>

            <button
              type="submit"
              className="ovra-btn w-full h-12 px-5 cursor-pointer"
            >
              <span>Confirmer la précommande</span>
              <ArrowRightSvg width={16} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
