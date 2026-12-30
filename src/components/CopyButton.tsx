import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CopyButtonProps {
  label: string;
  getText: () => string;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({ label, getText, className }) => {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let result: typeof status = 'copied';
    try {
      await navigator.clipboard.writeText(getText());
    } catch {
      result = 'failed'; // Refused, or not available without HTTPS
    }
    setStatus(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 2000);
  };

  return (
    <Button variant="ink" size="ink" onClick={copy} className={className}>
      {status === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">
        {status === 'copied' ? 'Copié' : status === 'failed' ? 'Copie impossible' : label}
      </span>
    </Button>
  );
};
