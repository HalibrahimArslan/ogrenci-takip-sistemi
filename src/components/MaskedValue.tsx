'use client';

import { useEffect, useState } from 'react';

/** KVKK: shows personal data masked; "Göster" reveals it for a few seconds. */
export function MaskedValue({ masked, revealed, seconds = 10 }: { masked: string; revealed: string; seconds?: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), seconds * 1000);
    return () => clearTimeout(t);
  }, [visible, seconds]);
  return (
    <span className="flex items-center justify-between gap-2">
      <span className="font-medium break-words">{visible ? revealed : masked}</span>
      <button type="button" className="btn-text min-h-11 shrink-0 text-sm" onClick={() => setVisible(!visible)}>
        {visible ? 'Gizle' : 'Göster'}
      </button>
    </span>
  );
}
