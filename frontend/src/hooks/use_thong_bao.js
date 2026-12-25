import { useContext } from 'react';
import { ToastContext } from '../context/ToastContext';

export function useThongBao() {
  const ngu_canh = useContext(ToastContext);
  if (!ngu_canh) {
    throw new Error('useThongBao phải được dùng bên trong ToastProvider');
  }
  return ngu_canh;
}

export const use_thong_bao = useThongBao;
