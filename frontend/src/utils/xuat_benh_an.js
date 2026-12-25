import { dinh_dang_ngay } from './dinh_dang_ngay';

const KHOA_LICH_SU_XUAT_IN = 'lich_su_xuat_in_benh_an_bs';
const KHOA_THONG_BAO_DA_XEM = 'thong_bao_bs_da_xem_ids';

export function lay_ds_id_thong_bao_da_xem() {
  try {
    const du_lieu = localStorage.getItem(KHOA_THONG_BAO_DA_XEM);
    return du_lieu ? JSON.parse(du_lieu) : [];
  } catch {
    return [];
  }
}

export function tao_danh_sach_khoa_thong_bao(ds_lich_kham = [], ds_lich_su_in = []) {
  const khoa_lich = ds_lich_kham.map((lh) => `lh_${lh.appointmentId}_${lh.status}`);
  const khoa_in = ds_lich_su_in.map((item) => `in_${item.id}`);
  return [...khoa_lich, ...khoa_in];
}

export function danh_dau_da_xem_thong_bao_bs(ds_lich_kham = [], ds_lich_su_in = []) {
  try {
    const da_xem_cu = new Set(lay_ds_id_thong_bao_da_xem());
    const khoa_hien_tai = tao_danh_sach_khoa_thong_bao(ds_lich_kham, ds_lich_su_in);
    khoa_hien_tai.forEach((k) => da_xem_cu.add(k));
    localStorage.setItem(KHOA_THONG_BAO_DA_XEM, JSON.stringify([...da_xem_cu]));
    window.dispatchEvent(new Event('cap_nhat_thong_bao_bs'));
  } catch {
    // Bỏ qua lỗi
  }
}

export function dem_thong_bao_chua_xem_bs(ds_lich_kham = [], ds_lich_su_in = []) {
  const da_xem = new Set(lay_ds_id_thong_bao_da_xem());
  const khoa_hien_tai = tao_danh_sach_khoa_thong_bao(ds_lich_kham, ds_lich_su_in);
  return khoa_hien_tai.filter((k) => !da_xem.has(k)).length;
}

export function lay_lich_su_xuat_in() {
  try {
    const du_lieu = localStorage.getItem(KHOA_LICH_SU_XUAT_IN);
    return du_lieu ? JSON.parse(du_lieu) : [];
  } catch {
    return [];
  }
}

export function ghi_lich_su_xuat_in(ba, loai_thao_tac) {
  try {
    const danh_sach_cu = lay_lich_su_xuat_in();
    const ban_ghi_moi = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      loai: loai_thao_tac, // 'XUAT_PDF' | 'IN_BENH_AN'
      nhan_loai: loai_thao_tac === 'XUAT_PDF' ? 'Xuất PDF bệnh án' : 'In bệnh án',
      medicalRecordId: ba.medicalRecordId,
      appointmentCode: ba.appointmentCode || 'HỒ SƠ',
      patientName: ba.patientName || 'Bệnh nhân',
      doctorName: ba.doctorName || 'Bác sĩ',
      specialtyName: ba.specialtyName || '',
      workDate: ba.workDate || null,
      diagnosis: ba.diagnosis || '',
      prescription: ba.prescription || '',
      notes: ba.notes || '',
      followUpDate: ba.followUpDate || null,
      thoi_gian: new Date().toISOString(),
    };
    const danh_sach_moi = [ban_ghi_moi, ...danh_sach_cu].slice(0, 100);
    localStorage.setItem(KHOA_LICH_SU_XUAT_IN, JSON.stringify(danh_sach_moi));
    window.dispatchEvent(new Event('cap_nhat_thong_bao_bs'));
  } catch {
    // Bỏ qua lỗi bộ nhớ nếu có
  }
}

export function xoa_mot_lich_su_xuat_in(id) {
  try {
    const danh_sach = lay_lich_su_xuat_in().filter((item) => item.id !== id);
    localStorage.setItem(KHOA_LICH_SU_XUAT_IN, JSON.stringify(danh_sach));
    window.dispatchEvent(new Event('cap_nhat_thong_bao_bs'));
  } catch {
    // Bỏ qua lỗi
  }
}

export function xoa_tat_ca_lich_su_xuat_in() {
  try {
    localStorage.removeItem(KHOA_LICH_SU_XUAT_IN);
    window.dispatchEvent(new Event('cap_nhat_thong_bao_bs'));
  } catch {
    // Bỏ qua lỗi
  }
}

export function tao_noi_dung_in_benh_an(ba) {
  const ngay_kham_str = ba.workDate ? dinh_dang_ngay(ba.workDate) : 'Chưa xác định';
  const ngay_tai_kham_str = ba.followUpDate ? dinh_dang_ngay(ba.followUpDate) : 'Không có';
  const thoi_gian_tao = ba.createdAt ? dinh_dang_ngay(ba.createdAt) : ngay_kham_str;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Benh_An_${ba.appointmentCode || 'Record'}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: #1e293b;
      background-color: #f8fafc;
      line-height: 1.45;
      padding: 16px;
    }
    .thanh-cong-cu {
      max-width: 780px;
      margin: 0 auto 14px auto;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .nut-bam {
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid #cbd5e1;
      background-color: #ffffff;
      color: #334155;
    }
    .nut-chinh {
      background-color: #0284c7;
      color: #ffffff;
      border-color: #0284c7;
    }
    .to-benh-an {
      max-width: 780px;
      margin: 0 auto;
      background-color: #ffffff;
      padding: 28px 32px;
      border: 1px solid #e2e8f0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .dau-trang {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .ten-phong-kham {
      font-size: 18px;
      font-weight: bold;
      color: #0369a1;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .thong-tin-pk {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
      line-height: 1.35;
    }
    .ma-ho-so {
      text-align: right;
    }
    .ma-ho-so .ma {
      font-family: monospace;
      font-size: 14px;
      font-weight: bold;
      color: #0284c7;
      background: #f0f9ff;
      padding: 3px 8px;
      border: 1px dashed #0284c7;
      display: inline-block;
    }
    .ma-ho-so .ngay {
      font-size: 11px;
      color: #64748b;
      margin-top: 4px;
    }
    .tieu-de-chinh {
      text-align: center;
      margin-bottom: 16px;
    }
    .tieu-de-chinh h1 {
      font-size: 20px;
      color: #0f172a;
      text-transform: uppercase;
      font-weight: 800;
      letter-spacing: 0.8px;
    }
    .tieu-de-chinh p {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
    }
    .khung-thong-tin {
      margin-bottom: 14px;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 16px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 16px;
    }
    .dong-thong-tin {
      display: flex;
      font-size: 13px;
    }
    .nhan {
      width: 135px;
      font-weight: 600;
      color: #334155;
      flex-shrink: 0;
    }
    .gia-tri {
      color: #0f172a;
      flex-grow: 1;
    }
    .muc-noi-dung {
      margin-bottom: 12px;
    }
    .tieu-de-muc {
      font-size: 13.5px;
      font-weight: 700;
      color: #0369a1;
      text-transform: uppercase;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-bottom: 6px;
    }
    .hop-noi-dung {
      border: 1px solid #e2e8f0;
      padding: 9px 12px;
      font-size: 13px;
      color: #1e293b;
      white-space: pre-wrap;
      line-height: 1.45;
      min-height: 36px;
      background: #ffffff;
    }
    .hop-don-thuoc {
      border-left: 3px solid #0284c7;
      background-color: #f0f9ff;
    }
    .chan-trang {
      margin-top: 18px;
      display: flex;
      justify-content: space-between;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .benh-nhan-ky, .bac-si-ky {
      text-align: center;
      width: 200px;
    }
    .chuc-danh {
      font-weight: 700;
      font-size: 12.5px;
      text-transform: uppercase;
      color: #1e293b;
    }
    .chu-ky-cho {
      height: 48px;
    }
    .ho-ten-ky {
      font-weight: 600;
      font-size: 13px;
      color: #0f172a;
    }
    .luu-y-cuoi {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      font-size: 11px;
      color: #64748b;
      text-align: center;
      font-style: italic;
    }
    @media print {
      html, body {
        background-color: #ffffff;
        padding: 0;
        margin: 0;
      }
      .thanh-cong-cu {
        display: none !important;
      }
      .to-benh-an {
        border: none;
        box-shadow: none;
        padding: 0;
        max-width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="thanh-cong-cu">
    <button class="nut-bam nut-chinh" onclick="window.print()">🖨️ In bệnh án</button>
    <button class="nut-bam" onclick="window.print()">📥 Xuất PDF (Chọn Save as PDF)</button>
    <button class="nut-bam" onclick="window.close()">✕ Đóng</button>
  </div>

  <div class="to-benh-an">
    <div class="dau-trang">
      <div>
        <div class="ten-phong-kham">Phòng Khám Đa Khoa ClinicBooking</div>
        <div class="thong-tin-pk">
          Địa chỉ: 123 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh<br />
          Hotline: 1900 6868 | Website: https://clinicbooking.vn
        </div>
      </div>
      <div class="ma-ho-so">
        <div class="ma">${ba.appointmentCode || 'HỒ SƠ BỆNH ÁN'}</div>
        <div class="ngay">Ngày lập: ${thoi_gian_tao}</div>
      </div>
    </div>

    <div class="tieu-de-chinh">
      <h1>PHIẾU KHÁM BỆNH & ĐƠN THUỐC</h1>
      <p>Hồ sơ khám chữa bệnh ngoại trú</p>
    </div>

    <div class="khung-thong-tin">
      <div class="dong-thong-tin">
        <span class="nhan">Họ tên bệnh nhân:</span>
        <span class="gia-tri"><strong>${ba.patientName || 'Bệnh nhân'}</strong></span>
      </div>
      <div class="dong-thong-tin">
        <span class="nhan">Ngày khám bệnh:</span>
        <span class="gia-tri">${ngay_kham_str}</span>
      </div>
      <div class="dong-thong-tin">
        <span class="nhan">Bác sĩ khám:</span>
        <span class="gia-tri"><strong>${ba.doctorName || 'Bác sĩ chuyên khoa'}</strong></span>
      </div>
      ${
        ba.specialtyName
          ? `<div class="dong-thong-tin">
        <span class="nhan">Chuyên khoa:</span>
        <span class="gia-tri">${ba.specialtyName}</span>
      </div>`
          : ''
      }
    </div>

    <div class="muc-noi-dung">
      <div class="tieu-de-muc">1. Chẩn đoán y khoa</div>
      <div class="hop-noi-dung"><strong>${ba.diagnosis || 'Chưa ghi chẩn đoán'}</strong></div>
    </div>

    <div class="muc-noi-dung">
      <div class="tieu-de-muc">2. Đơn thuốc</div>
      <div class="hop-noi-dung hop-don-thuoc">${ba.prescription || 'Không có đơn thuốc'}</div>
    </div>

    <div class="muc-noi-dung">
      <div class="tieu-de-muc">3. Lời dặn của bác sĩ / Ghi chú</div>
      <div class="hop-noi-dung">${ba.notes || 'Tuân thủ đúng chỉ định và hướng dẫn của bác sĩ.'}</div>
    </div>

    <div class="muc-noi-dung">
      <div class="tieu-de-muc">4. Lịch tái khám dự kiến</div>
      <div class="hop-noi-dung">${
        ba.followUpDate
          ? `Tái khám vào ngày: <strong>${ngay_tai_kham_str}</strong> (hoặc tái khám ngay khi có dấu hiệu bất thường).`
          : 'Không yêu cầu tái khám định kỳ.'
      }</div>
    </div>

    <div class="chan-trang">
      <div class="benh-nhan-ky">
        <div class="chuc-danh">Bệnh nhân / Người nhà</div>
        <div class="chu-ky-cho"></div>
        <div class="ho-ten-ky">${ba.patientName || ''}</div>
      </div>

      <div class="bac-si-ky">
        <div class="chuc-danh">Bác sĩ khám bệnh</div>
        <div class="chu-ky-cho"></div>
        <div class="ho-ten-ky">${ba.doctorName || 'Bác sĩ điều trị'}</div>
      </div>
    </div>

    <div class="luu-y-cuoi">
      * Phiếu khám bệnh có giá trị theo dõi và mua thuốc theo đơn. Vui lòng mang theo phiếu này khi đến tái khám.
    </div>
  </div>

  <script>
    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        window.print();
      }, 300);
    });
  </script>
</body>
</html>`;
}

function mo_cua_so_in(ba) {
  const html = tao_noi_dung_in_benh_an(ba);
  const cua_so = window.open('', '_blank');
  if (cua_so) {
    cua_so.document.open();
    cua_so.document.write(html);
    cua_so.document.close();
    cua_so.focus();
  } else {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
    iframe.contentWindow.focus();
    setTimeout(() => {
      iframe.contentWindow.print();
      setTimeout(() => document.body.removeChild(iframe), 2000);
    }, 400);
  }
}

export function in_benh_an(ba) {
  ghi_lich_su_xuat_in(ba, 'IN_BENH_AN');
  mo_cua_so_in(ba);
}

export function xuat_pdf_benh_an(ba) {
  ghi_lich_su_xuat_in(ba, 'XUAT_PDF');
  mo_cua_so_in(ba);
}
