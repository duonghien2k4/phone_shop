'use client';

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Edit3,
  LoaderCircle,
  RefreshCw,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type {
  AdminAppointment,
  AppointmentStatus,
} from '@/services/admin.service';

type FormMode = 'edit' | 'reschedule';

interface AppointmentDetailDialogProps {
  open: boolean;
  appointment: AdminAppointment | null;
  loading: boolean;
  onClose: () => void;
  onEdit: (mode: FormMode) => void;
  onStatusChange: (status: AppointmentStatus) => void;
  onDelete: () => void;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Không đến',
};

const STATUS_CLASSES: Record<AppointmentStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-slate-100 text-slate-700',
  NO_SHOW: 'bg-red-100 text-red-800',
};

const ACTION_BUTTON_BASE =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'full',
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function AppointmentDetailDialog({
  open,
  appointment,
  loading,
  onClose,
  onEdit,
  onStatusChange,
  onDelete,
}: AppointmentDetailDialogProps) {
  const isActive =
    appointment?.status === 'PENDING' || appointment?.status === 'CONFIRMED';

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      {loading || !appointment ? (
        <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" />
          Đang tải chi tiết lịch hẹn...
        </div>
      ) : (
        <>
          <DialogHeader className="pr-8">
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle className="text-xl">
                Chi tiết lịch hẹn
              </DialogTitle>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CLASSES[appointment.status]}`}
              >
                {STATUS_LABELS[appointment.status]}
              </span>
            </div>
            <DialogDescription className="font-mono">
              {appointment.appointmentCode}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <section className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <UserRound size={16} /> Khách hàng
                </h3>
                <p className="font-semibold">{appointment.customerName}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {appointment.customerPhone}
                </p>
                <p className="text-sm text-slate-600">
                  {appointment.customerEmail || 'Chưa có email'}
                </p>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-800">
                  Thiết bị
                </h3>
                <p className="font-semibold">{appointment.deviceModel}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {appointment.deviceCondition || 'Chưa có tình trạng thiết bị'}
                </p>
              </div>
            </section>

            <section>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <Clock3 size={16} /> Thời gian và địa điểm
              </h3>
              <p className="text-sm font-semibold">
                {formatDate(appointment.slot.startAt)}
              </p>
              <p className="text-sm text-slate-600">
                {formatTime(appointment.slot.startAt)} –{' '}
                {formatTime(appointment.slot.endAt)}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {appointment.storeName} · {appointment.storeAddress}
              </p>
            </section>

            <section className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <h3 className="mb-1 text-sm font-bold text-slate-800">
                  Ghi chú khách hàng
                </h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {appointment.customerNote || 'Không có ghi chú'}
                </p>
              </div>
              <div>
                <h3 className="mb-1 text-sm font-bold text-slate-800">
                  Ghi chú nội bộ
                </h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {appointment.adminNote || 'Chưa có ghi chú nội bộ'}
                </p>
              </div>
            </section>

            {appointment.statusHistory &&
              appointment.statusHistory.length > 0 && (
                <section className="border-t border-slate-100 pt-4">
                  <h3 className="mb-2 text-sm font-bold text-slate-800">
                    Lịch sử trạng thái
                  </h3>
                  <ol className="max-h-32 space-y-2 overflow-y-auto">
                    {appointment.statusHistory.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 text-xs"
                      >
                        <span className="text-slate-700">
                          {item.fromStatus
                            ? `${STATUS_LABELS[item.fromStatus]} → `
                            : ''}
                          {STATUS_LABELS[item.toStatus]}
                          {item.reason ? ` · ${item.reason}` : ''}
                        </span>
                        <time className="shrink-0 text-slate-400">
                          {new Intl.DateTimeFormat('vi-VN', {
                            timeZone: 'Asia/Ho_Chi_Minh',
                            dateStyle: 'short',
                            timeStyle: 'short',
                          }).format(new Date(item.createdAt))}
                        </time>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
          </div>

          <DialogFooter className="mt-5">
            <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
              {isActive && (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit('edit')}
                    className={`${ACTION_BUTTON_BASE} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
                  >
                    <Edit3 size={15} /> Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit('reschedule')}
                    className={`${ACTION_BUTTON_BASE} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
                  >
                    <RefreshCw size={15} /> Đổi lịch
                  </button>
                </>
              )}
              {appointment.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => onStatusChange('CONFIRMED')}
                    className={`${ACTION_BUTTON_BASE} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`}
                  >
                    <CheckCircle2 size={15} /> Xác nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => onStatusChange('CANCELLED')}
                    className={`${ACTION_BUTTON_BASE} border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200`}
                  >
                    <XCircle size={15} /> Hủy
                  </button>
                </>
              )}
              {appointment.status === 'CONFIRMED' && (
                <>
                  <button
                    type="button"
                    onClick={() => onStatusChange('COMPLETED')}
                    className={`${ACTION_BUTTON_BASE} border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700`}
                  >
                    <CheckCircle2 size={15} /> Hoàn thành
                  </button>
                  <button
                    type="button"
                    onClick={() => onStatusChange('NO_SHOW')}
                    className={`${ACTION_BUTTON_BASE} border-red-100 bg-red-50 text-red-700 hover:bg-red-100`}
                  >
                    <AlertCircle size={15} /> Không đến
                  </button>
                  <button
                    type="button"
                    onClick={() => onStatusChange('CANCELLED')}
                    className={`${ACTION_BUTTON_BASE} border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200`}
                  >
                    <XCircle size={15} /> Hủy
                  </button>
                </>
              )}
              {appointment.status !== 'COMPLETED' && (
                <button
                  type="button"
                  onClick={onDelete}
                  className={`${ACTION_BUTTON_BASE} border-red-200 bg-white text-red-700 hover:bg-red-50`}
                >
                  <Trash2 size={15} /> Xóa lưu trữ
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className={`${ACTION_BUTTON_BASE} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
              >
                Đóng
              </button>
            </div>
          </DialogFooter>
        </>
      )}
    </Dialog>
  );
}
