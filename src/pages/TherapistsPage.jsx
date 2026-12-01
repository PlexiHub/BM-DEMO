import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarOff, Clock, Eye, Trash2 } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { useThemeStore } from '../store/useThemeStore.js';
import { getTherapistDayPlan } from '../lib/scheduling.js';
import { paginateItems, sortItems } from '../lib/collection.js';
import {
  CLINIC_WEEK_ORDER,
  cn,
  DAY_NAMES_SHORT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import {
  CollectionToolbar,
  DataPagination,
} from '../components/shared/DataControls.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.jsx';
import { Input, Label } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'Roster: All' },
  { value: 'available', label: 'Available Today' },
  { value: 'off', label: 'Off Today' },
];

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Sort: Name (A–Z)' },
  { value: 'exp_desc', label: 'Sort: Experience (High)' },
  { value: 'services_desc', label: 'Sort: Most Services' },
];

export default function TherapistsPage() {
  const {
    primaryDay,
    therapists,
    services,
    overrides,
    settings,
    updateTherapistSchedule,
    addTherapistOverride,
    removeTherapistOverride,
  } = useClinic();
  const { defaultView, defaultPageSize } = useThemeStore();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(defaultView || 'card');
  const [search, setSearch] = useState('');
  const [availFilter, setAvailFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize || 6);

  // Edit Weekly Schedule Modal
  const [editingTherapist, setEditingTherapist] = useState(null);
  const [workingDays, setWorkingDays] = useState([]);
  const [startHour, setStartHour] = useState('09:00');
  const [endHour, setEndHour] = useState('17:00');
  const [breakStart, setBreakStart] = useState('13:00');
  const [breakEnd, setBreakEnd] = useState('14:00');
  const [assignedServices, setAssignedServices] = useState([]);

  // Date Override Modal
  const [overrideTherapist, setOverrideTherapist] = useState(null);
  const [ovDate, setOvDate] = useState(primaryDay);
  const [ovType, setOvType] = useState('blocked_slot');
  const [ovStart, setOvStart] = useState('14:00');
  const [ovEnd, setOvEnd] = useState('15:30');
  const [ovReason, setOvReason] = useState('');

  useEffect(() => {
    setPage(1);
  }, [search, availFilter, serviceFilter, sortBy, pageSize]);

  const hasActiveFilters =
    availFilter !== 'all' ||
    serviceFilter !== 'all' ||
    sortBy !== 'name_asc' ||
    search.trim() !== '';

  const handleReset = () => {
    setSearch('');
    setAvailFilter('all');
    setServiceFilter('all');
    setSortBy('name_asc');
    setPage(1);
  };

  const processed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = therapists.filter((t) => {
      const plan = getTherapistDayPlan({
        therapist: t,
        dateStr: primaryDay,
        overrides,
        settings,
      });
      if (availFilter === 'available' && !plan.isWorking) return false;
      if (availFilter === 'off' && plan.isWorking) return false;
      if (serviceFilter !== 'all' && !t.serviceIds.includes(serviceFilter))
        return false;
      if (q) {
        const hay = `${t.name} ${t.specialization} ${t.credentials} ${t.room} ${t.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortItems(filtered, sortBy, {
      name_asc: { getValue: (t) => t.name, direction: 'asc' },
      exp_desc: {
        getValue: (t) => t.experienceYears,
        direction: 'desc',
        type: 'number',
      },
      services_desc: {
        getValue: (t) => t.serviceIds.length,
        direction: 'desc',
        type: 'number',
      },
    });
  }, [therapists, primaryDay, overrides, settings, availFilter, serviceFilter, search, sortBy]);

  const pagination = useMemo(
    () => paginateItems(processed, page, pageSize),
    [processed, page, pageSize]
  );

  const openScheduleEditor = (therapist) => {
    setEditingTherapist(therapist);
    setWorkingDays([...therapist.workingDays]);
    setStartHour(therapist.workingHours.start);
    setEndHour(therapist.workingHours.end);
    setBreakStart(therapist.breaks[0]?.start || '13:00');
    setBreakEnd(therapist.breaks[0]?.end || '14:00');
    setAssignedServices([...therapist.serviceIds]);
  };

  const toggleDay = (dayIdx) => {
    setWorkingDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx]
    );
  };

  const toggleService = (srvId) => {
    setAssignedServices((prev) =>
      prev.includes(srvId) ? prev.filter((s) => s !== srvId) : [...prev, srvId]
    );
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    if (!editingTherapist) return;
    updateTherapistSchedule(editingTherapist.id, {
      workingDays,
      workingHours: { start: startHour, end: endHour },
      breaks:
        breakStart && breakEnd && breakStart < breakEnd
          ? [{ start: breakStart, end: breakEnd, label: 'Daily Break' }]
          : [],
      serviceIds: assignedServices,
    });
    setEditingTherapist(null);
  };

  const openOverrideEditor = (therapist) => {
    setOverrideTherapist(therapist);
    setOvDate(primaryDay);
    setOvType('blocked_slot');
    setOvStart('15:00');
    setOvEnd('16:00');
    setOvReason('');
  };

  const handleAddOverride = (e) => {
    e.preventDefault();
    if (!overrideTherapist || !ovDate) return;
    addTherapistOverride({
      therapistId: overrideTherapist.id,
      date: ovDate,
      type: ovType,
      startTime: ovType === 'leave' ? undefined : ovStart,
      endTime: ovType === 'leave' ? undefined : ovEnd,
      reason:
        ovReason.trim() ||
        (ovType === 'leave'
          ? 'Approved Leave'
          : ovType === 'custom_hours'
          ? 'Adjusted Working Hours'
          : 'Blocked Clinical Slot'),
    });
    setOvReason('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Therapists & Staff"
        subtitle="Manage clinician profiles, weekly working hours, assigned services, and date-specific schedule overrides."
      />

      <CollectionToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search therapist, specialization, room, phone..."
        filters={[
          {
            id: 'availability',
            value: availFilter,
            onChange: setAvailFilter,
            options: AVAILABILITY_OPTIONS,
            ariaLabel: 'Filter by availability',
          },
          {
            id: 'service',
            value: serviceFilter,
            onChange: setServiceFilter,
            options: [
              { value: 'all', label: 'Service: All' },
              ...services.map((s) => ({ value: s.id, label: s.name })),
            ],
            ariaLabel: 'Filter by service',
          },
        ]}
        sortValue={sortBy}
        onSortChange={setSortBy}
        sortOptions={SORT_OPTIONS}
        hasActiveFilters={hasActiveFilters}
        onReset={handleReset}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {pagination.data.length === 0 ? (
        <div className="theme-card p-10 text-center">
          <p className="text-sm font-semibold text-[var(--theme-text)]">
            No therapists match your filters
          </p>
          {hasActiveFilters && (
            <Button
              variant="destructive"
              size="sm"
              className="mt-4"
              onClick={handleReset}
            >
              Reset Filters
            </Button>
          )}
        </div>
      ) : viewMode === 'card' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pagination.data.map((therapist) => {
            const todayPlan = getTherapistDayPlan({
              therapist,
              dateStr: primaryDay,
              overrides,
              settings,
            });
            const therapistServices = services.filter((s) =>
              therapist.serviceIds.includes(s.id)
            );
            const therapistOverrides = overrides.filter(
              (o) => o.therapistId === therapist.id
            );

            return (
              <article
                key={therapist.id}
                className="theme-card p-4 sm:p-5 flex flex-col justify-between space-y-4 transition-colors hover:border-[var(--theme-primary)]/60"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar
                        src={therapist.avatar}
                        name={therapist.name}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/therapists/${therapist.id}`}
                          className="text-base font-bold text-[var(--theme-primary)] hover:underline block truncate"
                        >
                          {therapist.name}
                        </Link>
                        <p className="text-xs font-semibold text-[var(--theme-text)] truncate">
                          {therapist.specialization} · {therapist.room}
                        </p>
                        <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 truncate">
                          {therapist.experienceYears} yrs exp · {therapist.phone}
                        </p>
                      </div>
                    </div>
                    <StatusText
                      status={todayPlan.isWorking ? 'Available' : 'Off Duty'}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--theme-border-soft)] pt-3 text-xs">
                    <div>
                      <p className="text-[var(--theme-text-muted)] font-medium">
                        Assigned Services
                      </p>
                      <p className="mt-0.5 text-[var(--theme-text)] font-semibold">
                        {therapistServices.map((s) => s.name).join(' · ') || 'None'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--theme-text-muted)] font-medium">
                        Working Days &amp; Hours
                      </p>
                      <p className="mt-0.5 text-[var(--theme-text)] font-semibold tabular-nums">
                        {formatTime12h(therapist.workingHours.start)} –{' '}
                        {formatTime12h(therapist.workingHours.end)}
                      </p>
                      <p className="text-[11px] text-[var(--theme-text-muted)]">
                        {CLINIC_WEEK_ORDER.filter((d) =>
                          therapist.workingDays.includes(d)
                        )
                          .map((d) => DAY_NAMES_SHORT[d])
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--theme-border-soft)] pt-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openOverrideEditor(therapist)}
                    >
                      <CalendarOff className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                      <span>Overrides ({therapistOverrides.length})</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openScheduleEditor(therapist)}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>Schedule</span>
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/therapists/${therapist.id}`)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="theme-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)] text-xs font-semibold text-[var(--theme-text)]">
                  <th className="px-4 py-3">Therapist</th>
                  <th className="px-4 py-3">Services</th>
                  <th className="px-4 py-3">Working Hours</th>
                  <th className="px-4 py-3">Today</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {pagination.data.map((therapist) => {
                  const todayPlan = getTherapistDayPlan({
                    therapist,
                    dateStr: primaryDay,
                    overrides,
                    settings,
                  });
                  const therapistServices = services.filter((s) =>
                    therapist.serviceIds.includes(s.id)
                  );
                  return (
                    <tr
                      key={therapist.id}
                      className="transition-colors hover:bg-[var(--theme-tint)]/55"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={therapist.avatar}
                            name={therapist.name}
                            size="sm"
                          />
                          <div>
                            <Link
                              to={`/therapists/${therapist.id}`}
                              className="font-bold text-[var(--theme-primary)] hover:underline"
                            >
                              {therapist.name}
                            </Link>
                            <p className="text-xs text-[var(--theme-text-muted)]">
                              {therapist.specialization}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text)]">
                        {therapistServices.map((s) => s.name).join(' · ')}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] tabular-nums whitespace-nowrap">
                        {formatTime12h(therapist.workingHours.start)} –{' '}
                        {formatTime12h(therapist.workingHours.end)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText
                          status={todayPlan.isWorking ? 'Available' : 'Off Duty'}
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openScheduleEditor(therapist)}
                          >
                            Edit Roster
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => navigate(`/therapists/${therapist.id}`)}
                          >
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DataPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      {/* Edit Weekly Schedule Dialog */}
      <Dialog
        open={Boolean(editingTherapist)}
        onOpenChange={(o) => !o && setEditingTherapist(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Working Schedule</DialogTitle>
            <DialogDescription>
              Update recurring weekly availability and services for{' '}
              {editingTherapist?.name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="space-y-2">
              <Label>Working Days (Bangladesh Clinic Week)</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {CLINIC_WEEK_ORDER.map((dayIdx) => {
                  const active = workingDays.includes(dayIdx);
                  return (
                    <button
                      key={dayIdx}
                      type="button"
                      onClick={() => toggleDay(dayIdx)}
                      className={cn(
                        'rounded-[var(--theme-radius)] border py-2 text-xs font-semibold transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white'
                          : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:border-[var(--theme-primary)]'
                      )}
                    >
                      {DAY_NAMES_SHORT[dayIdx]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-work-start">Shift Start</Label>
                <Input
                  id="edit-work-start"
                  type="time"
                  value={startHour}
                  onChange={(e) => setStartHour(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-work-end">Shift End</Label>
                <Input
                  id="edit-work-end"
                  type="time"
                  value={endHour}
                  onChange={(e) => setEndHour(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-break-start">Break Start</Label>
                <Input
                  id="edit-break-start"
                  type="time"
                  value={breakStart}
                  onChange={(e) => setBreakStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-break-end">Break End</Label>
                <Input
                  id="edit-break-end"
                  type="time"
                  value={breakEnd}
                  onChange={(e) => setBreakEnd(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assigned Therapy Services</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto rounded-[var(--theme-radius)] border border-[var(--theme-border)] p-3">
                {services.map((srv) => (
                  <label
                    key={srv.id}
                    className="flex items-center gap-2 text-xs text-[var(--theme-text)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={assignedServices.includes(srv.id)}
                      onChange={() => toggleService(srv.id)}
                      className="accent-[var(--theme-primary)]"
                    />
                    <span className="truncate">{srv.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setEditingTherapist(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Schedule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Date-Specific Overrides Dialog */}
      <Dialog
        open={Boolean(overrideTherapist)}
        onOpenChange={(o) => !o && setOverrideTherapist(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Date-Specific Schedule Overrides</DialogTitle>
            <DialogDescription>
              Add leave days, custom hours, or blocked slots for{' '}
              {overrideTherapist?.name}.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleAddOverride}
            className="space-y-3 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ov-date">Date</Label>
                <Input
                  id="ov-date"
                  type="date"
                  value={ovDate}
                  onChange={(e) => setOvDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Override Type</Label>
                <ThemedSelect
                  value={ovType}
                  onValueChange={setOvType}
                  ariaLabel="Override type"
                  options={[
                    { value: 'blocked_slot', label: 'Blocked Time Slot' },
                    { value: 'leave', label: 'Full Day Leave' },
                    { value: 'custom_hours', label: 'Custom Working Hours' },
                  ]}
                />
              </div>
            </div>

            {ovType !== 'leave' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ov-start">Start Time</Label>
                  <Input
                    id="ov-start"
                    type="time"
                    value={ovStart}
                    onChange={(e) => setOvStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ov-end">End Time</Label>
                  <Input
                    id="ov-end"
                    type="time"
                    value={ovEnd}
                    onChange={(e) => setOvEnd(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="ov-reason">Reason / Label</Label>
              <Input
                id="ov-reason"
                value={ovReason}
                onChange={(e) => setOvReason(e.target.value)}
                placeholder="e.g., Clinical Supervision, Seminar Leave"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm">
                Add Override
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            <Label>Existing Overrides</Label>
            {overrides.filter((o) => o.therapistId === overrideTherapist?.id)
              .length === 0 ? (
              <p className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] p-4 text-center text-xs text-[var(--theme-text-muted)]">
                No date-specific overrides scheduled.
              </p>
            ) : (
              <div className="divide-y divide-[var(--theme-border-soft)] rounded-[var(--theme-radius)] border border-[var(--theme-border)] max-h-48 overflow-y-auto">
                {overrides
                  .filter((o) => o.therapistId === overrideTherapist?.id)
                  .map((ov) => (
                    <div
                      key={ov.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[var(--theme-text)] tabular-nums">
                          {formatDisplayDate(ov.date)} ·{' '}
                          {ov.type === 'leave'
                            ? 'Full Day Leave'
                            : ov.type === 'custom_hours'
                            ? `Custom ${formatTime12h(ov.startTime)}–${formatTime12h(
                                ov.endTime
                              )}`
                            : `Blocked ${formatTime12h(ov.startTime)}–${formatTime12h(
                                ov.endTime
                              )}`}
                        </p>
                        <p className="text-[var(--theme-text-muted)]">{ov.reason}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => removeTherapistOverride(ov.id)}
                        aria-label={`Remove override on ${ov.date}`}
                        className="h-8 w-8 p-0 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
