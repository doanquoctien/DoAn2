export default function PhanTrang({ trang_hien_tai, tong_trang, khi_doi_trang }) {
  if (tong_trang <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button
        type="button"
        disabled={trang_hien_tai <= 1}
        onClick={() => khi_doi_trang(trang_hien_tai - 1)}
        className="px-4 py-1.5 rounded-full border border-sky-200 bg-white text-sm font-semibold text-sky-700 disabled:opacity-40 hover:bg-sky-50 cursor-pointer"
      >
        Trước
      </button>
      <span className="text-sm text-slate-600 px-2">
        Trang <strong className="text-sky-950">{trang_hien_tai}</strong> / {tong_trang}
      </span>
      <button
        type="button"
        disabled={trang_hien_tai >= tong_trang}
        onClick={() => khi_doi_trang(trang_hien_tai + 1)}
        className="px-4 py-1.5 rounded-full border border-sky-200 bg-white text-sm font-semibold text-sky-700 disabled:opacity-40 hover:bg-sky-50 cursor-pointer"
      >
        Sau
      </button>
    </div>
  );
}
