import { createContext, useState } from 'react';
import { KHOA_LUU_NGUOI_DUNG, KHOA_LUU_TOKEN } from '../constants/hang_so';

export const AuthContext = createContext(null);

function doc_nguoi_dung_luu_tru() {
  try {
    const chuoi = sessionStorage.getItem(KHOA_LUU_NGUOI_DUNG);
    return chuoi ? JSON.parse(chuoi) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [nguoi_dung, dat_nguoi_dung] = useState(doc_nguoi_dung_luu_tru);
  const [token, dat_token] = useState(() => sessionStorage.getItem(KHOA_LUU_TOKEN));

  function dang_nhap(du_lieu_auth) {
    sessionStorage.setItem(KHOA_LUU_TOKEN, du_lieu_auth.accessToken);
    sessionStorage.setItem(KHOA_LUU_NGUOI_DUNG, JSON.stringify(du_lieu_auth.user));
    dat_token(du_lieu_auth.accessToken);
    dat_nguoi_dung(du_lieu_auth.user);
  }

  function cap_nhat_nguoi_dung(thong_tin_moi) {
    sessionStorage.setItem(KHOA_LUU_NGUOI_DUNG, JSON.stringify(thong_tin_moi));
    dat_nguoi_dung(thong_tin_moi);
  }

  function dang_xuat() {
    sessionStorage.removeItem(KHOA_LUU_TOKEN);
    sessionStorage.removeItem(KHOA_LUU_NGUOI_DUNG);
    dat_token(null);
    dat_nguoi_dung(null);
  }

  return (
    <AuthContext.Provider
      value={{
        nguoi_dung,
        token,
        da_dang_nhap: Boolean(token && nguoi_dung),
        dang_nhap,
        cap_nhat_nguoi_dung,
        dang_xuat,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
