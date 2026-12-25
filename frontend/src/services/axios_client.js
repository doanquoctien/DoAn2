import axios from 'axios';
import { KHOA_LUU_NGUOI_DUNG, KHOA_LUU_TOKEN } from '../constants/hang_so';

export function lay_url_api_goc() {
  const gia_tri_env = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (import.meta.env.PROD) {
    return gia_tri_env || '/api';
  }
  const cau_hinh_url = gia_tri_env || 'http://localhost:5008/api';
  if (typeof window !== 'undefined') {
    const ten_mien = window.location.hostname;
    const truy_cap_tu_thiet_bi_khac = ten_mien !== 'localhost' && ten_mien !== '127.0.0.1';
    const la_url_cuc_bo = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(cau_hinh_url);
    if (truy_cap_tu_thiet_bi_khac && la_url_cuc_bo) {
      return '/api';
    }
  }
  return cau_hinh_url;
}

const axios_client = axios.create({
  baseURL: lay_url_api_goc(),
  headers: {
    'Content-Type': 'application/json',
  },
});

axios_client.interceptors.request.use((cau_hinh) => {
  const token = sessionStorage.getItem(KHOA_LUU_TOKEN);
  if (token) {
    cau_hinh.headers.Authorization = `Bearer ${token}`;
  }
  return cau_hinh;
});

axios_client.interceptors.response.use(
  (phan_hoi) => phan_hoi.data,
  (loi) => {
    if (loi.response?.status === 401) {
      sessionStorage.removeItem(KHOA_LUU_TOKEN);
      sessionStorage.removeItem(KHOA_LUU_NGUOI_DUNG);
      if (window.location.pathname !== '/dang-nhap') {
        window.location.href = '/dang-nhap';
      }
    }
    const thong_bao =
      loi.response?.data?.message ||
      loi.response?.data?.title ||
      'Không thể kết nối đến máy chủ.';
    return Promise.reject(new Error(thong_bao));
  }
);

export default axios_client;
