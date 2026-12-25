/**
 * Tiện ích hỗ trợ gợi ý và dự đoán từ khóa y khoa (Chẩn đoán & Đơn thuốc)
 * Kết hợp thông minh giữa lịch sử thực tế của Bác sĩ và từ điển y khoa chuẩn
 */

export function xoa_dau_tieng_viet(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

// Từ điển Chẩn đoán bệnh phổ biến theo chuyên khoa tại Việt Nam
export const DANH_SACH_CHAN_DOAN_MAU = [
  // Tai Mũi Họng
  { text: 'Viêm mũi xoang cấp tính', specialty: 'Tai Mũi Họng', tags: ['xoang', 'mui', 'nghet mui', 'chay mui'] },
  { text: 'Viêm họng cấp do virus', specialty: 'Tai Mũi Họng', tags: ['hong', 'dau hong', 'rat hong', 'sot'] },
  { text: 'Viêm amidan hốc mủ cấp', specialty: 'Tai Mũi Họng', tags: ['amidan', 'nuot dau', 'sot cao', 'mu'] },
  { text: 'Viêm tai giữa cấp tiết dịch', specialty: 'Tai Mũi Họng', tags: ['tai', 'dau tai', 'chay mu tai', 'u tai'] },
  { text: 'Viêm thanh quản cấp gây khàn tiếng', specialty: 'Tai Mũi Họng', tags: ['thanh quan', 'khan tieng', 'mat tieng'] },
  { text: 'Viêm mũi dị ứng thời tiết', specialty: 'Tai Mũi Họng', tags: ['mui di ung', 'hat hoi', 'ngua mui'] },
  { text: 'Polyp mũi phì đại hai bên', specialty: 'Tai Mũi Họng', tags: ['polyp', 'nghet mui man'] },

  // Nội tổng quát / Tiêu hóa
  { text: 'Viêm dạ dày - tá tràng cấp', specialty: 'Nội tổng quát', tags: ['da day', 'dau thuong vi', 'day bung', 'o chua'] },
  { text: 'Trào ngược dạ dày thực quản (GERD)', specialty: 'Nội tổng quát', tags: ['trao nguoc', 'gerd', 'nong rat co hong'] },
  { text: 'Hội chứng ruột kích thích (IBS)', specialty: 'Nội tổng quát', tags: ['ruot kich thich', 'ibs', 'roi loan tieu hoa'] },
  { text: 'Viêm đại tràng co thắt', specialty: 'Nội tổng quát', tags: ['dai trang', 'dau bung quanh ron'] },
  { text: 'Rối loạn lipid máu hỗn hợp', specialty: 'Nội tổng quát', tags: ['mo mau', 'cholesterol', 'triglyceride'] },
  { text: 'Đái tháo đường type 2 chưa biến chứng', specialty: 'Nội tổng quát', tags: ['tieu duong', 'duong huyet', 'type 2'] },
  { text: 'Nhiễm siêu vi đường hô hấp trên', specialty: 'Nội tổng quát', tags: ['sieu vi', 'cam cum', 'sot nhe', 'moi nguoi'] },
  { text: 'Rối loạn tiền đình ngoại biên', specialty: 'Nội tổng quát', tags: ['tien dinh', 'chong mat', 'hoa mat', 'mat thang bang'] },
  { text: 'Gan nhiễm mỡ độ 1 - 2', specialty: 'Nội tổng quát', tags: ['gan nhiem mo', 'men gan'] },

  // Nhi khoa
  { text: 'Viêm tiểu phế quản cấp ở trẻ em', specialty: 'Nhi khoa', tags: ['tieu phe quan', 'tho kho khe', 'nhi'] },
  { text: 'Viêm phế quản co thắt', specialty: 'Nhi khoa', tags: ['phe quan', 'ho co dom', 'kho khe'] },
  { text: 'Sốt phát ban nghi do virus', specialty: 'Nhi khoa', tags: ['sot phat ban', 'sot cao', 'noi man do'] },
  { text: 'Tiêu chảy cấp có mất nước nhẹ', specialty: 'Nhi khoa', tags: ['tieu chay cap', 'di ngoai phan long', 'non tro'] },
  { text: 'Nhiễm khuẩn hô hấp trên cấp tính', specialty: 'Nhi khoa', tags: ['ho hap tren', 'chay nuoc mui', 'ho'] },
  { text: 'Tay chân miệng độ 1', specialty: 'Nhi khoa', tags: ['tay chan mieng', 'bong nuoc long ban tay'] },

  // Tim mạch
  { text: 'Tăng huyết áp nguyên phát độ 1', specialty: 'Tim mạch', tags: ['tang huyet ap', 'huyet ap do 1', 'dau dau'] },
  { text: 'Tăng huyết áp nguyên phát độ 2', specialty: 'Tim mạch', tags: ['tang huyet ap', 'huyet ap cao', 'do 2'] },
  { text: 'Bệnh tim thiếu máu cục bộ ổn định', specialty: 'Tim mạch', tags: ['thieu mau co tim', 'nang nguc', 'tuc nguc'] },
  { text: 'Rối loạn nhịp tim nhanh xoang', specialty: 'Tim mạch', tags: ['nhip nhanh', 'hoi hop', 'danh trong nguc'] },
  { text: 'Suy tim mạn tính phân độ NYHA II', specialty: 'Tim mạch', tags: ['suy tim', 'kho tho khi gang suc', 'phu chan'] },

  // Da liễu
  { text: 'Viêm da tiếp xúc dị ứng', specialty: 'Da liễu', tags: ['da tiep xuc', 'ngua', 'man do', 'di ung'] },
  { text: 'Viêm da cơ địa dị ứng (Eczema)', specialty: 'Da liễu', tags: ['viem da co dia', 'cham', 'ngua kho da'] },
  { text: 'Mề đay cấp tính do dị ứng thức ăn', specialty: 'Da liễu', tags: ['me day', 'san phu', 'ngua du doi'] },
  { text: 'Zona thần kinh vùng liên sườn', specialty: 'Da liễu', tags: ['zona', 'mun nuoc bo giap', 'dau rat'] },
  { text: 'Mụn trứng cá thông thường độ vừa', specialty: 'Da liễu', tags: ['mun trung ca', 'mun viem', 'mun boc'] },
  { text: 'Nấm da thân (Hắc lào)', specialty: 'Da liễu', tags: ['nam da', 'hac lao', 'ngua vung kin'] },
];

// Danh sách các loại thuốc & hướng dẫn liều dùng phổ biến (theo dòng)
export const DANH_SACH_THUOC_DON_DONG = [
  {
    ten: 'Paracetamol 500mg',
    huong_dan: '1. Paracetamol 500mg: Uống 1 viên x 3 lần/ngày sau ăn (khi sốt > 38.5°C hoặc đau nhiều, cách nhau ít nhất 4-6h)',
    tags: ['para', 'ha sot', 'giam dau', 'paracetamol', 'panadol', 'efferalgan']
  },
  {
    ten: 'Augmentin 1g (Amoxicillin/Clavulanate)',
    huong_dan: '2. Augmentin 1g: Uống 1 viên x 2 lần/ngày sau bữa ăn sáng - chiều (dùng 7 ngày)',
    tags: ['augmentin', 'khang sinh', 'amox', 'amoxicillin', 'clavulanate']
  },
  {
    ten: 'Alpha Choay (Chymotrypsin)',
    huong_dan: '3. Alpha Choay: Ngậm dưới lưỡi 2 viên x 2-3 lần/ngày (giảm phù nề, kháng viêm)',
    tags: ['alpha choay', 'chong phu ne', 'khang viem', 'ngam']
  },
  {
    ten: 'Desloratadine 5mg',
    huong_dan: '4. Desloratadine 5mg: Uống 1 viên/ngày vào buổi tối trước khi đi ngủ (kháng histamin, giảm ngứa, chống dị ứng)',
    tags: ['desloratadine', 'khang histamin', 'di ung', 'chong di ung', 'aerius']
  },
  {
    ten: 'Cefixime 200mg',
    huong_dan: '1. Cefixime 200mg: Uống 1 viên x 2 lần/ngày sau ăn (dùng 5-7 ngày)',
    tags: ['cefixime', 'khang sinh the he 3', 'viem hong', 'viem xoang']
  },
  {
    ten: 'Omeprazole 20mg',
    huong_dan: '1. Omeprazole 20mg: Uống 1 viên trước bữa ăn sáng 30 phút (dùng 14-28 ngày)',
    tags: ['omeprazole', 'da day', 'giam tiet axit', 'ppi', 'dau thuong vi']
  },
  {
    ten: 'Esomeprazole 40mg (Nexium)',
    huong_dan: '1. Esomeprazole 40mg: Uống 1 viên trước bữa ăn sáng 30 phút (dùng 2-4 tuần)',
    tags: ['esomeprazole', 'nexium', 'trao nguoc', 'gerd', 'da day']
  },
  {
    ten: 'Gaviscon Dual Action (Gói uống)',
    huong_dan: '2. Gaviscon: Uống 1 gói sau 3 bữa ăn chính và 1 gói trước khi đi ngủ (giảm trào ngược thực quản)',
    tags: ['gaviscon', 'chong trao nguoc', 'o chua', 'nong rat']
  },
  {
    ten: 'Amlodipine 5mg',
    huong_dan: '1. Amlodipine 5mg: Uống 1 viên vào buổi sáng sau ăn (kiểm soát huyết áp hàng ngày)',
    tags: ['amlodipine', 'tang huyet ap', 'ha huyet ap', 'tim mach']
  },
  {
    ten: 'Losartan 50mg',
    huong_dan: '1. Losartan 50mg: Uống 1 viên vào buổi sáng cố định cùng giờ (dùng đều hàng ngày)',
    tags: ['losartan', 'huyet ap', 'bao ve than', 'tim mach']
  },
  {
    ten: 'Atorvastatin 20mg',
    huong_dan: '2. Atorvastatin 20mg: Uống 1 viên vào buổi tối trước khi đi ngủ (hạ lipid máu)',
    tags: ['atorvastatin', 'ha mo mau', 'cholesterol', 'lipitor']
  },
  {
    ten: 'Oresol 245 (Gói pha dung dịch)',
    huong_dan: '1. Oresol 245: Pha 1 gói trong chính xác 200ml nước đun sôi để nguội, uống bù nước rải rác trong ngày sau mỗi lần đi tiêu',
    tags: ['oresol', 'bu nuoc', 'tieu chay', 'mat nuoc']
  },
  {
    ten: 'Smecta (Diosmectite 3g)',
    huong_dan: '2. Smecta 3g: Pha 1 gói với 50ml nước ấm uống cách bữa ăn 1-2h, ngày 2-3 gói',
    tags: ['smecta', 'cam tieu chay', 'bao ve niem mac ruot']
  },
  {
    ten: 'Fexofenadine 60mg (Telfast)',
    huong_dan: '1. Fexofenadine 60mg: Uống 1 viên x 2 lần/ngày sáng - chiều sau ăn (chống ngứa, mề đay)',
    tags: ['fexofenadine', 'telfast', 'di ung da', 'me day']
  },
  {
    ten: 'Otrivin 0.05% / 0.1% (Xịt mũi)',
    huong_dan: '5. Otrivin 0.05%: Xịt mỗi bên mũi 1 nhát x 2 lần/ngày sáng - tối (dùng tối đa 5-7 ngày để tránh phụ thuộc thuốc)',
    tags: ['otrivin', 'xit mui', 'nghet mui', 'co mach mui']
  }
];

// Mẫu đơn thuốc hoàn chỉnh theo phác đồ điều trị phổ biến
export const DANH_SACH_DON_THUOC_MAU = [
  {
    chan_doan_lien_quan: 'Viêm họng cấp do virus',
    tieu_de: 'Toa viêm họng cấp / viêm đường hô hấp trên',
    noi_dung: `1. Paracetamol 500mg: Uống 1 viên x 3 lần/ngày sau ăn (khi sốt > 38.5°C hoặc đau họng nhiều)
2. Alpha Choay: Ngậm dưới lưỡi 2 viên x 2 lần/ngày (sáng, chiều)
3. Desloratadine 5mg: Uống 1 viên/ngày vào buổi tối trước khi ngủ (5 ngày)
4. Nước muối sinh lý NaCl 0.9%: Súc họng sâu 3-4 lần/ngày sau khi ăn và trước khi ngủ`,
    tags: ['viem hong', 'sot', 'rat hong', 'alpha choay', 'paracetamol']
  },
  {
    chan_doan_lien_quan: 'Viêm mũi xoang cấp tính',
    tieu_de: 'Toa viêm mũi xoang cấp nhiễm khuẩn',
    noi_dung: `1. Augmentin 1g: Uống 1 viên x 2 lần/ngày sau bữa ăn sáng - chiều (dùng đủ 7 ngày)
2. Paracetamol 500mg: Uống 1 viên x 2-3 lần/ngày khi đau đầu, nhức xoang
3. Alpha Choay: Ngậm dưới lưỡi 2 viên x 2 lần/ngày
4. Desloratadine 5mg: Uống 1 viên vào buổi tối (7 ngày)
5. Xịt mũi nước muối biển sâu (Xisat): Xịt rửa mũi 3 lần/ngày trước khi nhỏ thuốc`,
    tags: ['viem xoang', 'augmentin', 'chay mui', 'nghet mui']
  },
  {
    chan_doan_lien_quan: 'Trào ngược dạ dày thực quản (GERD)',
    tieu_de: 'Toa trào ngược dạ dày thực quản (GERD) & Viêm dạ dày',
    noi_dung: `1. Esomeprazole 40mg: Uống 1 viên trước bữa ăn sáng 30 phút (dùng 28 ngày)
2. Gaviscon Dual Action: Uống 1 gói sau 3 bữa ăn chính và 1 gói trước khi đi ngủ
3. Domperidone 10mg: Uống 1 viên trước bữa ăn 15-30 phút x 2 lần/ngày (sáng, tối)
* Lời dặn: Tránh ăn cay nóng, cà phê, không nằm ngay sau khi ăn tối thiểu 2 giờ.`,
    tags: ['trao nguoc', 'gerd', 'da day', 'esomeprazole', 'gaviscon']
  },
  {
    chan_doan_lien_quan: 'Tăng huyết áp nguyên phát độ 1',
    tieu_de: 'Toa kiểm soát tăng huyết áp & phòng ngừa tim mạch',
    noi_dung: `1. Amlodipine 5mg: Uống 1 viên vào lúc 8h sáng hàng ngày sau ăn
2. Atorvastatin 20mg: Uống 1 viên vào buổi tối trước khi đi ngủ (kiểm soát mỡ máu)
* Lời dặn: Giảm ăn mặn (< 5g muối/ngày), đo huyết áp tại nhà sáng - chiều và ghi sổ theo dõi.`,
    tags: ['tang huyet ap', 'amlodipine', 'tim mach', 'ha huyet ap']
  },
  {
    chan_doan_lien_quan: 'Viêm da tiếp xúc dị ứng',
    tieu_de: 'Toa viêm da dị ứng / mề đay cấp tính',
    noi_dung: `1. Fexofenadine 180mg: Uống 1 viên vào buổi sáng sau ăn (7 ngày)
2. Vitamin C 500mg: Uống 1 viên sau bữa ăn trưa (tăng sức bền thành mạch)
3. Fucicort kem 15g: Bôi một lớp mỏng lên vùng da tổn thương x 2 lần/ngày (sáng, tối - dùng 5-7 ngày)
* Lời dặn: Tránh gãi chà xát, kiêng hải sản, xà phòng tẩy rửa mạnh.`,
    tags: ['viem da', 'me day', 'ngua', 'fexofenadine', 'fucicort']
  },
  {
    chan_doan_lien_quan: 'Rối loạn tiền đình ngoại biên',
    tieu_de: 'Toa điều trị rối loạn tiền đình / chóng mặt cấp',
    noi_dung: `1. Tanganil 500mg (Acetylleucine): Uống 2 viên x 2 lần/ngày sáng - chiều sau ăn (5 ngày)
2. Betaserc 16mg (Betahistine): Uống 1 viên x 2 lần/ngày cùng bữa ăn
3. Ginkgo Biloba 80mg: Uống 1 viên x 2 lần/ngày (dùng 1 tháng)`,
    tags: ['tien dinh', 'chong mat', 'tanganil', 'betaserc']
  }
];

/**
 * Trích xuất và tổng hợp lịch sử đã kê đơn của bác sĩ từ danh sách bệnh án cũ
 */
export function trich_xuat_lich_su_bac_si(danh_sach_benh_an = []) {
  const tan_suat_chan_doan = {};
  const tan_suat_don_thuoc = {};
  const tan_suat_dong_thuoc = {};

  danh_sach_benh_an.forEach((ba) => {
    // 1. Chẩn đoán
    if (ba.diagnosis && typeof ba.diagnosis === 'string') {
      const cd = ba.diagnosis.trim();
      if (cd.length >= 2) {
        tan_suat_chan_doan[cd] = (tan_suat_chan_doan[cd] || 0) + 1;
      }
    }

    // 2. Đơn thuốc nguyên bản & từng dòng
    if (ba.prescription && typeof ba.prescription === 'string') {
      const dt = ba.prescription.trim();
      if (dt.length >= 5) {
        tan_suat_don_thuoc[dt] = {
          count: ((tan_suat_don_thuoc[dt] && tan_suat_don_thuoc[dt].count) || 0) + 1,
          diagnosis: ba.diagnosis || ''
        };

        // Phân tách từng dòng thuốc
        const cac_dong = dt.split('\n');
        cac_dong.forEach((dong) => {
          const dong_sach = dong.trim();
          if (dong_sach.length >= 5 && !dong_sach.startsWith('*')) {
            tan_suat_dong_thuoc[dong_sach] = (tan_suat_dong_thuoc[dong_sach] || 0) + 1;
          }
        });
      }
    }
  });

  const ds_chan_doan_ls = Object.keys(tan_suat_chan_doan)
    .map((text) => ({ text, count: tan_suat_chan_doan[text] }))
    .sort((a, b) => b.count - a.count);

  const ds_don_thuoc_ls = Object.keys(tan_suat_don_thuoc)
    .map((text) => ({
      text,
      count: tan_suat_don_thuoc[text].count,
      diagnosis: tan_suat_don_thuoc[text].diagnosis
    }))
    .sort((a, b) => b.count - a.count);

  const ds_dong_thuoc_ls = Object.keys(tan_suat_dong_thuoc)
    .map((text) => ({ text, count: tan_suat_dong_thuoc[text] }))
    .sort((a, b) => b.count - a.count);

  return {
    chan_doan: ds_chan_doan_ls,
    don_thuoc: ds_don_thuoc_ls,
    dong_thuoc: ds_dong_thuoc_ls
  };
}

/**
 * Tìm kiếm gợi ý Chẩn đoán thông minh
 */
export function tim_kiem_goi_y_chan_doan({ tu_khoa = '', lich_su = [] }) {
  const tk_chuan = xoa_dau_tieng_viet(tu_khoa);
  const ket_qua = [];
  const da_them = new Set();

  // 1. Nếu từ khóa rỗng, gợi ý tối đa 5 chẩn đoán bác sĩ hay dùng nhất
  if (!tk_chuan) {
    lich_su.slice(0, 5).forEach((item) => {
      ket_qua.push({
        id: `ls-${item.text}`,
        text: item.text,
        count: item.count,
        isHistory: true,
        sourceLabel: `Đã khám ${item.count} lần`
      });
      da_them.add(item.text.toLowerCase());
    });
    return ket_qua;
  }

  // 2. Tìm trong Lịch sử của bác sĩ trước (Được ưu tiên cao nhất)
  lich_su.forEach((item) => {
    const text_chuan = xoa_dau_tieng_viet(item.text);
    if (text_chuan.includes(tk_chuan)) {
      ket_qua.push({
        id: `ls-${item.text}`,
        text: item.text,
        count: item.count,
        isHistory: true,
        sourceLabel: `Lịch sử đã khám (${item.count} lần)`
      });
      da_them.add(item.text.toLowerCase());
    }
  });

  // 3. Tìm tiếp trong Danh mục chẩn đoán chuẩn mẫu
  DANH_SACH_CHAN_DOAN_MAU.forEach((item) => {
    if (da_them.has(item.text.toLowerCase())) return;

    const text_chuan = xoa_dau_tieng_viet(item.text);
    const tags_chuan = item.tags.map(xoa_dau_tieng_viet);
    const khop_tag = tags_chuan.some((t) => t.includes(tk_chuan) || tk_chuan.includes(t));

    if (text_chuan.includes(tk_chuan) || khop_tag) {
      ket_qua.push({
        id: `mau-${item.text}`,
        text: item.text,
        count: 0,
        isHistory: false,
        sourceLabel: `Mẫu chuẩn [${item.specialty}]`
      });
      da_them.add(item.text.toLowerCase());
    }
  });

  return ket_qua.slice(0, 7);
}

/**
 * Tìm kiếm gợi ý Đơn thuốc thông minh (Đơn mẫu hoặc từng dòng thuốc)
 */
export function tim_kiem_goi_y_don_thuoc({
  tu_khoa = '',
  chan_doan_hien_tai = '',
  lich_su_don_thuoc = [],
  lich_su_dong_thuoc = []
}) {
  const tk_chuan = xoa_dau_tieng_viet(tu_khoa);
  const cd_chuan = xoa_dau_tieng_viet(chan_doan_hien_tai);
  const ket_qua = [];
  const da_them = new Set();

  // 1. Nếu từ khóa rỗng nhưng có Chẩn đoán hiện tại: ưu tiên đơn thuốc tương thích với chẩn đoán
  if (!tk_chuan) {
    if (cd_chuan) {
      // Tìm trong lịch sử bác sĩ từng kê cho chẩn đoán này
      lich_su_don_thuoc.forEach((dt) => {
        if (dt.diagnosis && xoa_dau_tieng_viet(dt.diagnosis).includes(cd_chuan)) {
          const dong_dau = dt.text.split('\n')[0].slice(0, 45);
          ket_qua.push({
            id: `ls-dt-${dt.text}`,
            text: dt.text,
            title: `Toa thuốc cũ theo bệnh "${dt.diagnosis}"`,
            preview: dong_dau + '...',
            isTemplate: true,
            isHistory: true,
            sourceLabel: `Lịch sử từng kê cho bệnh này (${dt.count} lần)`
          });
          da_them.add(dt.text.toLowerCase());
        }
      });

      // Tìm trong mẫu chuẩn có chẩn đoán liên quan
      DANH_SACH_DON_THUOC_MAU.forEach((dtm) => {
        if (da_them.has(dtm.noi_dung.toLowerCase())) return;
        const khop = xoa_dau_tieng_viet(dtm.chan_doan_lien_quan).includes(cd_chuan) ||
                     cd_chuan.includes(xoa_dau_tieng_viet(dtm.chan_doan_lien_quan));
        if (khop) {
          ket_qua.push({
            id: `mau-dtm-${dtm.tieu_de}`,
            text: dtm.noi_dung,
            title: dtm.tieu_de,
            preview: dtm.noi_dung.split('\n')[0].slice(0, 45) + '...',
            isTemplate: true,
            isHistory: false,
            sourceLabel: 'Toa thuốc mẫu chuẩn phác đồ'
          });
          da_them.add(dtm.noi_dung.toLowerCase());
        }
      });
    }

    // Thêm các đơn thuốc và dòng thuốc bác sĩ hay kê nhất
    lich_su_don_thuoc.slice(0, 3).forEach((dt) => {
      if (da_them.has(dt.text.toLowerCase())) return;
      ket_qua.push({
        id: `ls-dt-top-${dt.text}`,
        text: dt.text,
        title: dt.diagnosis ? `Toa thuốc: ${dt.diagnosis}` : 'Đơn thuốc hay dùng',
        preview: dt.text.split('\n')[0].slice(0, 45) + '...',
        isTemplate: true,
        isHistory: true,
        sourceLabel: `Bác sĩ đã kê ${dt.count} lần`
      });
      da_them.add(dt.text.toLowerCase());
    });

    return ket_qua.slice(0, 6);
  }

  // 2. Tìm từng DÒNG THUỐC trong Lịch sử của bác sĩ
  lich_su_dong_thuoc.forEach((item) => {
    const text_chuan = xoa_dau_tieng_viet(item.text);
    if (text_chuan.includes(tk_chuan)) {
      ket_qua.push({
        id: `ls-dong-${item.text}`,
        text: item.text,
        title: item.text,
        preview: item.text,
        isTemplate: false,
        isHistory: true,
        sourceLabel: `Đã kê ${item.count} lần`
      });
      da_them.add(item.text.toLowerCase());
    }
  });

  // 3. Tìm từng DÒNG THUỐC trong Thư viện thuốc mẫu chuẩn
  DANH_SACH_THUOC_DON_DONG.forEach((item) => {
    if (da_them.has(item.huong_dan.toLowerCase())) return;
    const ten_chuan = xoa_dau_tieng_viet(item.ten);
    const hd_chuan = xoa_dau_tieng_viet(item.huong_dan);
    const tags_chuan = item.tags.map(xoa_dau_tieng_viet);
    const khop = ten_chuan.includes(tk_chuan) ||
                 hd_chuan.includes(tk_chuan) ||
                 tags_chuan.some((t) => t.includes(tk_chuan) || tk_chuan.includes(t));

    if (khop) {
      ket_qua.push({
        id: `mau-thuoc-${item.ten}`,
        text: item.huong_dan,
        title: item.ten,
        preview: item.huong_dan,
        isTemplate: false,
        isHistory: false,
        sourceLabel: 'Thuốc mẫu chuẩn liều dùng'
      });
      da_them.add(item.huong_dan.toLowerCase());
    }
  });

  // 4. Tìm trong TOA THUỐC MẪU TOÀN DIỆN
  DANH_SACH_DON_THUOC_MAU.forEach((dtm) => {
    if (da_them.has(dtm.noi_dung.toLowerCase())) return;
    const tieu_de_chuan = xoa_dau_tieng_viet(dtm.tieu_de);
    const noi_dung_chuan = xoa_dau_tieng_viet(dtm.noi_dung);
    const tags_chuan = dtm.tags.map(xoa_dau_tieng_viet);
    const khop = tieu_de_chuan.includes(tk_chuan) ||
                 noi_dung_chuan.includes(tk_chuan) ||
                 tags_chuan.some((t) => t.includes(tk_chuan) || tk_chuan.includes(t));

    if (khop) {
      ket_qua.push({
        id: `mau-dtm-search-${dtm.tieu_de}`,
        text: dtm.noi_dung,
        title: dtm.tieu_de,
        preview: dtm.noi_dung.split('\n')[0].slice(0, 45) + '...',
        isTemplate: true,
        isHistory: false,
        sourceLabel: 'Mẫu toa thuốc trọn gói'
      });
      da_them.add(dtm.noi_dung.toLowerCase());
    }
  });

  return ket_qua.slice(0, 7);
}
