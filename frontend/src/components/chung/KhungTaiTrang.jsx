export default function KhungTaiTrang({ thong_bao = 'Đang tải dữ liệu...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <div className="w-8 h-8 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin mb-3" />
      <p className="text-sm">{thong_bao}</p>
    </div>
  );
}
