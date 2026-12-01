import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDashboardMetrics,
  generateRecurringDates,
  getAvailableSlots,
  getTherapistDayPlan,
  hasAppointmentOverlap,
  intervalsOverlap,
  validateRecurringBooking,
} from './scheduling.js';

const mockTherapist = {
  id: 'th-1',
  name: 'Nazia Rahman',
  workingDays: [6, 0, 1, 2, 3, 4], // Sat–Thu (Friday = 5 off)
  workingHours: { start: '09:00', end: '17:00' },
  breaks: [{ start: '13:00', end: '14:00', label: 'Lunch Break' }],
};

const mockSettings = {
  slotIntervalMinutes: 30,
  bufferMinutes: 0,
  closedDays: [5], // Friday closed
  holidays: [{ id: 'hol-1', date: '2026-12-16', name: 'Victory Day' }],
};

test('intervalsOverlap detects partial, exact, and non-overlapping ranges', () => {
  assert.equal(intervalsOverlap(540, 600, 570, 630), true); // 09:00-10:00 vs 09:30-10:30
  assert.equal(intervalsOverlap(540, 600, 600, 660), false); // back-to-back allowed
  assert.equal(intervalsOverlap(540, 600, 540, 600), true);
  assert.equal(intervalsOverlap(600, 660, 540, 600), false);
});

test('getTherapistDayPlan blocks Fridays and clinic holidays unless overridden', () => {
  // 2026-12-04 is Friday
  const fridayPlan = getTherapistDayPlan({
    therapist: mockTherapist,
    dateStr: '2026-12-04',
    overrides: [],
    settings: mockSettings,
  });
  assert.equal(fridayPlan.isWorking, false);

  // 2026-12-16 is Victory Day holiday
  const holidayPlan = getTherapistDayPlan({
    therapist: mockTherapist,
    dateStr: '2026-12-16',
    overrides: [],
    settings: mockSettings,
  });
  assert.equal(holidayPlan.isWorking, false);
  assert.match(holidayPlan.reason, /Victory Day/);

  // 2026-12-01 is Tuesday (working day)
  const tuesdayPlan = getTherapistDayPlan({
    therapist: mockTherapist,
    dateStr: '2026-12-01',
    overrides: [],
    settings: mockSettings,
  });
  assert.equal(tuesdayPlan.isWorking, true);
  assert.equal(tuesdayPlan.workingHours.start, '09:00');
});

test('getAvailableSlots excludes breaks, blocked overrides, and overlapping appointments', () => {
  const appointments = [
    {
      id: 'apt-1',
      therapistId: 'th-1',
      date: '2026-12-01',
      startTime: '10:00',
      durationMinutes: 60,
      status: 'Scheduled',
    },
    {
      id: 'apt-cancelled',
      therapistId: 'th-1',
      date: '2026-12-01',
      startTime: '11:00',
      durationMinutes: 60,
      status: 'Cancelled',
    },
  ];

  const overrides = [
    {
      id: 'ov-1',
      therapistId: 'th-1',
      date: '2026-12-01',
      type: 'blocked_slot',
      startTime: '15:00',
      endTime: '16:00',
      reason: 'Case Review',
    },
  ];

  const slots = getAvailableSlots({
    therapist: mockTherapist,
    dateStr: '2026-12-01',
    durationMinutes: 60,
    appointments,
    overrides,
    settings: mockSettings,
  });

  const startTimes = slots.map((s) => s.startTime);

  // 09:00 fits before 10:00 appointment
  assert.equal(startTimes.includes('09:00'), true);
  // 09:30 would end at 10:30, overlapping 10:00 appointment
  assert.equal(startTimes.includes('09:30'), false);
  // 10:00 and 10:30 overlap 10:00-11:00 appointment
  assert.equal(startTimes.includes('10:00'), false);
  assert.equal(startTimes.includes('10:30'), false);
  // 11:00 was cancelled so it MUST be available again
  assert.equal(startTimes.includes('11:00'), true);
  // 12:30 overlaps 13:00-14:00 lunch break
  assert.equal(startTimes.includes('12:30'), false);
  assert.equal(startTimes.includes('13:00'), false);
  // 14:00 fits before 15:00 blocked slot
  assert.equal(startTimes.includes('14:00'), true);
  // 14:30 and 15:00 overlap 15:00-16:00 blocked slot
  assert.equal(startTimes.includes('14:30'), false);
  assert.equal(startTimes.includes('15:00'), false);
  // 16:00-17:00 fits at end of day
  assert.equal(startTimes.includes('16:00'), true);
});

test('hasAppointmentOverlap prevents double booking and respects excludeAppointmentId for rescheduling', () => {
  const appointments = [
    {
      id: 'apt-1',
      therapistId: 'th-1',
      date: '2026-12-01',
      startTime: '10:00',
      durationMinutes: 60,
      status: 'Scheduled',
    },
  ];

  assert.equal(
    hasAppointmentOverlap({
      therapistId: 'th-1',
      dateStr: '2026-12-01',
      startTime: '10:30',
      durationMinutes: 60,
      appointments,
    }),
    true
  );

  // When rescheduling apt-1 to 10:30, excluding apt-1 itself should succeed
  assert.equal(
    hasAppointmentOverlap({
      therapistId: 'th-1',
      dateStr: '2026-12-01',
      startTime: '10:30',
      durationMinutes: 60,
      appointments,
      excludeAppointmentId: 'apt-1',
    }),
    false
  );
});

test('validateRecurringBooking flags conflicts on future occurrences', () => {
  const dates = generateRecurringDates({
    startDateStr: '2026-12-01',
    frequency: 'weekly',
    occurrences: 3,
  });
  assert.deepEqual(dates, ['2026-12-01', '2026-12-08', '2026-12-15']);

  const validation = validateRecurringBooking({
    therapist: mockTherapist,
    startDateStr: '2026-12-01',
    startTime: '10:00',
    durationMinutes: 60,
    frequency: 'weekly',
    occurrences: 3,
    appointments: [
      {
        id: 'apt-conflict',
        therapistId: 'th-1',
        date: '2026-12-08',
        startTime: '10:00',
        durationMinutes: 60,
        status: 'Scheduled',
      },
    ],
    overrides: [],
    settings: mockSettings,
  });

  assert.equal(validation.allAvailable, false);
  assert.equal(validation.availableCount, 2);
  assert.equal(validation.conflictCount, 1);
  assert.equal(validation.dates[1].available, false);
});

test('calculateDashboardMetrics computes daily counts and BDT revenue accurately', () => {
  const metrics = calculateDashboardMetrics({
    todayStr: '2026-12-01',
    appointments: [
      { id: '1', date: '2026-12-01', status: 'Completed', feeBDT: 2200 },
      { id: '2', date: '2026-12-01', status: 'Scheduled', feeBDT: 2500 },
      { id: '3', date: '2026-12-01', status: 'Cancelled', feeBDT: 2000 },
      { id: '4', date: '2026-12-02', status: 'Scheduled', feeBDT: 3000 },
    ],
    clients: [
      { id: 'c1', status: 'Active' },
      { id: 'c2', status: 'Assessment' },
      { id: 'c3', status: 'Discharged' },
    ],
    therapists: [mockTherapist],
    overrides: [],
    settings: mockSettings,
  });

  assert.equal(metrics.todaysAppointmentsCount, 2);
  assert.equal(metrics.completedSessionsCount, 1);
  assert.equal(metrics.activeClientsCount, 2);
  assert.equal(metrics.availableTherapistsCount, 1);
  assert.equal(metrics.dailyRevenueBDT, 4700);
  assert.equal(metrics.collectedRevenueBDT, 2200);
});
