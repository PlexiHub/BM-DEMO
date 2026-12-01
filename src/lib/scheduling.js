import {
  addDays,
  getDayOfWeekIndex,
  minutesToTime,
  parseTimeToMinutes,
} from './utils.js';

export function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

export function getTherapistDayPlan({ therapist, dateStr, overrides = [], settings = {} }) {
  if (!therapist) {
    return {
      isWorking: false,
      reason: 'No therapist selected',
      workingHours: null,
      breaks: [],
      blockedRanges: [],
    };
  }

  const holiday = (settings.holidays || []).find((h) => h.date === dateStr);
  if (holiday) {
    return {
      isWorking: false,
      reason: `Clinic Holiday: ${holiday.name}`,
      workingHours: null,
      breaks: [],
      blockedRanges: [],
    };
  }

  const dayOverrides = overrides.filter(
    (o) => o.therapistId === therapist.id && o.date === dateStr
  );

  const leaveOverride = dayOverrides.find((o) => o.type === 'leave');
  if (leaveOverride) {
    return {
      isWorking: false,
      reason: leaveOverride.reason || 'Approved Leave',
      workingHours: null,
      breaks: [],
      blockedRanges: [],
    };
  }

  const customHoursOverride = dayOverrides.find((o) => o.type === 'custom_hours');
  const blockedRanges = dayOverrides
    .filter((o) => o.type === 'blocked_slot')
    .map((o) => ({
      id: o.id,
      start: o.startTime,
      end: o.endTime,
      reason: o.reason || 'Blocked Time',
    }));

  const dayIdx = getDayOfWeekIndex(dateStr);
  const clinicClosedDays = settings.closedDays ?? [5]; // Friday default in Bangladesh

  if (!customHoursOverride) {
    if (clinicClosedDays.includes(dayIdx)) {
      return {
        isWorking: false,
        reason: 'Clinic Closed',
        workingHours: null,
        breaks: [],
        blockedRanges: [],
      };
    }

    if (!(therapist.workingDays || []).includes(dayIdx)) {
      return {
        isWorking: false,
        reason: 'Weekly Day Off',
        workingHours: null,
        breaks: [],
        blockedRanges: [],
      };
    }
  }

  const workingHours = customHoursOverride
    ? { start: customHoursOverride.startTime, end: customHoursOverride.endTime }
    : { ...therapist.workingHours };

  const workStartMin = parseTimeToMinutes(workingHours.start);
  const workEndMin = parseTimeToMinutes(workingHours.end);

  const breaks = (therapist.breaks || []).filter((b) => {
    const bStart = parseTimeToMinutes(b.start);
    const bEnd = parseTimeToMinutes(b.end);
    return bStart >= workStartMin && bEnd <= workEndMin;
  });

  return {
    isWorking: true,
    reason: customHoursOverride ? customHoursOverride.reason || 'Custom Hours' : null,
    isCustomHours: Boolean(customHoursOverride),
    workingHours,
    breaks,
    blockedRanges,
  };
}

export function hasAppointmentOverlap({
  therapistId,
  dateStr,
  startTime,
  durationMinutes,
  appointments = [],
  excludeAppointmentId = null,
  bufferMinutes = 0,
}) {
  const reqStart = parseTimeToMinutes(startTime);
  const reqEnd = reqStart + durationMinutes;

  return appointments.some((appt) => {
    if (appt.status === 'Cancelled') return false;
    if (excludeAppointmentId && appt.id === excludeAppointmentId) return false;
    if (appt.therapistId !== therapistId || appt.date !== dateStr) return false;

    const apptStart = parseTimeToMinutes(appt.startTime);
    const apptEnd = apptStart + Number(appt.durationMinutes || 60);

    return (
      reqStart < apptEnd + bufferMinutes &&
      apptStart < reqEnd + bufferMinutes
    );
  });
}

export function getAvailableSlots({
  therapist,
  dateStr,
  durationMinutes = 60,
  appointments = [],
  overrides = [],
  settings = {},
  excludeAppointmentId = null,
}) {
  const plan = getTherapistDayPlan({ therapist, dateStr, overrides, settings });
  if (!plan.isWorking || !plan.workingHours) return [];

  const step = Number(settings.slotIntervalMinutes || 30);
  const buffer = Number(settings.bufferMinutes || 0);
  const workStart = parseTimeToMinutes(plan.workingHours.start);
  const workEnd = parseTimeToMinutes(plan.workingHours.end);

  const slots = [];
  for (let t = workStart; t + durationMinutes <= workEnd; t += step) {
    const end = t + durationMinutes;

    const hitsBreak = plan.breaks.some((b) =>
      intervalsOverlap(t, end, parseTimeToMinutes(b.start), parseTimeToMinutes(b.end))
    );
    if (hitsBreak) continue;

    const hitsBlock = plan.blockedRanges.some((b) =>
      intervalsOverlap(t, end, parseTimeToMinutes(b.start), parseTimeToMinutes(b.end))
    );
    if (hitsBlock) continue;

    const startTime = minutesToTime(t);
    const hitsAppointment = hasAppointmentOverlap({
      therapistId: therapist.id,
      dateStr,
      startTime,
      durationMinutes,
      appointments,
      excludeAppointmentId,
      bufferMinutes: buffer,
    });
    if (hitsAppointment) continue;

    slots.push({
      startTime,
      endTime: minutesToTime(end),
    });
  }

  return slots;
}

export function generateRecurringDates({ startDateStr, frequency = 'none', occurrences = 1 }) {
  if (frequency === 'none' || occurrences <= 1) {
    return [startDateStr];
  }
  const intervalDays = frequency === 'biweekly' ? 14 : 7;
  const count = Math.min(Math.max(Number(occurrences) || 1, 1), 12);
  return Array.from({ length: count }, (_, idx) => addDays(startDateStr, idx * intervalDays));
}

export function validateRecurringBooking({
  therapist,
  startDateStr,
  startTime,
  durationMinutes,
  frequency = 'none',
  occurrences = 1,
  appointments = [],
  overrides = [],
  settings = {},
}) {
  const dates = generateRecurringDates({ startDateStr, frequency, occurrences });

  const results = dates.map((dateStr) => {
    const plan = getTherapistDayPlan({ therapist, dateStr, overrides, settings });
    if (!plan.isWorking) {
      return {
        dateStr,
        available: false,
        conflictReason: plan.reason || 'Therapist unavailable',
      };
    }

    const availableSlots = getAvailableSlots({
      therapist,
      dateStr,
      durationMinutes,
      appointments,
      overrides,
      settings,
    });

    const isSlotOpen = availableSlots.some((s) => s.startTime === startTime);
    if (!isSlotOpen) {
      return {
        dateStr,
        available: false,
        conflictReason: 'Slot overlaps an existing session, break, or blocked time',
      };
    }

    return {
      dateStr,
      available: true,
      conflictReason: null,
    };
  });

  const availableCount = results.filter((r) => r.available).length;
  return {
    dates: results,
    allAvailable: availableCount === results.length,
    availableCount,
    conflictCount: results.length - availableCount,
  };
}

export function getCalendarCellState({
  therapist,
  dateStr,
  slotTime,
  slotStepMinutes = 30,
  appointments = [],
  overrides = [],
  settings = {},
}) {
  const plan = getTherapistDayPlan({ therapist, dateStr, overrides, settings });
  const cellStart = parseTimeToMinutes(slotTime);
  const cellEnd = cellStart + slotStepMinutes;

  if (!plan.isWorking || !plan.workingHours) {
    return { type: 'off', label: plan.reason || 'Off Duty' };
  }

  const workStart = parseTimeToMinutes(plan.workingHours.start);
  const workEnd = parseTimeToMinutes(plan.workingHours.end);
  if (cellStart < workStart || cellEnd > workEnd) {
    return { type: 'outside_hours', label: 'Outside Hours' };
  }

  const appointment = appointments.find((a) => {
    if (a.status === 'Cancelled') return false;
    if (a.therapistId !== therapist.id || a.date !== dateStr) return false;
    const aStart = parseTimeToMinutes(a.startTime);
    const aEnd = aStart + Number(a.durationMinutes || 60);
    return intervalsOverlap(cellStart, cellEnd, aStart, aEnd);
  });

  if (appointment) {
    const isStart = parseTimeToMinutes(appointment.startTime) === cellStart;
    return {
      type: 'booked',
      isStart,
      spanSlots: Math.max(1, Math.ceil((appointment.durationMinutes || 60) / slotStepMinutes)),
      appointment,
    };
  }

  const blocked = plan.blockedRanges.find((b) =>
    intervalsOverlap(cellStart, cellEnd, parseTimeToMinutes(b.start), parseTimeToMinutes(b.end))
  );
  if (blocked) {
    const isStart = parseTimeToMinutes(blocked.start) === cellStart;
    const span = Math.max(
      1,
      Math.ceil((parseTimeToMinutes(blocked.end) - parseTimeToMinutes(blocked.start)) / slotStepMinutes)
    );
    return { type: 'blocked', isStart, spanSlots: span, label: blocked.reason, block: blocked };
  }

  const brk = plan.breaks.find((b) =>
    intervalsOverlap(cellStart, cellEnd, parseTimeToMinutes(b.start), parseTimeToMinutes(b.end))
  );
  if (brk) {
    const isStart = parseTimeToMinutes(brk.start) === cellStart;
    const span = Math.max(
      1,
      Math.ceil((parseTimeToMinutes(brk.end) - parseTimeToMinutes(brk.start)) / slotStepMinutes)
    );
    return { type: 'break', isStart, spanSlots: span, label: brk.label || 'Break' };
  }

  return { type: 'available', label: 'Available' };
}

export function calculateDashboardMetrics({
  todayStr,
  appointments = [],
  clients = [],
  therapists = [],
  overrides = [],
  settings = {},
}) {
  const todaysNonCancelled = appointments.filter(
    (a) => a.date === todayStr && a.status !== 'Cancelled'
  );
  const completedToday = todaysNonCancelled.filter((a) => a.status === 'Completed');
  const activeClients = clients.filter(
    (c) => c.status === 'Active' || c.status === 'Assessment'
  );

  const availableTherapists = therapists.filter((t) => {
    const plan = getTherapistDayPlan({ therapist: t, dateStr: todayStr, overrides, settings });
    return plan.isWorking;
  });

  const dailyRevenueBDT = todaysNonCancelled.reduce(
    (sum, a) => sum + Number(a.feeBDT || 0),
    0
  );
  const collectedRevenueBDT = completedToday.reduce(
    (sum, a) => sum + Number(a.feeBDT || 0),
    0
  );

  return {
    todaysAppointmentsCount: todaysNonCancelled.length,
    scheduledRemainingCount: todaysNonCancelled.length - completedToday.length,
    completedSessionsCount: completedToday.length,
    activeClientsCount: activeClients.length,
    totalClientsCount: clients.length,
    availableTherapistsCount: availableTherapists.length,
    totalTherapistsCount: therapists.length,
    dailyRevenueBDT,
    collectedRevenueBDT,
  };
}
