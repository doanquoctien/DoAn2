import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { KHOA_LUU_TOKEN } from '../constants/hang_so';
import { lay_url_api_goc } from './axios_client';

function lay_url_hub() {
  const api_url = lay_url_api_goc();
  if (api_url.startsWith('/')) {
    return '/hubs/clinic';
  }
  return api_url.replace(/\/api\/?$/, '') + '/hubs/clinic';
}

/**
 * Khoi tao ket noi SignalR an toan cho React 18 StrictMode.
 * Tri hoan ngan truoc khi start() de tranh ngat ket noi giua chung khi unmount tuc thi.
 */
export function ket_noi_realtime({
  ma_bac_si = null,
  on_khung_gio = null,
  on_lich_hen_moi = null,
  on_lich_hen_cap_nhat = null,
  on_hang_doi = null,
  on_trang_thai = null,
} = {}) {
  let da_huy = false;
  let da_bat_dau = false;

  const ket_noi = new HubConnectionBuilder()
    .withUrl(lay_url_hub(), {
      accessTokenFactory: () => sessionStorage.getItem(KHOA_LUU_TOKEN) || '',
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000])
    .configureLogging(LogLevel.None)
    .build();

  if (on_khung_gio) ket_noi.on('KhungGioCapNhat', on_khung_gio);
  if (on_lich_hen_moi) ket_noi.on('LichHenMoi', on_lich_hen_moi);
  if (on_lich_hen_cap_nhat) ket_noi.on('LichHenCapNhat', on_lich_hen_cap_nhat);
  if (on_hang_doi) ket_noi.on('HangDoiCapNhat', on_hang_doi);

  ket_noi.onreconnected(() => {
    if (!da_huy) {
      on_trang_thai?.(true);
      if (ma_bac_si) {
        ket_noi.invoke('tham_gia_kenh_bac_si', Number(ma_bac_si)).catch(() => {});
      }
    }
  });

  ket_noi.onreconnecting(() => {
    if (!da_huy) on_trang_thai?.(false);
  });

  ket_noi.onclose(() => {
    if (!da_huy) on_trang_thai?.(false);
  });

  const bo_hen_gio = setTimeout(() => {
    if (da_huy) return;
    da_bat_dau = true;
    ket_noi
      .start()
      .then(() => {
        if (da_huy) {
          ket_noi.stop().catch(() => {});
          return;
        }
        on_trang_thai?.(true);
        if (ma_bac_si) {
          ket_noi.invoke('tham_gia_kenh_bac_si', Number(ma_bac_si)).catch(() => {});
        }
      })
      .catch(() => {
        if (!da_huy) on_trang_thai?.(false);
      });
  }, 60);

  return () => {
    da_huy = true;
    clearTimeout(bo_hen_gio);
    if (da_bat_dau) {
      ket_noi.stop().catch(() => {});
    }
  };
}
