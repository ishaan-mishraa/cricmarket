'use client';

import type { ComponentProps } from 'react';
import { useFormStatus } from 'react-dom';

/** A submit button that shows its own progress, even when the form has several buttons. */
export default function SubmitButton({ pendingText, formAction, children, ...props }: ComponentProps<'button'> & { pendingText: string }) {
  const { pending, action } = useFormStatus();
  const isMine = pending && (!formAction || action === formAction);
  return (
    <button type="submit" formAction={formAction} disabled={pending} {...props}>
      {isMine ? pendingText : children}
    </button>
  );
}
