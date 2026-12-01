import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { clinicRepository } from '../services/clinicRepository.js';
import {
  getAvailableSlots,
  hasAppointmentOverlap,
  validateRecurringBooking,
} from '../lib/scheduling.js';
import { formatBDT, formatTime12h } from '../lib/utils.js';

const ClinicContext = createContext(null);

export function ClinicProvider({ children }) {
  const [state, setState] = useState(() => clinicRepository.loadState());
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [bookingModal, setBookingModal] = useState({ open: false, prefill: null });
  const [detailAppointmentId, setDetailAppointmentId] = useState(null);
  const [toast, setToast] = useState(null);

  const logout = () => {
    setIsAuthenticated(false);
    setBookingModal({ open: false, prefill: null });
    setDetailAppointmentId(null);
  };

  const login = () => {
    setIsAuthenticated(true);
    showToast(`Signed in as ${state.currentUser.name}.`);
  };

  useEffect(() => {
    clinicRepository.saveState(state);
  }, [state]);

  const showToast = (message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  };

  const openBookingDialog = (prefill = null) => {
    setBookingModal({ open: true, prefill });
  };

  const closeBookingDialog = () => {
    setBookingModal({ open: false, prefill: null });
  };

  const openAppointmentDetail = (appointmentId) => {
    setDetailAppointmentId(appointmentId);
  };

  const closeAppointmentDetail = () => {
    setDetailAppointmentId(null);
  };

  const addActivity = (prevState, entry) => {
    const newItem = {
      id: `act-${Date.now()}`,
      timestamp: 'Just now',
      ...entry,
    };
    return [newItem, ...prevState.activities].slice(0, 20);
  };

  const bookAppointments = ({
    clientId,
    serviceId,
    therapistId,
    date,
    startTime,
    frequency = 'none',
    occurrences = 1,
    notes = '',
  }) => {
    const therapist = state.therapists.find((t) => t.id === therapistId);
    const service = state.services.find((s) => s.id === serviceId);
    const client = state.clients.find((c) => c.id === clientId);

    if (!therapist || !service || !client) {
      return { ok: false, error: 'Please select a valid child, service, and therapist.' };
    }

    const validation = validateRecurringBooking({
      therapist,
      startDateStr: date,
      startTime,
      durationMinutes: service.durationMinutes,
      frequency,
      occurrences,
      appointments: state.appointments,
      overrides: state.overrides,
      settings: state.settings,
    });

    const bookableDates = validation.dates.filter((d) => d.available);
    if (bookableDates.length === 0) {
      return {
        ok: false,
        error: 'The selected slot overlaps an existing session or unavailable window.',
      };
    }

    const seriesId = frequency !== 'none' ? `ser-${Date.now()}` : null;
    const created = bookableDates.map((item, index) => ({
      id: `apt-${Date.now()}-${index}`,
      clientId,
      therapistId,
      serviceId,
      date: item.dateStr,
      startTime,
      durationMinutes: service.durationMinutes,
      feeBDT: service.feeBDT,
      status: 'Scheduled',
      recurrence:
        frequency !== 'none'
          ? {
              frequency,
              seriesId,
              index: index + 1,
              total: bookableDates.length,
            }
          : { frequency: 'none' },
      notes: notes.trim(),
    }));

    setState((prev) => ({
      ...prev,
      appointments: [...prev.appointments, ...created],
      activities: addActivity(prev, {
        type: 'booked',
        title:
          created.length > 1
            ? `Booked ${created.length} recurring sessions for ${client.childName}`
            : `Appointment booked for ${client.childName}`,
        detail: `${service.name} · ${therapist.name} · ${formatTime12h(startTime)} · ${formatBDT(
          service.feeBDT
        )}`,
      }),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title:
            created.length > 1
              ? `${created.length} recurring sessions booked`
              : `New booking: ${client.childName}`,
          description: `${service.name} with ${therapist.name} at ${formatTime12h(startTime)}.`,
          time: 'Just now',
          read: false,
          link: '/calendar',
        },
        ...prev.notifications,
      ].slice(0, 15),
    }));

    showToast(
      created.length > 1
        ? `Booked ${created.length} recurring sessions for ${client.childName}.`
        : `Booked ${service.name} for ${client.childName} at ${formatTime12h(startTime)}.`
    );

    return { ok: true, created, skippedConflicts: validation.conflictCount };
  };

  const rescheduleAppointment = ({ appointmentId, newDate, newStartTime, newTherapistId }) => {
    const existing = state.appointments.find((a) => a.id === appointmentId);
    if (!existing) return { ok: false, error: 'Appointment not found.' };

    const targetTherapistId = newTherapistId || existing.therapistId;
    const therapist = state.therapists.find((t) => t.id === targetTherapistId);
    const client = state.clients.find((c) => c.id === existing.clientId);

    const openSlots = getAvailableSlots({
      therapist,
      dateStr: newDate,
      durationMinutes: existing.durationMinutes,
      appointments: state.appointments,
      overrides: state.overrides,
      settings: state.settings,
      excludeAppointmentId: appointmentId,
    });

    const isOpen = openSlots.some((s) => s.startTime === newStartTime);
    const overlaps = hasAppointmentOverlap({
      therapistId: targetTherapistId,
      dateStr: newDate,
      startTime: newStartTime,
      durationMinutes: existing.durationMinutes,
      appointments: state.appointments,
      excludeAppointmentId: appointmentId,
      bufferMinutes: state.settings.bufferMinutes || 0,
    });

    if (!isOpen || overlaps) {
      return { ok: false, error: 'Selected slot is unavailable or overlaps another session.' };
    }

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              date: newDate,
              startTime: newStartTime,
              therapistId: targetTherapistId,
              status: 'Rescheduled',
            }
          : a
      ),
      activities: addActivity(prev, {
        type: 'rescheduled',
        title: `Rescheduled session for ${client?.childName || 'Client'}`,
        detail: `Moved to ${newDate} at ${formatTime12h(newStartTime)} with ${therapist?.name}`,
      }),
    }));

    showToast(`Rescheduled ${client?.childName}'s session to ${formatTime12h(newStartTime)}.`);
    return { ok: true };
  };

  const cancelAppointment = ({ appointmentId, cancelSeries = false, reason = '' }) => {
    const existing = state.appointments.find((a) => a.id === appointmentId);
    if (!existing) return;
    const client = state.clients.find((c) => c.id === existing.clientId);
    const seriesId = existing.recurrence?.seriesId;

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => {
        const shouldCancel =
          a.id === appointmentId ||
          (cancelSeries &&
            seriesId &&
            a.recurrence?.seriesId === seriesId &&
            a.date >= existing.date &&
            a.status !== 'Completed');
        if (!shouldCancel) return a;
        return {
          ...a,
          status: 'Cancelled',
          cancelReason: reason.trim() || 'Cancelled by clinic admin',
        };
      }),
      activities: addActivity(prev, {
        type: 'cancelled',
        title: cancelSeries
          ? `Cancelled recurring series for ${client?.childName}`
          : `Cancelled session for ${client?.childName}`,
        detail: reason.trim() || `Session on ${existing.date} at ${formatTime12h(existing.startTime)}`,
      }),
    }));

    showToast(
      cancelSeries
        ? `Cancelled remaining recurring sessions for ${client?.childName}.`
        : `Cancelled ${client?.childName}'s appointment.`
    );
  };

  const completeAppointment = (appointmentId, sessionNote) => {
    const existing = state.appointments.find((a) => a.id === appointmentId);
    if (!existing) return;
    const client = state.clients.find((c) => c.id === existing.clientId);
    const service = state.services.find((s) => s.id === existing.serviceId);

    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              status: 'Completed',
              notes: sessionNote !== undefined ? sessionNote : a.notes,
            }
          : a
      ),
      activities: addActivity(prev, {
        type: 'completed',
        title: `Completed session for ${client?.childName}`,
        detail: `${service?.name} · ${formatBDT(existing.feeBDT)}`,
      }),
    }));

    showToast(`Marked ${client?.childName}'s session as completed.`);
  };

  const addClient = (clientData) => {
    const nextNum = state.clients.length + 53;
    const newClient = {
      id: `cl-${Date.now()}`,
      code: `BM-2026-0${nextNum}`,
      enrolledDate: state.today,
      status: 'Active',
      ...clientData,
    };
    setState((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
      activities: addActivity(prev, {
        type: 'client',
        title: `Enrolled new client: ${newClient.childName}`,
        detail: `Guardian: ${newClient.guardianName} · ${newClient.phone}`,
      }),
    }));
    showToast(`Added ${newClient.childName} to client directory.`);
    return newClient;
  };

  const updateClientStatus = (clientId, status) => {
    const client = state.clients.find((c) => c.id === clientId);
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === clientId ? { ...c, status } : c)),
      activities: addActivity(prev, {
        type: 'client',
        title: `Updated status for ${client?.childName}`,
        detail: `Status changed to ${status}`,
      }),
    }));
    showToast(`Updated ${client?.childName}'s status to ${status}.`);
  };

  const updateTherapistSchedule = (therapistId, updates) => {
    const therapist = state.therapists.find((t) => t.id === therapistId);
    setState((prev) => ({
      ...prev,
      therapists: prev.therapists.map((t) =>
        t.id === therapistId ? { ...t, ...updates } : t
      ),
      activities: addActivity(prev, {
        type: 'schedule',
        title: `Updated weekly roster for ${therapist?.name}`,
        detail: `Working hours ${updates.workingHours?.start}–${updates.workingHours?.end}`,
      }),
    }));
    showToast(`Updated working schedule for ${therapist?.name}.`);
  };

  const addTherapistOverride = (overrideData) => {
    const therapist = state.therapists.find((t) => t.id === overrideData.therapistId);
    const created = {
      id: `ov-${Date.now()}`,
      ...overrideData,
    };
    setState((prev) => ({
      ...prev,
      overrides: [created, ...prev.overrides],
      activities: addActivity(prev, {
        type: 'override',
        title: `Added schedule override for ${therapist?.name}`,
        detail: `${overrideData.date} · ${overrideData.reason || overrideData.type}`,
      }),
    }));
    showToast(`Saved date override for ${therapist?.name}.`);
  };

  const removeTherapistOverride = (overrideId) => {
    setState((prev) => ({
      ...prev,
      overrides: prev.overrides.filter((o) => o.id !== overrideId),
    }));
    showToast('Removed schedule override.');
  };

  const addService = (serviceData) => {
    const created = {
      id: `srv-${Date.now()}`,
      active: true,
      ...serviceData,
    };
    setState((prev) => ({
      ...prev,
      services: [...prev.services, created],
      activities: addActivity(prev, {
        type: 'service',
        title: `Added therapy service: ${created.name}`,
        detail: `${created.durationMinutes} min · ${formatBDT(created.feeBDT)}`,
      }),
    }));
    showToast(`Added ${created.name} to clinic services.`);
  };

  const updateService = (serviceId, updates) => {
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === serviceId ? { ...s, ...updates } : s)),
    }));
    showToast('Updated service configuration.');
  };

  const deleteService = (serviceId) => {
    const srv = state.services.find((s) => s.id === serviceId);
    setState((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== serviceId),
      activities: addActivity(prev, {
        type: 'service',
        title: `Removed service: ${srv?.name || 'Service'}`,
        detail: 'Removed from active catalog',
      }),
    }));
    showToast(`Deleted ${srv?.name || 'service'}.`);
  };

  const deleteAppointment = (appointmentId) => {
    const existing = state.appointments.find((a) => a.id === appointmentId);
    const client = state.clients.find((c) => c.id === existing?.clientId);
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== appointmentId),
      activities: addActivity(prev, {
        type: 'cancelled',
        title: `Deleted appointment record for ${client?.childName || 'Client'}`,
        detail: existing ? `${existing.date} · ${formatTime12h(existing.startTime)}` : 'Removed',
      }),
    }));
    showToast('Appointment deleted.');
  };

  const updateScheduleSettings = (updates) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
      activities: addActivity(prev, {
        type: 'schedule',
        title: 'Updated clinic schedule settings',
        detail: `Operating hours ${updates.operatingHours?.start || prev.settings.operatingHours.start}–${
          updates.operatingHours?.end || prev.settings.operatingHours.end
        }`,
      }),
    }));
    showToast('Clinic schedule settings saved.');
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    const fresh = clinicRepository.resetState();
    setState(fresh);
    showToast('Demo clinic data restored to initial state.');
  };

  const value = useMemo(
    () => ({
      ...state,
      isAuthenticated,
      login,
      logout,
      bookingModal,
      openBookingDialog,
      closeBookingDialog,
      detailAppointmentId,
      openAppointmentDetail,
      closeAppointmentDetail,
      toast,
      showToast,
      bookAppointments,
      rescheduleAppointment,
      cancelAppointment,
      deleteAppointment,
      completeAppointment,
      addClient,
      updateClientStatus,
      updateTherapistSchedule,
      addTherapistOverride,
      removeTherapistOverride,
      addService,
      updateService,
      deleteService,
      updateScheduleSettings,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [state, isAuthenticated, bookingModal, detailAppointmentId, toast]
  );

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
