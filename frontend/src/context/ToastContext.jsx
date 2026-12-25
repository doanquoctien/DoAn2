import { createContext, useCallback, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [danh_sach_thong_bao, dat_danh_sach_thong_bao] = useState([]);

  const xoa_thong_bao = useCallback((ma_id) => {
    dat_danh_sach_thong_bao((truoc) => truoc.filter((muc) => muc.id !== ma_id));
  }, []);

  const hien_thong_bao = useCallback(
    (noi_dung, loai = 'success') => {
      const ma_id = Date.now() + Math.random();
      dat_danh_sach_thong_bao((truoc) => [...truoc, { id: ma_id, noi_dung, loai }]);
      setTimeout(() => xoa_thong_bao(ma_id), 4000);
    },
    [xoa_thong_bao]
  );

  return (
    <ToastContext.Provider value={{ hien_thong_bao }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
        {danh_sach_thong_bao.map((muc) => {
          const mau_nen =
            muc.loai === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : muc.loai === 'info'
                ? 'bg-sky-50 border-sky-200 text-sky-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800';
          const IconComponent =
            muc.loai === 'error' ? AlertCircle : muc.loai === 'info' ? Info : CheckCircle2;

          return (
            <div
              key={muc.id}
              className={`flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg ${mau_nen}`}
            >
              <IconComponent className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium flex-1">{muc.noi_dung}</p>
              <button
                type="button"
                onClick={() => xoa_thong_bao(muc.id)}
                className="opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
