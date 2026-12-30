import React from 'react';
import { useApp } from '../context/AppContext';

export default function ToastStack() {
  const { toasts } = useApp();
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item toast-${t.type}`}>{t.message}</div>
      ))}
    </div>
  );
}
