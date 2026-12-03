import { useContext } from 'react';
import { ToastActionsContext, ToastStateContext } from '../context/ToastContext';

export function useToast() {
  const ctx = useContext(ToastActionsContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

export function useToastList() {
  return useContext(ToastStateContext);
}
