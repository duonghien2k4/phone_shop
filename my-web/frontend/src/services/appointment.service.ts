import { api } from '@/lib/api-client';

export interface AppointmentSlot {
  time: string;
  startAt: string;
  available: boolean;
  isPast: boolean;
  remainingCapacity: number;
}

export interface AvailableAppointmentSlots {
  date: string;
  locationName: string;
  locationAddress: string;
  slots: AppointmentSlot[];
}

export interface CreateAppointmentRequest {
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deviceModel: string;
  deviceCondition?: string;
  customerNote?: string;
}

export interface CreatedAppointment {
  id: number;
  appointmentCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deviceModel: string;
  deviceCondition: string | null;
  customerNote: string | null;
  status: 'PENDING';
  date: string;
  time: string;
  startAt: string;
  storeName: string;
  storeAddress: string;
  createdAt: string;
}

export interface CustomerAppointment {
  id: number;
  appointmentCode: string;
  customerName: string;
  deviceModel: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  storeName: string;
  storeAddress: string;
  startAt: string;
  endAt: string;
}

const APPOINTMENT_HISTORY_KEY = 'phoneshop_tradein_appointment_codes';
const APPOINTMENT_CODE_PATTERN = /^APT-\d{8}-[A-F0-9]{16}$/;

export function getRememberedAppointmentCodes(): string[] {
  const saved = window.localStorage.getItem(APPOINTMENT_HISTORY_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (code): code is string =>
        typeof code === 'string' && APPOINTMENT_CODE_PATTERN.test(code),
    )
  ) {
    throw new Error('Danh sách lịch hẹn đã lưu không đúng định dạng.');
  }
  return parsed;
}

export function rememberAppointmentCode(code: string): void {
  const codes = getRememberedAppointmentCodes();
  if (codes.includes(code)) return;
  window.localStorage.setItem(
    APPOINTMENT_HISTORY_KEY,
    JSON.stringify([...codes, code].slice(-50)),
  );
}

export const appointmentService = {
  getAvailableSlots: (date: string) =>
    api.get<AvailableAppointmentSlots>(
      `/appointments/available-slots?date=${encodeURIComponent(date)}`,
      { skipAuth: true },
    ),

  createAppointment: (data: CreateAppointmentRequest) =>
    api.post<CreatedAppointment>('/appointments', data, { skipAuth: true }),

  lookupCustomerAppointment: (appointmentCode: string) =>
    api.post<CustomerAppointment>(
      '/appointments/lookup',
      { appointmentCode },
      {
        skipAuth: true,
      },
    ),

  getMyAppointments: () =>
    api.get<CustomerAppointment[]>('/appointments/mine'),
};
