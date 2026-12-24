import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { L } from '../lib/i18n';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
}

export function Modal({ open, onClose, title, children, wide }: Props) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', on);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  // Portail vers <body> : un ancêtre animé (filter/transform) casserait le position: fixed.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-[#0b1f1a]/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className={`hh-panel relative max-h-[92vh] w-full overflow-y-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-[24px] border-b-2 border-ink-5 bg-paper-3 px-6 py-4">
                <h2 className="hh-title text-2xl">{title}</h2>
                <button onClick={onClose} className="rounded-full p-2 text-ink-2 hover:bg-paper-tint hover:text-ink-1" aria-label={L('Fermer', 'Close')}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            {!title && (
              <button onClick={onClose} className="absolute right-3 top-3 z-20 rounded-full bg-paper-3 p-2 text-ink-2 shadow-gold hover:text-ink-1" aria-label={L('Fermer', 'Close')}>
                <X className="h-5 w-5" />
              </button>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
