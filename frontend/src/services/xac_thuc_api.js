import axios_client from './axios_client';

export const xac_thuc_api = {
  dang_ky: (du_lieu) => axios_client.post('/auth/register', du_lieu),
  dang_nhap: (du_lieu) => axios_client.post('/auth/login', du_lieu),
};
