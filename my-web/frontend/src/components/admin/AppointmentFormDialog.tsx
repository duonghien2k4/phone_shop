'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle } from 'lucide-react';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api-client';
import { appointmentService, type AppointmentSlot } from '@/services/appointment.service';
import {
  adminService,
  type AdminAppointment,
  type AdminAppointmentInput,
  type AdminAppointmentUpdate,
} from '@/services/admin.service';
import { toast } from '@/store/useToastStore';

type FormMode = 'create' | 'edit' | 'reschedule';

interface AppointmentFormDialogProps {
  appointment?: AdminAppointment;
  mode: FormMode;
  initialDate?: string;
  initialTime?: string;
  onClose: () => void;
  onSaved: () => void;
}

interface FormFields {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deviceModel: string;
  deviceCondition: string;
  customerNote: string;
  adminNote: string;
  date: string;
  time: string;
}

function getTodayInVietnam(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getDateInVietnam(value?: string): string {
  if (!value) return getTodayInVietnam();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getTimeInVietnam(value?: string): string {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Không thể lưu lịch hẹn. Vui lòng thử lại.';
}

export function AppointmentFormDialog({
  appointment,
  mode,
  initialDate,
  initialTime,
  onClose,
  onSaved,
}: AppointmentFormDialogProps) {
  const [today] = useState(getTodayInVietnam);
  const [fields, setFields] = useState<FormFields>(() => ({
    customerName: appointment?.customerName ?? '',
    customerPhone: appointment?.customerPhone ?? '',
    customerEmail: appointment?.customerEmail ?? '',
    deviceModel: appointment?.deviceModel ?? '',
    deviceCondition: appointment?.deviceCondition ?? '',
    customerNote: appointment?.customerNote ?? '',
    adminNote: appointment?.adminNote ?? '',
    date: initialDate ?? getDateInVietnam(appointment?.slot.startAt),
    time: initialTime ?? getTimeInVietnam(appointment?.slot.startAt),
  }));
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [slotsForDate, setSlotsForDate] = useState('');
  const [slotsError, setSlotsError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const slotsLoading = Boolean(fields.date) && fields.date !== slotsForDate;

  useEffect(() => {
    if (!fields.date || slotsForDate === fields.date) return;

    let active = true;
    appointmentService
      .getAvailableSlots(fields.date)
      .then((response) => {
        if (!active) return;
        setSlots(response.slots);
        setSlotsForDate(fields.date);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSlotsError(errorMessage(error));
        setSlotsForDate(fields.date);
      });

    return () => {
      active = false;
    };
  }, [fields.date, slotsForDate]);

  const updateField = (field: keyof FormFields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setFormError('');
  };

  const validate = (): string | null => {
    if (!fields.customerName.trim()) return 'Vui lòng nhập tên khách hàng.';
    if (!/^[0-9+()\s.-]{8,20}$/.test(fields.customerPhone.trim())) {
      return 'Vui lòng nhập số điện thoại hợp lệ.';
    }
    if (
      fields.customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.customerEmail.trim())
    ) {
      return 'Vui lòng nhập email hợp lệ.';
    }
    if (!fields.deviceModel.trim()) return 'Vui lòng nhập model điện thoại.';
    if (!fields.date || !fields.time) return 'Vui lòng chọn ngày và giờ hẹn.';

    const selectedSlot = slots.find((slot) => slot.time === fields.time);
    const isCurrentSlot =
      selectedSlot?.startAt === appointment?.slot.startAt;
    if (!selectedSlot || (!selectedSlot.available && !isCurrentSlot)) {
      return 'Khung giờ đã chọn không còn trống. Vui lòng chọn giờ khác.';
    }
    return null;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const baseData: AdminAppointmentInput = {
        customerName: fields.customerName.trim(),
        customerPhone: fields.customerPhone.trim(),
        customerEmail: fields.customerEmail.trim() || undefined,
        deviceModel: fields.deviceModel.trim(),
        deviceCondition: fields.deviceCondition.trim() || undefined,
        customerNote: fields.customerNote.trim() || undefined,
        adminNote: fields.adminNote.trim() || undefined,
        date: fields.date,
        time: fields.time,
      };

      if (mode === 'create') {
        await adminService.createAppointment(baseData);
        toast.success('Đã tạo lịch hẹn.');
      } else {
        if (!appointment) {
          throw new Error('Không tìm thấy lịch hẹn cần cập nhật.');
        }
        const updateData: AdminAppointmentUpdate = {
          customerName: baseData.customerName,
          customerPhone: baseData.customerPhone,
          customerEmail: baseData.customerEmail || null,
          deviceModel: baseData.deviceModel,
          deviceCondition: baseData.deviceCondition || null,
          customerNote: baseData.customerNote || null,
          adminNote: baseData.adminNote || null,
        };
        const scheduleChanged =
          fields.date !== getDateInVietnam(appointment.slot.startAt) ||
          fields.time !== getTimeInVietnam(appointment.slot.startAt);
        if (mode === 'reschedule' || scheduleChanged) {
          updateData.date = fields.date;
          updateData.time = fields.time;
        }
        await adminService.updateAppointment(appointment.id, updateData);
        toast.success(
          mode === 'reschedule' ? 'Đã đổi lịch hẹn.' : 'Đã cập nhật lịch hẹn.',
        );
      }

      onSaved();
    } catch (error) {
      const message =
        error instanceof ApiError && error.statusCode === 409
          ? error.message
          : errorMessage(error);
      setFormError(message);
      toast.error(message);
      if (error instanceof ApiError && error.statusCode === 409) {
        setSlotsError('');
        setSlotsForDate('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === 'create'
      ? 'Tạo lịch hẹn'
      : mode === 'reschedule'
        ? 'Đổi lịch hẹn'
        : 'Chỉnh sửa lịch hẹn';

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogHeader className="pr-8">
        <DialogTitle className="text-xl">{title}</DialogTitle>
        <DialogDescription>
          {mode === 'create'
            ? 'Tạo lịch hẹn cho khách hàng. Lịch mới bắt đầu ở trạng thái chờ xác nhận.'
            : 'Cập nhật thông tin hoặc chọn khung giờ khác còn trống.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Tên khách hàng *</span>
            <Input
              maxLength={120}
              value={fields.customerName}
              onChange={(event) =>
                updateField('customerName', event.target.value)
              }
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Số điện thoại *</span>
            <Input
              type="tel"
              maxLength={20}
              value={fields.customerPhone}
              onChange={(event) =>
                updateField('customerPhone', event.target.value)
              }
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">Email</span>
            <Input
              type="email"
              maxLength={254}
              value={fields.customerEmail}
              onChange={(event) =>
                updateField('customerEmail', event.target.value)
              }
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">
              Model điện thoại *
            </span>
            <Input
              maxLength={120}
              value={fields.deviceModel}
              onChange={(event) =>
                updateField('deviceModel', event.target.value)
              }
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">
              Tình trạng thiết bị
            </span>
            <Input
              maxLength={500}
              value={fields.deviceCondition}
              onChange={(event) =>
                updateField('deviceCondition', event.target.value)
              }
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">Ghi chú khách hàng</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={fields.customerNote}
              onChange={(event) =>
                updateField('customerNote', event.target.value)
              }
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-slate-700">Ghi chú nội bộ</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={fields.adminNote}
              onChange={(event) => updateField('adminNote', event.target.value)}
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>

        <section className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Ngày và giờ hẹn</h3>
          <label className="block max-w-xs space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">Ngày *</span>
            <Input
              type="date"
              min={today}
              value={fields.date}
              onChange={(event) => {
                updateField('date', event.target.value);
                setFields((current) => ({ ...current, time: '' }));
                setSlots([]);
                setSlotsError('');
                setSlotsForDate('');
              }}
            />
          </label>

          {slotsLoading ? (
            <p className="flex items-center gap-2 py-2 text-sm text-slate-500">
              <LoaderCircle size={16} className="animate-spin" />
              Đang tải khung giờ...
            </p>
          ) : slotsError ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <span className="flex items-center gap-2">
                <AlertCircle size={16} />
                {slotsError}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSlotsError('');
                  setSlotsForDate('');
                }}
                className="font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {slots.map((slot) => {
                const isCurrentSlot =
                  slot.startAt === appointment?.slot.startAt;
                const isSelectable = slot.available || isCurrentSlot;
                return (
                  <button
                    key={slot.startAt}
                    type="button"
                    disabled={!isSelectable || submitting}
                    aria-pressed={fields.time === slot.time}
                    onClick={() => updateField('time', slot.time)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                      fields.time === slot.time
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : isSelectable
                          ? 'border-slate-200 bg-white text-slate-700 hover:border-blue-400'
                          : 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400'
                    }`}
                  >
                    {slot.time}
                    {!isSelectable && (
                      <span className="block text-[10px] font-normal">
                        {slot.isPast ? 'Đã qua' : 'Đã kín'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {formError && (
          <p role="alert" className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {formError}
          </p>
        )}

        <DialogFooter className="flex-col sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 sm:w-auto"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting || slotsLoading || Boolean(slotsError)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting && <LoaderCircle size={16} className="animate-spin" />}
            {submitting ? 'Đang lưu...' : 'Lưu lịch hẹn'}
          </button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
