'use client';
import { IconAlertTriangle, IconX } from '@tabler/icons-react';

interface Props {
  open: boolean; title: string; description: string;
  confirmLabel?: string; destructive?: boolean;
  onConfirm: () => void; onCancel: () => void;
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', destructive, onConfirm, onCancel }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative glass-card w-full max-w-sm p-5 animate-fade-in">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${destructive ? 'bg-red-500/15' : 'bg-amber-500/15'}`}>
          <IconAlertTriangle size={20} className={destructive ? 'text-red-400' : 'text-amber-400'} />
        </div>
        <h3 className="font-display font-semibold text-neutral-100 mb-1.5">{title}</h3>
        <p className="text-sm text-neutral-500">{description}</p>
        <div className="flex items-center justify-end gap-3 mt-5">
          <button onClick={onCancel} className="btn-secondary">{destructive ? 'Cancel' : 'No'}</button>
          <button onClick={onConfirm} className={destructive ? 'btn-danger' : 'btn-primary'}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
