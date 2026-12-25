import { TRANG_THAI_LICH_HEN } from '../../constants/hang_so';

export default function TrangThaiBadge({ trang_thai }) {
  const cau_hinh = TRANG_THAI_LICH_HEN[trang_thai] || {
    nhan: trang_thai,
    mau: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium border ${cau_hinh.mau}`}>
      {cau_hinh.nhan}
    </span>
  );
}
