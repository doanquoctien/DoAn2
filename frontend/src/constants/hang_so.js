export const VAI_TRO = {
  BENH_NHAN: 'Patient',
  LE_TAN: 'Receptionist',
  BAC_SI: 'Doctor',
  QUAN_TRI: 'Admin',
};

export const TRANG_THAI_LICH_HEN = {
  Pending: { nhan: 'Chờ xác nhận', mau: 'bg-amber-100 text-amber-800 border-amber-200' },
  Confirmed: { nhan: 'Đã xác nhận', mau: 'bg-sky-100 text-sky-800 border-sky-200' },
  CheckedIn: { nhan: 'Đã tiếp đón', mau: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  Completed: { nhan: 'Đã khám', mau: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  Cancelled: { nhan: 'Đã hủy', mau: 'bg-rose-100 text-rose-800 border-rose-200' },
  NoShow: { nhan: 'Vắng mặt', mau: 'bg-slate-100 text-slate-700 border-slate-200' },
  Expired: { nhan: 'Quá hạn', mau: 'bg-orange-100 text-orange-800 border-orange-200' },
};

export const TRANG_THAI_HOA_DON = {
  Unpaid: { nhan: 'Chưa thanh toán', mau: 'bg-amber-100 text-amber-800 border-amber-200' },
  Paid: { nhan: 'Đã thanh toán', mau: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  Refunded: { nhan: 'Đã hoàn tiền', mau: 'bg-sky-100 text-sky-800 border-sky-200' },
  Cancelled: { nhan: 'Đã hủy', mau: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const KHOA_LUU_TOKEN = 'clinic_booking_token';
export const KHOA_LUU_NGUOI_DUNG = 'clinic_booking_user';
