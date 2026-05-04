import { availableTimeSlotsState, bookingFormState } from "@/state";
import { useAtom, useAtomValue } from "jotai";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TimeSlot, AvailableTimeSlots } from "@/types";
import toast from "react-hot-toast";
import { CreditCard, MapPin, Calendar, User, CheckCircle, Clock, Edit2, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

type TimeSlotOption = AvailableTimeSlots["slots"][number] & { date: Date };

export default function Step1() {
  const timeSlotsData = useAtomValue(availableTimeSlotsState);
  const [formData, setFormData] = useAtom(bookingFormState);
  const navigate = useNavigate();

  // State cho thông tin CCCD
  const [cccdInfo] = useState({
    id: "040202011150",
    fullName: "LÊ NAM QUÂN",
    dateOfBirth: "07/09/2002",
    sex: "Nam",
    nationality: "Việt Nam",
    placeOfOrigin: "Hùng Tiến, Nam Đàn, Nghệ An",
    placeOfResidence: "Làng Khe Bố Tam Quang, Tướng Dương, Nghệ An",
    expiryDate: "07/09/2027",
    issueDate: "05/06/2021",
    features: "Nốt ruồi cách 2cm dưới sau cánh mũi trái"
  });

  // State cho flow đăng ký
  const [selectedFacility, setSelectedFacility] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlotOption | null>(null);
  const [showDepartmentList, setShowDepartmentList] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimeSlotList, setShowTimeSlotList] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [bookingNumber, setBookingNumber] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Mock departments data
  const departmentsList = [
    { id: 1, name: "Khám YHCT - PHCN (PK12 - B2)", description: "Khám YHCT - PHCN" },
    { id: 2, name: "Khám Nội tổng hợp (PK01 - A1)", description: "Khám Nội tổng hợp" },
    { id: 3, name: "Khám Nhi khoa (PK03 - A2)", description: "Khám Nhi khoa" },
    { id: 4, name: "Khám Sản phụ khoa (PK05 - B1)", description: "Khám Sản phụ khoa" },
    { id: 5, name: "Khám Tim mạch (PK02 - A1)", description: "Khám Tim mạch" },
    { id: 6, name: "Khám Cơ xương khớp (PK06 - B2)", description: "Khám Cơ xương khớp" },
    { id: 7, name: "Khám Ngoại khoa (PK04 - A2)", description: "Khám Ngoại khoa" },
    { id: 8, name: "Khám Tai Mũi Họng (PK08 - B3)", description: "Khám Tai Mũi Họng" },
    { id: 9, name: "Khám Răng Hàm Mặt (PK09 - B3)", description: "Khám Răng Hàm Mặt" },
    { id: 10, name: "Khám Mắt (PK10 - B4)", description: "Khám Mắt" },
  ];

  // Danh sách ngày lễ của Việt Nam (định dạng DD/MM)
  const vietnameseHolidays = [
    "01/01", // Tết Dương lịch
    "10/03", // Giỗ Tổ Hùng Vương
    "30/04", // Ngày Giải phóng miền Nam
    "01/05", // Quốc tế Lao động
    "02/09", // Quốc khánh
  ];

  // Kiểm tra ngày lễ
  const isHoliday = (date: Date): boolean => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const dateStr = `${day}/${month}`;
    return vietnameseHolidays.includes(dateStr);
  };

  // Kiểm tra ngày cuối tuần
  const isWeekend = (date: Date): boolean => {
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6; // Chủ Nhật (0) hoặc Thứ 7 (6)
  };

  // Kiểm tra ngày có được phép đăng ký không (không phải cuối tuần, không phải lễ)
  const isWorkingDay = (date: Date): boolean => {
    return !isWeekend(date) && !isHoliday(date);
  };

  // Kiểm tra ngày có được phép đăng ký (không phải quá khứ, là ngày làm việc)
  const isDateSelectable = (date: Date): boolean => {
    if (isPastDate(date)) return false;
    if (!isWorkingDay(date)) return false;
    return true;
  };

  const formatDate = (date: Date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatDisplayDate = (date: Date) => {
    const days = ["Chủ Nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    return `${days[date.getDay()]}, ${formatDate(date)}`;
  };

  // Lấy danh sách các TimeSlot từ AvailableTimeSlots[]
  const getAllTimeSlots = (): TimeSlotOption[] => {
    const allSlots: TimeSlotOption[] = [];
    if (Array.isArray(timeSlotsData)) {
      timeSlotsData.forEach((daySlots: AvailableTimeSlots) => {
        if (daySlots.slots && Array.isArray(daySlots.slots)) {
          daySlots.slots.forEach((slot) => {
            allSlots.push({ ...slot, date: daySlots.date });
          });
        }
      });
    }
    return allSlots;
  };

  // Lọc khung giờ trong giờ hành chính (8:00 - 17:00)
  const getWorkingHoursSlots = (slots: TimeSlotOption[]): TimeSlotOption[] => {
    return slots.filter((slot) => {
      const hour = slot.hour;
      return hour >= 8 && hour <= 17;
    });
  };

  // Lấy tất cả ngày trong tháng hiện tại
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  // Chuyển tháng
  const prevMonth = () => {
    const newMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    setCurrentMonth(newMonth);
  };

  const nextMonth = () => {
    const newMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    setCurrentMonth(newMonth);
  };

  // Kiểm tra xem ngày có slot khám không
  const hasAvailableSlots = (date: Date): boolean => {
    // Chỉ cần ngày là ngày làm việc (Thứ 2 - Thứ 6, không lễ) thì cho phép đặt
    if (isPastDate(date)) return false;
    if (isWeekend(date)) return false;
    if (isHoliday(date)) return false;
    return true; // Luôn có slot cho ngày làm việc trong tháng
  };

  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isTimeSlot = (slot: TimeSlot | TimeSlotOption): slot is TimeSlot =>
    "time" in slot;

  // Format time từ TimeSlot
  const formatTimeSlot = (slot: TimeSlot | TimeSlotOption): string => {
    if (isTimeSlot(slot)) {
      const hour = slot.time.hour;
      const minute = slot.time.half ? 30 : 0;
      return `${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}`;
    }

    const hour = slot.hour;
    const minute = slot.half ? 30 : 0;
    return `${hour.toString().padStart(2, "0")}:${minute
      .toString()
      .padStart(2, "0")}`;
  };

  // Xử lý khi chọn cơ sở
  const handleFacilitySelect = (facilityId: string) => {
    setSelectedFacility(facilityId);
    setShowDepartmentList(true);
    setSelectedDepartment(null);
    setSelectedDate(null);
    setSelectedTimeSlot(null);
    setShowDatePicker(false);
    setShowTimeSlotList(false);
    setShowConfirmation(false);
  };

  // Xử lý khi chọn phòng khám từ dropdown
  const handleDepartmentSelect = (department: any) => {
    setSelectedDepartment(department);
    setFormData(prev => ({ ...prev, department }));
    setShowDatePicker(true);
    setShowDepartmentList(false);
    setIsDropdownOpen(false);
  };

  // Xử lý khi chọn ngày từ lịch
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setShowTimeSlotList(true);
    setShowDatePicker(false);
  };

  // Xử lý khi chọn khung giờ
  const handleTimeSlotSelect = (slot: TimeSlotOption) => {
    setSelectedTimeSlot(slot);
    setFormData((prev) => ({
      ...prev,
      slot: {
        date: slot.date,
        time: {
          hour: slot.hour,
          half: slot.half,
        },
      },
    }));
    setShowConfirmation(true);
    setShowTimeSlotList(false);
  };

  // Xử lý thay đổi từng bước
  const handleChange = (step: string) => {
    if (step === 'facility') {
      setSelectedFacility("");
      setSelectedDepartment(null);
      setSelectedDate(null);
      setSelectedTimeSlot(null);
      setShowDepartmentList(false);
      setShowDatePicker(false);
      setShowTimeSlotList(false);
      setShowConfirmation(false);
    } else if (step === 'department') {
      setShowDepartmentList(true);
      setSelectedDepartment(null);
      setShowDatePicker(false);
      setShowTimeSlotList(false);
      setShowConfirmation(false);
    } else if (step === 'date') {
      setShowDatePicker(true);
      setSelectedDate(null);
      setSelectedTimeSlot(null);
      setShowTimeSlotList(false);
      setShowConfirmation(false);
    } else if (step === 'timeslot') {
      setShowTimeSlotList(true);
      setSelectedTimeSlot(null);
      setShowConfirmation(false);
    }
  };

  // Xác nhận đăng ký
  const handleConfirmBooking = () => {
    const randomNumber = Math.floor(Math.random() * 100) + 1;
    setBookingNumber(`${randomNumber}`);
    toast.success("Đăng ký khám thành công!");
  };

  const cardAspectRatio = 85.6 / 53.98;

  // Render lịch tháng
  // Render lịch tháng - SỬA LOGIC isAvailable và canSelect
  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const days: JSX.Element[] = [];

    // Thêm các ô trống cho ngày đầu tháng
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="p-2" />);
    }

    // Thêm các ngày trong tháng
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const isPast = isPastDate(date);
      const isWeekendDay = isWeekend(date);
      const isHolidayDay = isHoliday(date);
      const isWorking = !isWeekendDay && !isHolidayDay;
      // MỚI: Ngày có thể đặt = không quá khứ + là ngày làm việc
      const isAvailable = !isPast && isWorking;
      const isSelected = selectedDate && formatDate(selectedDate) === formatDate(date);
      const isCurrentDay = isToday(date);
      const canSelect = !isPast && isWorking;

      let buttonClass = "p-2 rounded-lg text-center transition-all relative min-w-[40px]";

      if (isPast) {
        buttonClass += " cursor-not-allowed opacity-40 bg-gray-100";
      } else if (isWeekendDay || isHolidayDay) {
        buttonClass += " cursor-not-allowed bg-red-100 text-red-600 border border-red-300";
      } else if (isSelected) {
        buttonClass += " bg-green-500 text-white shadow-md";
      } else if (isAvailable) {
        buttonClass += " cursor-pointer bg-green-50 border-2 border-green-400 hover:bg-green-100";
      } else {
        buttonClass += " cursor-not-allowed opacity-50 bg-gray-50";
      }

      days.push(
        <button
          key={i}
          onClick={() => {
            if (canSelect) {
              handleDateSelect(date);
            }
          }}
          disabled={!canSelect}
          className={buttonClass}
        >
          <div className="text-sm font-bold">{i}</div>
          {(isWeekendDay || isHolidayDay) && (
            <div className="text-[8px] text-red-500 mt-0.5">Nghỉ</div>
          )}
          {isAvailable && !isSelected && !isWeekendDay && !isHolidayDay && (
            <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-green-500 rounded-full" />
          )}
          {isCurrentDay && !isSelected && !isWeekendDay && !isHolidayDay && (
            <div className="text-[8px] text-blue-500 mt-0.5">Hôm nay</div>
          )}
        </button>
      );
    }

    return days;
  };

  return (
    <div className="bg-gray-100 min-h-screen pb-24">
      {/* Thông tin CCCD */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-3">
        <div
          className="bg-white rounded-xl shadow-xl overflow-hidden mx-auto"
          style={{
            maxWidth: "100%",
            width: "100%",
            aspectRatio: cardAspectRatio
          }}
        >
          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 px-3 py-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1">
                <CreditCard className="w-3 h-3 text-white" />
                <span className="text-white font-semibold text-[11px]">CĂN CƯỚC CÔNG DÂN</span>
              </div>
              <div className="text-right">
                <div className="text-white text-[8px] leading-tight opacity-90">CÔNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div className="text-white text-[6px] leading-tight opacity-75">Độc lập - Tự do - Hạnh phúc</div>
              </div>
            </div>
          </div>

          <div className="p-2">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <div className="text-[8px] text-gray-500">Số / No.:</div>
                <div className="font-bold text-sm text-gray-800 leading-tight">{cccdInfo.id}</div>
              </div>
              <div className="w-14 h-14 rounded-lg overflow-hidden border border-blue-500 bg-gray-100">
                <img src="/namquan.jpg" alt="Ảnh chân dung" className="w-full h-full object-cover" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-start space-x-1.5">
                <User className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-[7px] text-gray-500">Họ và tên / Full name:</div>
                  <div className="text-xs font-medium text-gray-800 leading-tight">{cccdInfo.fullName}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="flex items-start space-x-1">
                  <Calendar className="w-2.5 h-2.5 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="text-[6px] text-gray-500">Ngày sinh</div>
                    <div className="text-[9px] text-gray-800 leading-tight">{cccdInfo.dateOfBirth}</div>
                  </div>
                </div>
                <div>
                  <div className="text-[6px] text-gray-500">Giới tính</div>
                  <div className="text-[9px] text-gray-800 leading-tight">{cccdInfo.sex}</div>
                </div>
                <div>
                  <div className="text-[6px] text-gray-500">Quốc tịch</div>
                  <div className="text-[9px] text-gray-800 leading-tight">{cccdInfo.nationality}</div>
                </div>
              </div>

              <div className="flex items-start space-x-1.5">
                <MapPin className="w-2.5 h-2.5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-[7px] text-gray-500">Quê quán</div>
                  <div className="text-[9px] text-gray-700 leading-tight truncate">{cccdInfo.placeOfOrigin}</div>
                </div>
              </div>

              <div className="flex items-start space-x-1.5">
                <MapPin className="w-2.5 h-2.5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-[7px] text-gray-500">Nơi thường trú</div>
                  <div className="text-[9px] text-gray-700 leading-tight truncate">{cccdInfo.placeOfResidence}</div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-1.5">
                <div className="grid grid-cols-2 gap-2 mb-1">
                  <div>
                    <div className="text-[7px] text-gray-500">Có giá trị đến</div>
                    <div className="text-[9px] text-gray-800 font-medium">{cccdInfo.expiryDate}</div>
                  </div>
                  <div>
                    <div className="text-[7px] text-gray-500">Ngày cấp</div>
                    <div className="text-[9px] text-gray-800 font-medium">{cccdInfo.issueDate}</div>
                  </div>
                </div>
                <div className="truncate">
                  <div className="text-[7px] text-gray-500">Đặc điểm nhân dạng</div>
                  <div className="text-[8px] text-gray-600 italic truncate">{cccdInfo.features}</div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-md p-1 text-center">
                <div className="text-[8px] text-blue-600 font-medium">✓ Căn cước điện tử</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Form đăng ký khám bệnh */}
      <div className="p-3 mt-2">
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="bg-green-600 px-3 py-2">
            <h3 className="text-white font-semibold text-sm">Thông tin đăng ký khám bệnh</h3>
          </div>

          <div className="p-3 space-y-3">
            {/* Bước 1: Chọn cơ sở */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Cơ sở khám chữa bệnh
              </label>
              {!selectedFacility ? (
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    { id: "BVĐK TP VINH CS1", name: "BVĐK TP VINH CS1", desc: "Cơ sở 1" },
                    { id: "BVĐK TP VINH CS2", name: "BVĐK TP VINH CS2", desc: "Cơ sở 2" },
                    { id: "BVĐK TP VINH CS3", name: "BVĐK TP VINH CS3", desc: "Cơ sở 3" }
                  ].map((facility) => (
                    <div
                      key={facility.id}
                      onClick={() => handleFacilitySelect(facility.id)}
                      className="flex items-center justify-between p-2 border rounded-lg cursor-pointer transition-all border-gray-200 hover:border-green-300"
                    >
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-800">{facility.name}</div>
                        <div className="text-[10px] text-gray-500">{facility.desc}</div>
                      </div>
                      <div className="ml-2">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-gray-50 p-2 rounded-lg flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-gray-800">{selectedFacility}</div>
                    <div className="text-[10px] text-gray-500">Đã chọn</div>
                  </div>
                  <button
                    onClick={() => handleChange('facility')}
                    className="text-blue-600 text-sm font-medium flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" /> Thay đổi
                  </button>
                </div>
              )}
            </div>

            {/* Bước 2: Chọn phòng khám */}
            {showDepartmentList && selectedFacility && !selectedDepartment && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Phòng khám mong muốn
                </label>
                <div className="relative">
                  <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full p-2 border rounded-lg text-left flex justify-between items-center bg-white hover:border-green-500 transition-all"
                  >
                    <span className={selectedDepartment ? "text-gray-800" : "text-gray-400"}>
                      {selectedDepartment ? selectedDepartment.name : "Chọn phòng khám"}
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
                  </button>

                  {isDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-0"
                        onClick={() => setIsDropdownOpen(false)}
                      />
                      <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {departmentsList.map((dept) => (
                          <div
                            key={dept.id}
                            onClick={() => handleDepartmentSelect(dept)}
                            className="p-2 hover:bg-green-50 cursor-pointer border-b last:border-b-0 transition-colors"
                          >
                            <div className="text-sm font-medium text-gray-800">{dept.name}</div>
                            <div className="text-[10px] text-gray-500">{dept.description}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {selectedDepartment && (
              <div className="bg-gray-50 p-2 rounded-lg">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Phòng khám mong muốn</div>
                    <div className="text-sm font-medium text-gray-800">{selectedDepartment.name}</div>
                  </div>
                  <button
                    onClick={() => handleChange('department')}
                    className="text-blue-600 text-sm font-medium flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" /> Thay đổi
                  </button>
                </div>
              </div>
            )}

            {/* Bước 3: Chọn ngày khám - Lịch tháng */}
            {showDatePicker && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Ngày đăng ký khám
                </label>
                <div className="border rounded-lg p-3 bg-white">
                  {/* Header tháng */}
                  <div className="flex justify-between items-center mb-4">
                    <button
                      onClick={prevMonth}
                      className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="font-semibold">
                      Tháng {currentMonth.getMonth() + 1}/{currentMonth.getFullYear()}
                    </span>
                    <button
                      onClick={nextMonth}
                      className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Thứ trong tuần */}
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map((day) => (
                      <div key={day} className="text-center text-xs font-medium text-gray-500 py-1">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Các ngày trong tháng */}
                  <div className="grid grid-cols-7 gap-1">
                    {renderCalendar()}
                  </div>

                  {/* Chú thích */}
                  <div className="mt-3 pt-3 border-t text-[10px] text-gray-500 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full" />
                      <span>Ngày có lịch khám (Thứ 2 - Thứ 6)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-100 border border-red-300 rounded" />
                      <span>Thứ 7, Chủ Nhật, Ngày lễ (nghỉ)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full" />
                      <span>Hôm nay</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-gray-100 rounded" />
                      <span>Ngày đã qua</span>
                    </div>
                    <div className="text-blue-600 text-[9px] mt-1">
                      * Đặt lịch khám từ Thứ 2 đến Thứ 6, không bao gồm ngày lễ
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Hiển thị ngày đã chọn */}
            {selectedDate && !showDatePicker && !showTimeSlotList && (
              <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 mb-1">Ngày đăng ký khám</div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-green-600" />
                      <div>
                        <div className="text-base font-semibold text-gray-800">
                          {formatDisplayDate(selectedDate)}
                        </div>
                        <div className="text-xs text-green-600 mt-0.5">
                          ✓ Ngày khám hợp lệ (Thứ 2 - Thứ 6)
                        </div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleChange('date')}
                    className="text-blue-600 text-sm font-medium flex items-center gap-1 px-2 py-1 hover:bg-blue-50 rounded transition-colors"
                  >
                    <Edit2 className="w-3 h-3" /> Thay đổi
                  </button>
                </div>
              </div>
            )}

            {/* Bước 4: Chọn khung giờ */}
            {showTimeSlotList && selectedDate && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Khung giờ mong muốn (Giờ hành chính)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {getWorkingHoursSlots(getAllTimeSlots())
                    .filter((slot) => formatDate(slot.date) === formatDate(selectedDate))
                    .map((slot, index) => (
                      <button
                        key={index}
                        onClick={() => handleTimeSlotSelect(slot)}
                        className="p-2 border rounded-lg text-center hover:border-green-500 hover:bg-green-50 transition-all"
                      >
                        <div className="text-sm font-medium">{formatTimeSlot(slot)}</div>
                        <div className="text-[10px] text-gray-500">Còn trống</div>
                      </button>
                    ))}
                </div>
                {getWorkingHoursSlots(getAllTimeSlots()).filter((slot) => formatDate(slot.date) === formatDate(selectedDate)).length === 0 && (
                  <div className="text-center text-red-500 text-sm py-4">
                    Không có khung giờ khám cho ngày này
                  </div>
                )}
              </div>
            )}

            {/* Hiển thị khung giờ đã chọn */}
            {selectedTimeSlot && !showTimeSlotList && (
              <div className="bg-gray-50 p-2 rounded-lg">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-xs text-gray-500">Khung giờ mong muốn</div>
                    <div className="text-sm font-medium text-gray-800">
                      {formatTimeSlot(selectedTimeSlot)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleChange('timeslot')}
                    className="text-blue-600 text-sm font-medium flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" /> Thay đổi
                  </button>
                </div>
              </div>
            )}

            {/* Triệu chứng / ghi chú */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Triệu chứng / ghi chú
              </label>
              <textarea
                placeholder="Nhập mô tả ngắn..."
                className="w-full p-2 border rounded-lg text-sm focus:outline-none focus:border-green-500"
                rows={3}
                value={formData.description || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>

            {/* Nút Tiếp tục và Xác nhận đăng ký */}
            {selectedFacility && selectedDepartment && selectedDate && selectedTimeSlot && (
              <div className="space-y-3">
                {!showConfirmation ? (
                  <button
                    onClick={() => setShowConfirmation(true)}
                    className="w-full bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition-all"
                  >
                    Tiếp tục
                  </button>
                ) : (
                  <>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <div className="flex items-start space-x-2">
                        <Clock className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-yellow-800">
                            Xác nhận thông tin đăng ký
                          </div>
                          <div className="text-xs text-yellow-700 mt-1 space-y-0.5">
                            <div>Cơ sở: {selectedFacility}</div>
                            <div>Phòng khám: {selectedDepartment.name}</div>
                            <div>Ngày khám: {formatDisplayDate(selectedDate)}</div>
                            <div>Khung giờ: {formatTimeSlot(selectedTimeSlot)}</div>
                            {bookingNumber && <div className="font-bold text-green-600 mt-1">Số thứ tự: {bookingNumber}</div>}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowConfirmation(false)}
                        className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-300 transition-all"
                      >
                        Thay đổi
                      </button>
                      <button
                        onClick={handleConfirmBooking}
                        className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-all"
                      >
                        XÁC NHẬN ĐĂNG KÝ
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}