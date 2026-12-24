"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CalendarDays, LoaderCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  appointmentService,
  getRememberedAppointmentCodes,
  type CustomerAppointment,
} from "@/services/appointment.service";

interface AppointmentHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface AppointmentHistoryItem {
  code: string;
  appointment?: CustomerAppointment;
  error?: string;
}

const STATUS_LABELS: Record<CustomerAppointment["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
  NO_SHOW: "Không đến",
};

function getErrorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "Không thể tải lịch hẹn. Vui lòng thử lại.";
}

function formatAppointmentTime(startAt: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(startAt));
}

export function AppointmentHistoryDialog({
  open,
  onOpenChange,
}: AppointmentHistoryDialogProps) {
  const { isAuthenticated, isInitialized } = useAuth();
  const [items, setItems] = useState<AppointmentHistoryItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !isInitialized) return;

    let active = true;
    const loadAppointments = async () => {
      setLoading(true);
      setError("");
      setItems([]);

      try {
        const resultsByCode = new Map<string, AppointmentHistoryItem>();
        const loadErrors: string[] = [];

        if (isAuthenticated) {
          try {
            const appointments = await appointmentService.getMyAppointments();
            for (const appointment of appointments) {
              resultsByCode.set(appointment.appointmentCode, {
                code: appointment.appointmentCode,
                appointment,
              });
            }
          } catch (accountError: unknown) {
            loadErrors.push(getErrorMessage(accountError));
          }
        }

        const codes = getRememberedAppointmentCodes();
        const savedResults = await Promise.all(
          codes.map(async (code): Promise<AppointmentHistoryItem> => {
            try {
              const appointment =
                await appointmentService.lookupCustomerAppointment(code);
              return { code, appointment };
            } catch (lookupError: unknown) {
              return { code, error: getErrorMessage(lookupError) };
            }
          }),
        );
        for (const result of savedResults) {
          if (!resultsByCode.has(result.code)) {
            resultsByCode.set(result.code, result);
          }
        }

        if (active) {
          setItems(
            [...resultsByCode.values()].sort((left, right) => {
              const leftTime = left.appointment
                ? new Date(left.appointment.startAt).getTime()
                : Number.MAX_SAFE_INTEGER;
              const rightTime = right.appointment
                ? new Date(right.appointment.startAt).getTime()
                : Number.MAX_SAFE_INTEGER;
              return leftTime - rightTime;
            }),
          );
          if (loadErrors.length) setError(loadErrors.join(" "));
        }
      } catch (loadError: unknown) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAppointments();
    return () => {
      active = false;
    };
  }, [open, isAuthenticated, isInitialized]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader className="pr-8">
        <DialogTitle className="flex items-center gap-2 text-xl">
          <CalendarDays size={21} className="text-blue-600" />
          Lịch hẹn của bạn
        </DialogTitle>
        <DialogDescription>
          Lịch đã đặt bằng tài khoản của bạn hoặc trên trình duyệt này sẽ tự
          động hiển thị tại đây.
        </DialogDescription>
      </DialogHeader>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" />
          Đang tải lịch hẹn...
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
          {isAuthenticated
            ? "Chưa tìm thấy lịch liên kết với tài khoản này hoặc được lưu trên trình duyệt."
            : "Hãy đăng nhập bằng tài khoản đã dùng khi đặt lịch để xem các lịch cũ."}
        </p>
      )}

      {!loading && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) =>
            item.appointment ? (
              <article
                key={item.code}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-slate-900">
                    {item.appointment.deviceModel}
                  </strong>
                  <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">
                    {STATUS_LABELS[item.appointment.status]}
                  </span>
                </div>
                <p>
                  Mã lịch: <strong>{item.appointment.appointmentCode}</strong>
                </p>
                <p>{formatAppointmentTime(item.appointment.startAt)}</p>
                <p className="text-slate-600">
                  {item.appointment.storeName} · {item.appointment.storeAddress}
                </p>
              </article>
            ) : (
              <p
                key={item.code}
                role="alert"
                className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
              >
                Không tải được lịch {item.code}: {item.error}
              </p>
            ),
          )}
        </div>
      )}
    </Dialog>
  );
}
