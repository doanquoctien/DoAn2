import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export function useXacThuc() {
  const ngu_canh = useContext(AuthContext);
  if (!ngu_canh) {
    throw new Error('useXacThuc phải được dùng bên trong AuthProvider');
  }
  return ngu_canh;
}

export const use_xac_thuc = useXacThuc;
