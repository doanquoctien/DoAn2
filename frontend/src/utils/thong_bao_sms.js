/**
 * Quản lý hộp thư SMS / thông báo qua số điện thoại của bệnh nhân
 */

export function luu_thong_bao_sms({
  sdt,
  benh_nhan_id,
  ma_lich_hen,
  noi_dung,
  ten_bac_si,
  ngay_kham_moi,
  gio_kham_moi,
}) {
  if (!sdt && !benh_nhan_id) return;
  const khoa_sdt = sdt ? `hop_thu_sms_${sdt}` : null;
  const khoa_uid = benh_nhan_id ? `hop_thu_sms_uid_${benh_nhan_id}` : null;

  const tin_nhan_moi = {
    id: `sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sdt: sdt || '',
    benh_nhan_id: benh_nhan_id || null,
    ma_lich_hen: ma_lich_hen || '',
    tieu_de: 'Thông báo dời lịch khám',
    noi_dung: noi_dung,
    ten_bac_si: ten_bac_si || '',
    ngay_kham_moi: ngay_kham_moi || '',
    gio_kham_moi: gio_kham_moi || '',
    thoi_gian: new Date().toISOString(),
    da_doc: false,
  };

  [khoa_sdt, khoa_uid].forEach((khoa) => {
    if (!khoa) return;
    try {
      const cu = JSON.parse(localStorage.getItem(khoa) || '[]');
      const cap_nhat = [tin_nhan_moi, ...cu].slice(0, 50);
      localStorage.setItem(khoa, JSON.stringify(cap_nhat));
    } catch {
      // Bỏ qua lỗi
    }
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('sms_thong_bao_moi', {
        detail: tin_nhan_moi,
      })
    );
  }
}

export function lay_hop_thu_sms(sdt, benh_nhan_id) {
  const khoa_sdt = sdt ? `hop_thu_sms_${sdt}` : null;
  const khoa_uid = benh_nhan_id ? `hop_thu_sms_uid_${benh_nhan_id}` : null;
  try {
    let ds = [];
    if (khoa_sdt) {
      ds = JSON.parse(localStorage.getItem(khoa_sdt) || '[]');
    }
    if (ds.length === 0 && khoa_uid) {
      ds = JSON.parse(localStorage.getItem(khoa_uid) || '[]');
    }
    return ds;
  } catch {
    return [];
  }
}

export function danh_dau_tat_ca_sms_da_doc(sdt, benh_nhan_id) {
  const khoa_sdt = sdt ? `hop_thu_sms_${sdt}` : null;
  const khoa_uid = benh_nhan_id ? `hop_thu_sms_uid_${benh_nhan_id}` : null;
  [khoa_sdt, khoa_uid].forEach((khoa) => {
    if (!khoa) return;
    try {
      const cu = JSON.parse(localStorage.getItem(khoa) || '[]');
      const cap_nhat = cu.map((t) => ({ ...t, da_doc: true }));
      localStorage.setItem(khoa, JSON.stringify(cap_nhat));
    } catch {
      // Bỏ qua lỗi
    }
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sms_da_cap_nhat'));
  }
}

export function xoa_hop_thu_sms(sdt, benh_nhan_id) {
  const khoa_sdt = sdt ? `hop_thu_sms_${sdt}` : null;
  const khoa_uid = benh_nhan_id ? `hop_thu_sms_uid_${benh_nhan_id}` : null;
  if (khoa_sdt) localStorage.removeItem(khoa_sdt);
  if (khoa_uid) localStorage.removeItem(khoa_uid);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sms_da_cap_nhat'));
  }
}
