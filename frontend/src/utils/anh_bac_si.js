const DANH_SACH_ANH_MAC_DINH = [
  '/images/doctors/bs-1.jpg',
  '/images/doctors/bs-2.jpg',
  '/images/doctors/bs-3.jpg',
  '/images/doctors/bs-4.jpg',
  '/images/doctors/bs-5.jpg',
];

export function lay_anh_bac_si(bac_si) {
  if (!bac_si) return DANH_SACH_ANH_MAC_DINH[0];
  if (bac_si.avatarUrl && bac_si.avatarUrl.trim() !== '') {
    return bac_si.avatarUrl;
  }
  const id = Number(bac_si.doctorId);
  if (id >= 1 && id <= 5) {
    return `/images/doctors/bs-${id}.jpg`;
  }

  // Khớp theo tên hoặc email nếu chưa có doctorId rõ ràng
  const ho_ten = (bac_si.fullName || '').toLowerCase();
  const email = (bac_si.email || '').toLowerCase();
  if (ho_ten.includes('lê minh tâm') || ho_ten.includes('le minh tam') || email.includes('bs.tam')) return '/images/doctors/bs-1.jpg';
  if (ho_ten.includes('phạm hoàng nam') || ho_ten.includes('pham hoang nam') || email.includes('bs.nam')) return '/images/doctors/bs-2.jpg';
  if (ho_ten.includes('nguyễn thu hà') || ho_ten.includes('nguyen thu ha') || email.includes('bs.ha')) return '/images/doctors/bs-3.jpg';
  if (ho_ten.includes('võ ngọc lan') || ho_ten.includes('vo ngoc lan') || email.includes('bs.lan')) return '/images/doctors/bs-4.jpg';
  if (ho_ten.includes('đặng quốc huy') || ho_ten.includes('dang quoc huy') || email.includes('bs.huy')) return '/images/doctors/bs-5.jpg';

  if (!Number.isNaN(id) && id > 0) {
    return DANH_SACH_ANH_MAC_DINH[(id - 1) % DANH_SACH_ANH_MAC_DINH.length];
  }
  return DANH_SACH_ANH_MAC_DINH[0];
}

export function dinh_dang_ten_hoc_vi_bac_si(bac_si) {
  if (!bac_si) return 'Bác sĩ';
  const hoc_vi = (bac_si.title || '').trim();
  const ho_ten = (bac_si.fullName || '').trim();
  if (!hoc_vi) return ho_ten || 'Bác sĩ';
  const ten_khong_tien_to = ho_ten.replace(/^BS\.?\s*/i, '').trim();
  return `${hoc_vi}. ${ten_khong_tien_to}`;
}
