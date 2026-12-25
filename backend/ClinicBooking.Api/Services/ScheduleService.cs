using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

public class ScheduleService : IScheduleService
{
    private readonly IScheduleRepository _kho_khung_gio;
    private readonly IDoctorRepository _kho_bac_si;
    private readonly IClinicRealtimeNotifier? _thong_bao_realtime;

    public ScheduleService(
        IScheduleRepository kho_khung_gio,
        IDoctorRepository kho_bac_si,
        IClinicRealtimeNotifier? thong_bao_realtime = null)
    {
        _kho_khung_gio = kho_khung_gio;
        _kho_bac_si = kho_bac_si;
        _thong_bao_realtime = thong_bao_realtime;
    }

    public async Task<IReadOnlyList<ScheduleDto>> lay_theo_bac_si_async(int ma_bac_si, DateOnly? ngay_lam)
    {
        var danh_sach = await _kho_khung_gio.lay_theo_bac_si_va_ngay_async(ma_bac_si, ngay_lam);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<ScheduleDto> tao_moi_async(
        int ma_nguoi_dung,
        string vai_tro,
        int? ma_bac_si_chi_dinh,
        CreateScheduleRequest yeu_cau)
    {
        int ma_bac_si = await xac_dinh_ma_bac_si_async(ma_nguoi_dung, vai_tro, ma_bac_si_chi_dinh);

        if (yeu_cau.EndTime <= yeu_cau.StartTime)
        {
            throw new NghiepVuException("Giờ kết thúc phải lớn hơn giờ bắt đầu.");
        }

        if (yeu_cau.WorkDate < ThoiGianHelper.lay_ngay_viet_nam_hien_tai())
        {
            throw new NghiepVuException("Không thể tạo ca làm việc cho ngày trong quá khứ.");
        }

        bool bi_trung = await _kho_khung_gio.kiem_tra_trung_gio_async(
            ma_bac_si, yeu_cau.WorkDate, yeu_cau.StartTime, yeu_cau.EndTime);
        if (bi_trung)
        {
            throw new NghiepVuException("Khung giờ bị trùng với ca làm việc đã có.", StatusCodes.Status409Conflict);
        }

        var khung_gio = new Schedule
        {
            DoctorId = ma_bac_si,
            WorkDate = yeu_cau.WorkDate,
            StartTime = yeu_cau.StartTime,
            EndTime = yeu_cau.EndTime,
            DurationMinutes = (int)Math.Max(1, (yeu_cau.EndTime - yeu_cau.StartTime).TotalMinutes),
            StartDateTime = yeu_cau.WorkDate.ToDateTime(yeu_cau.StartTime),
            EndDateTime = yeu_cau.WorkDate.ToDateTime(yeu_cau.EndTime),
            IsAvailable = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _kho_khung_gio.them_async(khung_gio);
        await _kho_khung_gio.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(ma_bac_si, yeu_cau.WorkDate, "TaoCa");
        }

        return chuyen_sang_dto(khung_gio);
    }

    public async Task<IReadOnlyList<ScheduleDto>> tao_hang_loat_async(
        int ma_nguoi_dung,
        string vai_tro,
        int? ma_bac_si_chi_dinh,
        CreateBulkSchedulesRequest yeu_cau)
    {
        int ma_bac_si = await xac_dinh_ma_bac_si_async(ma_nguoi_dung, vai_tro, ma_bac_si_chi_dinh);

        if (yeu_cau.EndTime <= yeu_cau.StartTime)
        {
            throw new NghiepVuException("Giờ kết thúc phải lớn hơn giờ bắt đầu.");
        }

        if (yeu_cau.WorkDate < ThoiGianHelper.lay_ngay_viet_nam_hien_tai())
        {
            throw new NghiepVuException("Không thể tạo ca làm việc cho ngày trong quá khứ.");
        }

        var danh_sach_moi = new List<Schedule>();
        var gio_hien_tai = yeu_cau.StartTime;
        var buoc_nhay = TimeSpan.FromMinutes(yeu_cau.SlotMinutes);

        while (gio_hien_tai.ToTimeSpan() + buoc_nhay <= yeu_cau.EndTime.ToTimeSpan())
        {
            var gio_ket_thuc = gio_hien_tai.AddMinutes(yeu_cau.SlotMinutes);
            bool bi_trung = await _kho_khung_gio.kiem_tra_trung_gio_async(
                ma_bac_si, yeu_cau.WorkDate, gio_hien_tai, gio_ket_thuc);

            if (!bi_trung)
            {
                danh_sach_moi.Add(new Schedule
                {
                    DoctorId = ma_bac_si,
                    WorkDate = yeu_cau.WorkDate,
                    StartTime = gio_hien_tai,
                    EndTime = gio_ket_thuc,
                    DurationMinutes = yeu_cau.SlotMinutes,
                    StartDateTime = yeu_cau.WorkDate.ToDateTime(gio_hien_tai),
                    EndDateTime = yeu_cau.WorkDate.ToDateTime(gio_ket_thuc),
                    IsAvailable = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }

            gio_hien_tai = gio_ket_thuc;
        }

        if (danh_sach_moi.Count > 0)
        {
            await _kho_khung_gio.them_nhieu_async(danh_sach_moi);
            await _kho_khung_gio.luu_thay_doi_async();
            if (_thong_bao_realtime != null)
            {
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(ma_bac_si, yeu_cau.WorkDate, "TaoCaHangLoat");
            }
        }

        return danh_sach_moi.Select(chuyen_sang_dto).ToList();
    }

    public async Task<IReadOnlyList<ScheduleDto>> tao_lich_dinh_ky_async(
        int ma_nguoi_dung,
        string vai_tro,
        int? ma_bac_si_chi_dinh,
        CreateRecurringScheduleRequest yeu_cau)
    {
        int ma_bac_si = await xac_dinh_ma_bac_si_async(ma_nguoi_dung, vai_tro, ma_bac_si_chi_dinh);
        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();

        if (yeu_cau.ToDate < yeu_cau.FromDate)
        {
            throw new NghiepVuException("Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.");
        }

        if (yeu_cau.ToDate.DayNumber - yeu_cau.FromDate.DayNumber > 60)
        {
            throw new NghiepVuException("Chỉ được tạo lịch định kỳ trong phạm vi tối đa 60 ngày mỗi lần.");
        }

        if (yeu_cau.DaysOfWeek == null || yeu_cau.DaysOfWeek.Count == 0)
        {
            throw new NghiepVuException("Vui lòng chọn ít nhất một thứ trong tuần.");
        }

        if (!yeu_cau.IncludeMorning && !yeu_cau.IncludeAfternoon)
        {
            throw new NghiepVuException("Vui lòng chọn ít nhất một buổi làm việc (Sáng hoặc Chiều).");
        }

        var tap_thu = yeu_cau.DaysOfWeek.ToHashSet();
        var danh_sach_moi = new List<Schedule>();
        var buoc_nhay = TimeSpan.FromMinutes(yeu_cau.SlotMinutes);

        DateOnly ngay_bat_dau = yeu_cau.FromDate < hom_nay ? hom_nay : yeu_cau.FromDate;
        for (var ngay = ngay_bat_dau; ngay <= yeu_cau.ToDate; ngay = ngay.AddDays(1))
        {
            if (!tap_thu.Contains((int)ngay.DayOfWeek)) continue;

            var cac_khoang = new List<(TimeOnly BatDau, TimeOnly KetThuc)>();
            if (yeu_cau.IncludeMorning)
            {
                cac_khoang.Add((new TimeOnly(8, 0), new TimeOnly(11, 30)));
            }
            if (yeu_cau.IncludeAfternoon)
            {
                cac_khoang.Add((new TimeOnly(13, 0), new TimeOnly(17, 0)));
            }

            foreach (var (bd, kt) in cac_khoang)
            {
                var gio = bd;
                while (gio.ToTimeSpan() + buoc_nhay <= kt.ToTimeSpan())
                {
                    var gio_kt = gio.AddMinutes(yeu_cau.SlotMinutes);
                    bool bi_trung = await _kho_khung_gio.kiem_tra_trung_gio_async(ma_bac_si, ngay, gio, gio_kt);
                    if (!bi_trung)
                    {
                        danh_sach_moi.Add(new Schedule
                        {
                            DoctorId = ma_bac_si,
                            WorkDate = ngay,
                            StartTime = gio,
                            EndTime = gio_kt,
                            DurationMinutes = yeu_cau.SlotMinutes,
                            StartDateTime = ngay.ToDateTime(gio),
                            EndDateTime = ngay.ToDateTime(gio_kt),
                            IsAvailable = true,
                            CreatedAt = DateTime.UtcNow,
                            UpdatedAt = DateTime.UtcNow
                        });
                    }
                    gio = gio_kt;
                }
            }
        }

        if (danh_sach_moi.Count > 0)
        {
            await _kho_khung_gio.them_nhieu_async(danh_sach_moi);
            await _kho_khung_gio.luu_thay_doi_async();
            if (_thong_bao_realtime != null)
            {
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(ma_bac_si, ngay_bat_dau, "TaoLichDinhKy");
            }
        }

        return danh_sach_moi.Select(chuyen_sang_dto).ToList();
    }

    public async Task<ScheduleDto> cap_nhat_async(
        int ma_khung_gio,
        int ma_nguoi_dung,
        string vai_tro,
        UpdateScheduleRequest yeu_cau)
    {
        var khung_gio = await _kho_khung_gio.lay_theo_id_async(ma_khung_gio)
            ?? throw new KhongTimThayException("Không tìm thấy khung giờ.");

        await kiem_tra_quyen_so_huu_async(khung_gio, ma_nguoi_dung, vai_tro);

        if (khung_gio.WorkDate.ToDateTime(khung_gio.StartTime) <= ThoiGianHelper.lay_gio_viet_nam_hien_tai())
        {
            throw new NghiepVuException("Thời gian của khung giờ đã qua, không được phép chỉnh sửa.");
        }

        if (yeu_cau.EndTime <= yeu_cau.StartTime)
        {
            throw new NghiepVuException("Giờ kết thúc phải lớn hơn giờ bắt đầu.");
        }

        bool co_lich_hen = await _kho_khung_gio.kiem_tra_co_lich_hen_hoat_dong_async(ma_khung_gio);
        if (co_lich_hen)
        {
            throw new NghiepVuException("Không thể sửa khung giờ đã có bệnh nhân đặt lịch.", StatusCodes.Status409Conflict);
        }

        bool bi_trung = await _kho_khung_gio.kiem_tra_trung_gio_async(
            khung_gio.DoctorId, yeu_cau.WorkDate, yeu_cau.StartTime, yeu_cau.EndTime, ma_khung_gio);
        if (bi_trung)
        {
            throw new NghiepVuException("Khung giờ bị trùng với ca làm việc khác.", StatusCodes.Status409Conflict);
        }

        khung_gio.WorkDate = yeu_cau.WorkDate;
        khung_gio.StartTime = yeu_cau.StartTime;
        khung_gio.EndTime = yeu_cau.EndTime;
        khung_gio.DurationMinutes = (int)Math.Max(1, (yeu_cau.EndTime - yeu_cau.StartTime).TotalMinutes);
        khung_gio.StartDateTime = yeu_cau.WorkDate.ToDateTime(yeu_cau.StartTime);
        khung_gio.EndDateTime = yeu_cau.WorkDate.ToDateTime(yeu_cau.EndTime);
        khung_gio.IsAvailable = yeu_cau.IsAvailable;
        khung_gio.UpdatedAt = DateTime.UtcNow;

        await _kho_khung_gio.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(khung_gio.DoctorId, khung_gio.WorkDate, "CapNhatCa");
        }

        return chuyen_sang_dto(khung_gio);
    }

    public async Task xoa_async(int ma_khung_gio, int ma_nguoi_dung, string vai_tro)
    {
        var khung_gio = await _kho_khung_gio.lay_theo_id_async(ma_khung_gio)
            ?? throw new KhongTimThayException("Không tìm thấy khung giờ.");

        await kiem_tra_quyen_so_huu_async(khung_gio, ma_nguoi_dung, vai_tro);

        if (khung_gio.WorkDate.ToDateTime(khung_gio.StartTime) <= ThoiGianHelper.lay_gio_viet_nam_hien_tai())
        {
            throw new NghiepVuException("Thời gian của khung giờ đã qua, không được phép xóa.");
        }

        bool co_lich_hen = await _kho_khung_gio.kiem_tra_co_lich_hen_hoat_dong_async(ma_khung_gio);
        if (co_lich_hen)
        {
            throw new NghiepVuException("Không thể xóa khung giờ đã có bệnh nhân đặt lịch.", StatusCodes.Status409Conflict);
        }

        int ma_bs = khung_gio.DoctorId;
        DateOnly ngay = khung_gio.WorkDate;

        await _kho_khung_gio.xoa_async(khung_gio);
        await _kho_khung_gio.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(ma_bs, ngay, "XoaCa");
        }
    }

    private async Task<int> xac_dinh_ma_bac_si_async(int ma_nguoi_dung, string vai_tro, int? ma_bac_si_chi_dinh)
    {
        if (vai_tro == UserRole.Admin.ToString() && ma_bac_si_chi_dinh.HasValue)
        {
            var bac_si = await _kho_bac_si.lay_theo_id_async(ma_bac_si_chi_dinh.Value)
                ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");
            return bac_si.DoctorId;
        }

        var bac_si_hien_tai = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");
        return bac_si_hien_tai.DoctorId;
    }

    private async Task kiem_tra_quyen_so_huu_async(Schedule khung_gio, int ma_nguoi_dung, string vai_tro)
    {
        if (vai_tro == UserRole.Admin.ToString()) return;

        var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung);
        if (bac_si == null || bac_si.DoctorId != khung_gio.DoctorId)
        {
            throw new KhongCoQuyenException("Bạn không có quyền thao tác trên khung giờ của bác sĩ khác.");
        }
    }

    private static ScheduleDto chuyen_sang_dto(Schedule khung_gio)
    {
        return new ScheduleDto
        {
            ScheduleId = khung_gio.ScheduleId,
            DoctorId = khung_gio.DoctorId,
            WorkDate = khung_gio.WorkDate,
            StartTime = khung_gio.StartTime,
            EndTime = khung_gio.EndTime,
            IsAvailable = khung_gio.IsAvailable
        };
    }
}
