import axios_client from './axios_client';

export const nguoi_dung_api = {
  lay_ho_so_ca_nhan: () => axios_client.get('/users/me'),
  cap_nhat_ho_so_ca_nhan: (du_lieu) => axios_client.put('/users/me', du_lieu),
  lay_danh_sach: (tham_so) => axios_client.get('/users', { params: tham_so }),
  tao_nhan_vien: (du_lieu) => axios_client.post('/users/staff', du_lieu),
  cap_nhat_trang_thai: (ma_nguoi_dung, dang_hoat_dong) =>
    axios_client.put(`/users/${ma_nguoi_dung}/status`, { isActive: dang_hoat_dong }),
};
