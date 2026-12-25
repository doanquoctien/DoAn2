import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function MatKhauInput({
  nhan,
  gia_tri,
  khi_thay_doi,
  bat_buoc = false,
  do_dai_toi_thieu,
  placeholder = '••••••••',
}) {
  const [hien_mat_khau, dat_hien_mat_khau] = useState(false);

  return (
    <div>
      {nhan && <label className="block text-sm font-medium text-slate-700 mb-1">{nhan}</label>}
      <div className="relative">
        <input
          type={hien_mat_khau ? 'text' : 'password'}
          required={bat_buoc}
          minLength={do_dai_toi_thieu}
          value={gia_tri}
          onChange={khi_thay_doi}
          placeholder={placeholder}
          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
        />
        <button
          type="button"
          onClick={() => dat_hien_mat_khau(!hien_mat_khau)}
          aria-label={hien_mat_khau ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
        >
          {hien_mat_khau ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
