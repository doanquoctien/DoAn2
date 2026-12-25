import axios_client from './axios_client';

export const hoa_don_api = {
  lay_danh_sach: (tham_so) => axios_client.get('/invoices', { params: tham_so }),
  lay_theo_lich_hen: (ma_lich_hen) => axios_client.get(`/invoices/appointment/${ma_lich_hen}`),
  thu_phi_tai_quay: (ma_lich_hen, du_lieu) =>
    axios_client.post(`/invoices/appointment/${ma_lich_hen}/collect`, du_lieu),
  thanh_toan_truc_tuyen: (ma_lich_hen, du_lieu) =>
    axios_client.post(`/invoices/appointment/${ma_lich_hen}/pay-online`, du_lieu),
  tai_pdf_blob: (ma_lich_hen) =>
    axios_client.get(`/invoices/appointment/${ma_lich_hen}/pdf`, { responseType: 'blob' }),
};
