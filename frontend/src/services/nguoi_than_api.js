import axios_client from './axios_client';

export const nguoi_than_api = {
  lay_danh_sach: () => axios_client.get('/family-members'),
  tao_moi: (du_lieu) => axios_client.post('/family-members', du_lieu),
  cap_nhat: (ma_nguoi_than, du_lieu) => axios_client.put(`/family-members/${ma_nguoi_than}`, du_lieu),
  xoa: (ma_nguoi_than) => axios_client.delete(`/family-members/${ma_nguoi_than}`),
};
