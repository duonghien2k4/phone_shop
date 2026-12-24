"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { AlertCircle, CheckCircle2, LoaderCircle, MapPin } from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/hooks/useAuth";
import {
  appointmentService,
  rememberAppointmentCode,
  type AppointmentSlot,
  type CreatedAppointment,
} from "@/services/appointment.service";
import { toast } from "@/store/useToastStore";

interface AppointmentBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface AppointmentFields {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deviceModel: string;
  deviceCondition: string;
  customerNote: string;
}

const EMPTY_FIELDS: AppointmentFields = {
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  deviceModel: "",
  deviceCondition: "",
  customerNote: "",
};

function getTodayInVietnam() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "Không thể tải dữ liệu lịch hẹn. Vui lòng thử lại.";
}

export function AppointmentBookingDialog({
  open,
  onOpenChange,
}: AppointmentBookingDialogProps) {
  const { user, isInitialized } = useAuth();
  const { user: clerkUser, isLoaded: isClerkLoaded } = useUser();
  const [today] = useState(getTodayInVietnam);
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedTime, setSelectedTime] = useState("");
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [slotsError, setSlotsError] = useState("");
  const [slotRetry, setSlotRetry] = useState(0);
  const [loadedSlotRequest, setLoadedSlotRequest] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<CreatedAppointment | null>(null);
  const prefillApplied = useRef(false);
  const slotRequestKey = `${selectedDate}:${slotRetry}`;
  const slotsLoading = open && loadedSlotRequest !== slotRequestKey;

  useEffect(() => {
    if (!open) {
      prefillApplied.current = false;
      return;
    }
    if (!isInitialized || !isClerkLoaded || prefillApplied.current) return;

    const clerkProfile = clerkUser
      ? {
          name: clerkUser.fullName || "",
          phone: clerkUser.primaryPhoneNumber?.phoneNumber || "",
          email: clerkUser.primaryEmailAddress?.emailAddress || "",
        }
      : null;

    setFields((current) => ({
      ...current,
      customerName:
        current.customerName ||
        (clerkProfile ? clerkProfile.name : user?.fullName || ""),
      customerPhone:
        current.customerPhone ||
        (clerkProfile ? clerkProfile.phone : user?.phone || ""),
      customerEmail:
        current.customerEmail ||
        (clerkProfile ? clerkProfile.email : user?.email || ""),
    }));
    prefillApplied.current = true;
  }, [open, isInitialized, isClerkLoaded, user, clerkUser]);

  useEffect(() => {
    if (!open || !selectedDate || loadedSlotRequest === slotRequestKey) return;

    let active = true;
    void appointmentService
      .getAvailableSlots(selectedDate)
      .then((response) => {
        if (active) {
          setSlots(response.slots);
          setSlotsError("");
        }
      })
      .catch((error: unknown) => {
        if (active) setSlotsError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadedSlotRequest(slotRequestKey);
      });

    return () => {
      active = false;
    };
  }, [open, selectedDate, slotRetry, loadedSlotRequest, slotRequestKey]);

  const updateField = (field: keyof AppointmentFields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setFormError("");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setBooking(null);
      setSelectedTime("");
      setSlots([]);
      setSlotsError("");
      setLoadedSlotRequest("");
      setFormError("");
    }
    onOpenChange(nextOpen);
  };

  const validateFields = () => {
    if (!fields.customerName.trim()) return "Vui lòng nhập họ và tên.";
    if (!/^[0-9+()\s.-]{8,20}$/.test(fields.customerPhone.trim())) {
      return "Vui lòng nhập số điện thoại hợp lệ.";
    }
    if (
      fields.customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.customerEmail.trim())
    ) {
      return "Vui lòng nhập email hợp lệ.";
    }
    if (!fields.deviceModel.trim()) return "Vui lòng nhập model điện thoại.";
    if (!selectedTime) return "Vui lòng chọn khung giờ hẹn.";
    if (!slots.some((slot) => slot.time === selectedTime && slot.available)) {
      return "Khung giờ đã chọn không còn trống. Vui lòng chọn giờ khác.";
    }
    return null;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateFields();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const created = await appointmentService.createAppointment({
        date: selectedDate,
        time: selectedTime,
        customerName: fields.customerName.trim(),
        customerPhone: fields.customerPhone.trim(),
        customerEmail: fields.customerEmail.trim() || undefined,
        deviceModel: fields.deviceModel.trim(),
        deviceCondition: fields.deviceCondition.trim() || undefined,
        customerNote: fields.customerNote.trim() || undefined,
      });
      setBooking(created);
      toast.success("Đặt lịch hẹn thành công.");
      try {
        rememberAppointmentCode(created.appointmentCode);
      } catch {
        toast.error(
          "Lịch đã đặt thành công nhưng chưa lưu được vào danh sách trên thiết bị này. Vui lòng ghi lại mã lịch hẹn để tra cứu.",
        );
      }
    } catch (error: unknown) {
      const message =
        error instanceof ApiError && error.statusCode === 409
          ? "Khung giờ này vừa có khách đặt. Vui lòng chọn giờ khác."
          : getErrorMessage(error);
      setFormError(message);
      toast.error(message);
      if (error instanceof ApiError && error.statusCode === 409) {
        setSelectedTime("");
        setSlotsError("");
        setSlots([]);
        setSlotRetry((count) => count + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayDate = (date: string) =>
    new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      dateStyle: "full",
    }).format(new Date(`${date}T12:00:00+07:00`));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {booking ? (
        <div className="space-y-4 py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={30} />
          </div>
          <DialogHeader className="items-center text-center">
            <DialogTitle className="text-xl">Đặt lịch thành công</DialogTitle>
            <DialogDescription>
              Nhân viên cửa hàng sẽ xác nhận lịch hẹn với bạn.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <p>
              Mã lịch hẹn: <strong>{booking.appointmentCode}</strong>
            </p>
            <p>
              Thiết bị: <strong>{booking.deviceModel}</strong>
            </p>
            <p>
              Thời gian:{" "}
              <strong>
                {displayDate(booking.date)} · {booking.time}
              </strong>
            </p>
            <p>
              Địa điểm: <strong>{booking.storeAddress}</strong>
            </p>
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Đóng
            </button>
          </DialogFooter>
        </div>
      ) : (
        <>
          <DialogHeader className="pr-8">
            <DialogTitle className="text-xl">Đặt lịch hẹn đổi máy</DialogTitle>
            <DialogDescription>
              Đặt lịch kiểm tra thiết bị tại cửa hàng. Đây là lịch hẹn, chưa tạo
              đơn hàng hoặc giao dịch thu cũ.
            </DialogDescription>
          </DialogHeader>

          <div className="mb-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
            <MapPin size={17} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Sóc Mobile - Nguyễn Trãi</p>
              <p>180 Nguyễn Trãi, Quận Thanh Xuân, Hà Nội</p>
              <p className="mt-1 text-xs">Mở cửa hằng ngày, 08:00–22:00</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span>Họ và tên *</span>
                <Input
                  autoComplete="name"
                  maxLength={120}
                  value={fields.customerName}
                  onChange={(event) =>
                    updateField("customerName", event.target.value)
                  }
                  placeholder="Nhập họ và tên"
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span>Số điện thoại *</span>
                <Input
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  value={fields.customerPhone}
                  onChange={(event) =>
                    updateField("customerPhone", event.target.value)
                  }
                  placeholder="Nhập số điện thoại"
                />
              </label>
              <label className="space-y-1.5 text-sm sm:col-span-2">
                <span>Email</span>
                <Input
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={fields.customerEmail}
                  onChange={(event) =>
                    updateField("customerEmail", event.target.value)
                  }
                  placeholder="Email (không bắt buộc)"
                />
              </label>
              <label className="space-y-1.5 text-sm sm:col-span-2">
                <span>Model điện thoại muốn thu cũ *</span>
                <Input
                  maxLength={120}
                  value={fields.deviceModel}
                  onChange={(event) =>
                    updateField("deviceModel", event.target.value)
                  }
                  placeholder="Ví dụ: iPhone 13 Pro Max 128GB"
                />
              </label>
              <label className="space-y-1.5 text-sm sm:col-span-2">
                <span>Tình trạng thiết bị</span>
                <Input
                  maxLength={500}
                  value={fields.deviceCondition}
                  onChange={(event) =>
                    updateField("deviceCondition", event.target.value)
                  }
                  placeholder="Ví dụ: pin 87%, xước nhẹ"
                />
              </label>
              <label className="space-y-1.5 text-sm sm:col-span-2">
                <span>Ghi chú</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={fields.customerNote}
                  onChange={(event) =>
                    updateField("customerNote", event.target.value)
                  }
                  placeholder="Thông tin thêm (không bắt buộc)"
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            </div>

            <section className="space-y-3">
              <h3 className="text-sm font-bold">Chọn ngày và giờ đến cửa hàng</h3>
              <label className="block max-w-xs space-y-1.5 text-sm">
                <span>Ngày hẹn *</span>
                <Input
                  type="date"
                  min={today}
                  value={selectedDate}
                  onChange={(event) => {
                    setSelectedDate(event.target.value);
                    setSelectedTime("");
                    setSlots([]);
                    setSlotsError("");
                    setFormError("");
                  }}
                />
              </label>

              {slotsLoading ? (
                <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                  <LoaderCircle size={17} className="animate-spin" />
                  Đang tải khung giờ...
                </div>
              ) : slotsError ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <span className="flex items-center gap-2">
                    <AlertCircle size={16} />
                    {slotsError}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSlotRetry((count) => count + 1)}
                    className="font-semibold underline"
                  >
                    Thử lại
                  </button>
                </div>
              ) : slots.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                  Không có khung giờ nào cho ngày đã chọn.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => (
                    <button
                      key={slot.startAt}
                      type="button"
                      disabled={!slot.available || submitting}
                      aria-pressed={selectedTime === slot.time}
                      onClick={() => {
                        setSelectedTime(slot.time);
                        setFormError("");
                      }}
                      className={`rounded-lg border px-2 py-2 text-sm font-semibold transition ${
                        selectedTime === slot.time
                          ? "border-blue-600 bg-blue-600 text-white"
                          : slot.available
                            ? "border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50"
                            : "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400"
                      }`}
                    >
                      {slot.time}
                      {!slot.available && (
                        <span className="block text-[10px] font-normal">
                          {slot.isPast ? "Đã qua" : "Đã kín"}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {formError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {formError}
              </p>
            )}

            <DialogFooter className="flex-col sm:flex-row">
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
                className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || slotsLoading || Boolean(slotsError)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {submitting ? "Đang gửi..." : "Xác nhận đặt lịch"}
              </button>
            </DialogFooter>
          </form>
        </>
      )}
    </Dialog>
  );
}
