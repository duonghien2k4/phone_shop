'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import type {
  DateSelectArg,
  DatesSetArg,
  EventClickArg,
  EventContentArg,
} from '@fullcalendar/core';
import type { DateClickArg } from '@fullcalendar/interaction';
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  adminService,
  type AdminAppointment,
  type AdminAppointmentList,
  type AdminAppointmentStatistics,
  type AppointmentStatus,
} from '@/services/admin.service';
import { toast } from '@/store/useToastStore';
import { AppointmentDetailDialog } from './AppointmentDetailDialog';
import { AppointmentFormDialog } from './AppointmentFormDialog';

type CalendarView = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay';
type EditorState =
  | {
      mode: 'create';
      date?: string;
      time?: string;
    }
  | {
      mode: 'edit' | 'reschedule';
      appointment: AdminAppointment;
    };
type ConfirmAction =
  | { type: 'cancel'; appointment: AdminAppointment }
  | { type: 'delete'; appointment: AdminAppointment };

interface AppointmentsTabProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

interface CalendarRange {
  start: string;
  end: string;
}

interface AppointmentsResult {
  key: string;
  items: AdminAppointment[];
  error: string;
}

interface StatisticsResult {
  version: number;
  data: AdminAppointmentStatistics | null;
  error: string;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Không đến',
};

const STATUS_COLORS: Record<
  AppointmentStatus,
  { backgroundColor: string; borderColor: string; textColor: string }
> = {
  PENDING: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    textColor: '#78350f',
  },
  CONFIRMED: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
    textColor: '#1e3a8a',
  },
  COMPLETED: {
    backgroundColor: '#dcfce7',
    borderColor: '#16a34a',
    textColor: '#14532d',
  },
  CANCELLED: {
    backgroundColor: '#e2e8f0',
    borderColor: '#64748b',
    textColor: '#334155',
  },
  NO_SHOW: {
    backgroundColor: '#fee2e2',
    borderColor: '#dc2626',
    textColor: '#7f1d1d',
  },
};

const CALENDAR_STATUSES: AppointmentStatus[] = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

const EMPTY_APPOINTMENTS: AdminAppointment[] = [];

function getDateInVietnam(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getTimeInVietnam(value: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(value);
}

function dateInputStart(value: string): string {
  return new Date(`${value}T00:00:00+07:00`).toISOString();
}

function dateInputEnd(value: string): string {
  const end = new Date(`${value}T00:00:00+07:00`);
  end.setUTCDate(end.getUTCDate() + 1);
  return end.toISOString();
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Không thể tải dữ liệu lịch hẹn.';
}

async function getAllAppointments(
  filters: {
    from: string;
    to: string;
    status?: AppointmentStatus;
    search?: string;
  },
): Promise<AdminAppointment[]> {
  const pageSize = 200;
  const firstPage: AdminAppointmentList = await adminService.getAppointments({
    ...filters,
    page: 1,
    limit: pageSize,
  });
  if (firstPage.totalPages <= 1) return firstPage.items;

  const otherPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      adminService.getAppointments({
        ...filters,
        page: index + 2,
        limit: pageSize,
      }),
    ),
  );
  return [...firstPage.items, ...otherPages.flatMap((page) => page.items)];
}

export function AppointmentsTab({
  searchQuery,
  onSearchChange,
}: AppointmentsTabProps) {
  const calendarRef = useRef<FullCalendar | null>(null);
  const [calendarRange, setCalendarRange] = useState<CalendarRange | null>(null);
  const [calendarTitle, setCalendarTitle] = useState('');
  const [calendarView, setCalendarView] =
    useState<CalendarView>('dayGridMonth');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [appointmentsResult, setAppointmentsResult] =
    useState<AppointmentsResult | null>(null);
  const [statisticsResult, setStatisticsResult] =
    useState<StatisticsResult | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminAppointment | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const effectiveRange = useMemo(() => {
    if (!calendarRange || invalidDateRange) return null;
    let start = new Date(calendarRange.start).getTime();
    let end = new Date(calendarRange.end).getTime();
    if (fromDate) start = Math.max(start, new Date(dateInputStart(fromDate)).getTime());
    if (toDate) end = Math.min(end, new Date(dateInputEnd(toDate)).getTime());
    if (start >= end) return null;
    return { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
  }, [calendarRange, fromDate, invalidDateRange, toDate]);

  const search = searchQuery.trim();
  const requestKey = useMemo(
    () =>
      JSON.stringify({
        range: effectiveRange,
        status: statusFilter,
        search,
        refreshVersion,
      }),
    [effectiveRange, refreshVersion, search, statusFilter],
  );

  useEffect(() => {
    if (!effectiveRange || invalidDateRange) return;

    let active = true;
    const filters = {
      ...effectiveRange,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search ? { search } : {}),
    };

    getAllAppointments(filters)
      .then((items) => {
        if (active) {
          setAppointmentsResult({ key: requestKey, items, error: '' });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setAppointmentsResult({
            key: requestKey,
            items: [],
            error: errorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [effectiveRange, invalidDateRange, requestKey, search, statusFilter]);

  useEffect(() => {
    let active = true;
    adminService
      .getAppointmentStatistics()
      .then((data) => {
        if (active) {
          setStatisticsResult({ version: refreshVersion, data, error: '' });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setStatisticsResult({
            version: refreshVersion,
            data: null,
            error: errorMessage(error),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [refreshVersion]);

  const appointments =
    appointmentsResult?.key === requestKey
      ? appointmentsResult.items
      : EMPTY_APPOINTMENTS;
  const appointmentsError =
    appointmentsResult?.key === requestKey ? appointmentsResult.error : '';
  const appointmentsLoading =
    Boolean(effectiveRange) &&
    !invalidDateRange &&
    appointmentsResult?.key !== requestKey;
  const statistics =
    statisticsResult?.version === refreshVersion
      ? statisticsResult.data
      : null;
  const statisticsError =
    statisticsResult?.version === refreshVersion
      ? statisticsResult.error
      : '';
  const statisticsLoading =
    !statisticsResult || statisticsResult.version !== refreshVersion;

  const events = useMemo(
    () =>
      appointments.map((appointment) => ({
        id: String(appointment.id),
        title: appointment.customerName,
        start: appointment.slot.startAt,
        end: appointment.slot.endAt,
        ...STATUS_COLORS[appointment.status],
        extendedProps: { appointment },
      })),
    [appointments],
  );

  const refresh = useCallback(() => {
    setRefreshVersion((version) => version + 1);
  }, []);

  const openAppointmentDetail = async (id: number) => {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const appointment = await adminService.getAppointment(id);
      setDetail(appointment);
    } catch (error) {
      toast.error(errorMessage(error));
      setDetailId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const openCreateDialog = (date?: string, time?: string) => {
    setEditor({ mode: 'create', date, time });
  };

  const handleDateClick = (info: DateClickArg) => {
    const date = getDateInVietnam(info.date);
    if (
      (info.allDay && date < getDateInVietnam(new Date())) ||
      (!info.allDay && info.date.getTime() <= Date.now())
    ) {
      toast.error('Không thể tạo lịch hẹn vào thời gian đã qua.');
      return;
    }
    openCreateDialog(
      date,
      info.allDay ? undefined : getTimeInVietnam(info.date),
    );
  };

  const handleSelect = (info: DateSelectArg) => {
    openCreateDialog(
      getDateInVietnam(info.start),
      info.allDay ? undefined : getTimeInVietnam(info.start),
    );
    calendarRef.current?.getApi().unselect();
  };

  const handleEventClick = (info: EventClickArg) => {
    info.jsEvent.preventDefault();
    const id = Number(info.event.id);
    if (Number.isInteger(id)) void openAppointmentDetail(id);
  };

  const handleDatesSet = (info: DatesSetArg) => {
    setCalendarTitle(info.view.title);
    setCalendarView(info.view.type as CalendarView);
    const nextRange = {
      start: info.start.toISOString(),
      end: info.end.toISOString(),
    };
    setCalendarRange((current) =>
      current?.start === nextRange.start && current.end === nextRange.end
        ? current
        : nextRange,
    );
  };

  const handleStatusChange = async (status: AppointmentStatus) => {
    if (!detail) return;
    if (status === 'CANCELLED') {
      setConfirmAction({ type: 'cancel', appointment: detail });
      return;
    }
    try {
      await adminService.updateAppointmentStatus(detail.id, status);
      toast.success(`Lịch hẹn đã chuyển sang "${STATUS_LABELS[status]}".`);
      refresh();
      await openAppointmentDetail(detail.id);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'cancel') {
        await adminService.updateAppointmentStatus(
          confirmAction.appointment.id,
          'CANCELLED',
          'Hủy bởi quản trị viên',
        );
        toast.success('Đã hủy lịch hẹn.');
        refresh();
        setConfirmAction(null);
        await openAppointmentDetail(confirmAction.appointment.id);
      } else {
        await adminService.deleteAppointment(confirmAction.appointment.id);
        toast.success('Đã lưu trữ lịch hẹn; lịch sử vẫn được giữ lại.');
        setConfirmAction(null);
        setDetailId(null);
        setDetail(null);
        refresh();
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setConfirmLoading(false);
    }
  };

  const eventContent = (info: EventContentArg) => {
    const appointment = info.event.extendedProps
      .appointment as AdminAppointment;
    return (
      <div className="min-w-0 overflow-hidden px-1 py-0.5 text-left leading-tight">
        <p className="truncate text-[11px] font-bold">
          {getTimeInVietnam(new Date(appointment.slot.startAt))}{' '}
          {appointment.customerName}
        </p>
        <p className="truncate text-[10px] opacity-80">
          {appointment.deviceModel}
        </p>
      </div>
    );
  };

  const setView = (view: CalendarView) => {
    calendarRef.current?.getApi().changeView(view);
    setCalendarView(view);
  };

  const dateRangeMessage = invalidDateRange
    ? 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'
    : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Appointment Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý và theo dõi lịch hẹn thu cũ đổi mới.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateDialog()}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus size={17} /> Tạo lịch hẹn
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Lịch hẹn hôm nay', value: statistics?.totalToday },
          { label: 'Chờ xác nhận', value: statistics?.pending },
          { label: 'Đã xác nhận', value: statistics?.confirmed },
          { label: 'Hoàn thành', value: statistics?.completed },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {item.label}
            </p>
            {statisticsLoading ? (
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-100" />
            ) : statisticsError ? (
              <p className="mt-2 text-sm text-red-600">Không tải được</p>
            ) : (
              <p className="mt-1 text-2xl font-black text-slate-900">
                {item.value ?? 0}
              </p>
            )}
          </div>
        ))}
      </section>

      {statisticsError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={16} /> {statisticsError}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="font-semibold underline"
          >
            Thử lại
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-3 sm:p-4">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => calendarRef.current?.getApi().today()}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hôm nay
            </button>
            <button
              type="button"
              aria-label="Khoảng thời gian trước"
              onClick={() => calendarRef.current?.getApi().prev()}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Khoảng thời gian sau"
              onClick={() => calendarRef.current?.getApi().next()}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRight size={20} />
            </button>
            <h2 className="ml-2 truncate text-base font-bold text-slate-900 sm:text-lg">
              {calendarTitle || 'Lịch hẹn'}
            </h2>
          </div>

          <div className="flex rounded-lg bg-slate-100 p-1">
            {(
              [
                ['dayGridMonth', 'Tháng'],
                ['timeGridWeek', 'Tuần'],
                ['timeGridDay', 'Ngày'],
              ] as const
            ).map(([view, label]) => (
              <button
                key={view}
                type="button"
                aria-pressed={calendarView === view}
                onClick={() => setView(view)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  calendarView === view
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-semibold text-slate-600">
            <span>Từ ngày</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal text-slate-800"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-600">
            <span>Đến ngày</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal text-slate-800"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-600">
            <span>Trạng thái</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as AppointmentStatus | '')
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm font-normal text-slate-800"
            >
              <option value="">Tất cả trạng thái</option>
              {CALENDAR_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setStatusFilter('');
                onSearchChange('');
              }}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw size={15} /> Xóa bộ lọc
            </button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-4">
            Ô tìm kiếm trên thanh quản trị hỗ trợ tên khách hàng hoặc số điện
            thoại.
          </p>
          {dateRangeMessage && (
            <p role="alert" className="text-sm text-red-600 sm:col-span-2 lg:col-span-4">
              {dateRangeMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 px-4 py-3">
          {CALENDAR_STATUSES.map((status) => (
            <span
              key={status}
              className="inline-flex items-center gap-1.5 text-xs text-slate-600"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: STATUS_COLORS[status].borderColor }}
              />
              {STATUS_LABELS[status]}
            </span>
          ))}
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-400">
            <Clock3 size={13} /> 30 phút / lịch
          </span>
        </div>

        <div className="relative min-h-[420px] overflow-x-auto p-2 sm:p-4">
          {appointmentsLoading && (
            <div className="absolute inset-0 z-10 flex items-start justify-center bg-white/70 pt-20">
              <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow">
                <LoaderCircle size={17} className="animate-spin" />
                Đang tải lịch hẹn...
              </div>
            </div>
          )}
          {appointmentsError ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-center">
              <AlertCircle size={28} className="text-red-500" />
              <p className="text-sm text-red-700">{appointmentsError}</p>
              <button
                type="button"
                onClick={refresh}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                Thử tải lại
              </button>
            </div>
          ) : invalidDateRange ? (
            <div className="flex min-h-[380px] items-center justify-center text-sm text-slate-500">
              {dateRangeMessage}
            </div>
          ) : (
            <>
              {!appointmentsLoading && effectiveRange && events.length === 0 && (
                <div className="mb-3 flex items-center justify-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                  <CalendarDays size={16} />
                  Không có lịch hẹn phù hợp trong khoảng thời gian này.
                </div>
              )}
              <FullCalendar
                ref={calendarRef}
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                headerToolbar={false}
                events={events}
                eventContent={eventContent}
                datesSet={handleDatesSet}
                dateClick={handleDateClick}
                select={handleSelect}
                eventClick={handleEventClick}
                selectable
                selectMirror
                selectAllow={(selection) =>
                  selection.allDay
                    ? getDateInVietnam(selection.start) >=
                      getDateInVietnam(new Date())
                    : selection.start.getTime() > Date.now()
                }
                dayMaxEvents={3}
                moreLinkClick="popover"
                nowIndicator
                slotMinTime="08:00:00"
                slotMaxTime="22:00:00"
                slotDuration="00:30:00"
                snapDuration="00:30:00"
                allDaySlot={false}
                timeZone="local"
                height="auto"
                expandRows
                eventDisplay="block"
                displayEventTime={false}
                eventTimeFormat={{
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }}
              />
            </>
          )}
        </div>
      </section>

      {editor && (
        <AppointmentFormDialog
          key={`${editor.mode}-${'appointment' in editor ? editor.appointment.id : `${editor.date}-${editor.time}`}`}
          mode={editor.mode}
          appointment={'appointment' in editor ? editor.appointment : undefined}
          initialDate={'date' in editor ? editor.date : undefined}
          initialTime={'time' in editor ? editor.time : undefined}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            refresh();
          }}
        />
      )}

      <AppointmentDetailDialog
        open={detailId !== null}
        appointment={detail}
        loading={detailLoading}
        onClose={() => {
          setDetailId(null);
          setDetail(null);
        }}
        onEdit={(mode) => {
          if (!detail) return;
          setEditor({ mode, appointment: detail });
          setDetailId(null);
          setDetail(null);
        }}
        onStatusChange={(status) => void handleStatusChange(status)}
        onDelete={() => detail && setConfirmAction({ type: 'delete', appointment: detail })}
      />

      <Dialog
        open={confirmAction !== null}
        onOpenChange={(open) => !open && !confirmLoading && setConfirmAction(null)}
      >
        {confirmAction && (
          <div>
            <DialogHeader>
              <DialogTitle>
                {confirmAction.type === 'cancel'
                  ? 'Xác nhận hủy lịch?'
                  : 'Lưu trữ lịch hẹn?'}
              </DialogTitle>
              <DialogDescription>
                {confirmAction.type === 'cancel'
                  ? `Lịch ${confirmAction.appointment.appointmentCode} sẽ chuyển sang trạng thái đã hủy và giải phóng khung giờ.`
                  : 'Lịch sẽ được ẩn khỏi calendar nhưng dữ liệu và lịch sử vẫn được giữ lại. Lịch đã hoàn thành không thể lưu trữ.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => void handleConfirmAction()}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {confirmLoading && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {confirmAction.type === 'cancel' ? 'Hủy lịch' : 'Lưu trữ'}
              </button>
            </DialogFooter>
          </div>
        )}
      </Dialog>
    </div>
  );
}
