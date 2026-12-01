import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Clock, Eye, Plus, Repeat, Trash2, User } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { useThemeStore } from '../store/useThemeStore.js';
import { paginateItems, sortItems } from '../lib/collection.js';
import {
  formatBDT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import {
  CollectionToolbar,
  DataPagination,
} from '../components/shared/DataControls.jsx';
import { StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';

const STATUS_OPTIONS = [
  { value: 'All', label: 'Status: All' },
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Rescheduled', label: 'Rescheduled' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const DATE_SCOPE_OPTIONS = [
  { value: 'all', label: 'Dates: All' },
  { value: 'today', label: 'Today Only' },
  { value: 'upcoming', label: 'Today & Upcoming' },
  { value: 'past', label: 'Past Sessions' },
];

const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Sort: Date (Newest)' },
  { value: 'date_asc', label: 'Sort: Date (Oldest)' },
  { value: 'fee_desc', label: 'Sort: Fee (High–Low)' },
  { value: 'fee_asc', label: 'Sort: Fee (Low–High)' },
  { value: 'child_asc', label: 'Sort: Child (A–Z)' },
];

export default function AppointmentsPage() {
  const {
    primaryDay,
    appointments,
    clients,
    therapists,
    services,
    openBookingDialog,
    deleteAppointment,
  } = useClinic();
  const { defaultView, defaultPageSize } = useThemeStore();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(defaultView || 'card');
  const [statusFilter, setStatusFilter] = useState('All');
  const [therapistFilter, setTherapistFilter] = useState('all');
  const [dateScope, setDateScope] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize || 6);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, therapistFilter, dateScope, sortBy, search, pageSize]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    therapistFilter !== 'all' ||
    dateScope !== 'all' ||
    sortBy !== 'date_desc' ||
    search.trim() !== '';

  const handleReset = () => {
    setStatusFilter('All');
    setTherapistFilter('all');
    setDateScope('all');
    setSortBy('date_desc');
    setSearch('');
    setPage(1);
  };

  const processed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = appointments.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (therapistFilter !== 'all' && a.therapistId !== therapistFilter)
        return false;
      if (dateScope === 'today' && a.date !== primaryDay) return false;
      if (dateScope === 'upcoming' && a.date < primaryDay) return false;
      if (dateScope === 'past' && a.date >= primaryDay) return false;

      if (q) {
        const client = clients.find((c) => c.id === a.clientId);
        const therapist = therapists.find((t) => t.id === a.therapistId);
        const service = services.find((s) => s.id === a.serviceId);
        const hay = `${client?.childName} ${client?.guardianName} ${client?.phone} ${therapist?.name} ${service?.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortItems(filtered, sortBy, {
      date_desc: {
        getValue: (a) => `${a.date}T${a.startTime}`,
        direction: 'desc',
      },
      date_asc: {
        getValue: (a) => `${a.date}T${a.startTime}`,
        direction: 'asc',
      },
      fee_desc: { getValue: (a) => a.feeBDT, direction: 'desc', type: 'number' },
      fee_asc: { getValue: (a) => a.feeBDT, direction: 'asc', type: 'number' },
      child_asc: {
        getValue: (a) => clients.find((c) => c.id === a.clientId)?.childName || '',
        direction: 'asc',
      },
    });
  }, [
    appointments,
    statusFilter,
    therapistFilter,
    dateScope,
    sortBy,
    search,
    primaryDay,
    clients,
    therapists,
    services,
  ]);

  const pagination = useMemo(
    () => paginateItems(processed, page, pageSize),
    [processed, page, pageSize]
  );

  const totalVisibleRevenue = useMemo(
    () =>
      processed
        .filter((a) => a.status !== 'Cancelled')
        .reduce((sum, a) => sum + Number(a.feeBDT || 0), 0),
    [processed]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Appointments"
        subtitle={`${processed.length} sessions · ${formatBDT(totalVisibleRevenue)} active value`}
        actions={
          <Button onClick={() => openBookingDialog()}>
            <Plus className="h-4 w-4" />
            <span>New Appointment</span>
          </Button>
        }
      />

      <CollectionToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search child, guardian, therapist, or service..."
        filters={[
          {
            id: 'status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: STATUS_OPTIONS,
            ariaLabel: 'Filter by status',
          },
          {
            id: 'dateScope',
            value: dateScope,
            onChange: setDateScope,
            options: DATE_SCOPE_OPTIONS,
            ariaLabel: 'Filter by date scope',
          },
          {
            id: 'therapist',
            value: therapistFilter,
            onChange: setTherapistFilter,
            options: [
              { value: 'all', label: 'Therapist: All' },
              ...therapists.map((t) => ({ value: t.id, label: t.name })),
            ],
            ariaLabel: 'Filter by therapist',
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
            No appointments match your current filters
          </p>
          <p className="mt-1 text-xs text-[var(--theme-text-muted)]">
            Reset the filters or book a new clinical session.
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
        /* Default Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pagination.data.map((appt) => {
            const client = clients.find((c) => c.id === appt.clientId);
            const therapist = therapists.find((t) => t.id === appt.therapistId);
            const service = services.find((s) => s.id === appt.serviceId);
            const isRecurring =
              appt.recurrence?.frequency && appt.recurrence.frequency !== 'none';

            return (
              <article
                key={appt.id}
                className="theme-card flex flex-col justify-between p-4 sm:p-5 space-y-4 transition-colors hover:border-[var(--theme-primary)]/60"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/appointments/${appt.id}`}
                        className="text-base font-bold text-[var(--theme-primary)] hover:underline block truncate"
                      >
                        {client?.childName || 'Unknown Child'}
                      </Link>
                      <p className="text-xs text-[var(--theme-text-muted)] truncate mt-0.5">
                        {service?.name}
                      </p>
                    </div>
                    <StatusText status={appt.status} />
                  </div>

                  <div className="space-y-1.5 border-t border-[var(--theme-border-soft)] pt-3 text-xs text-[var(--theme-text-muted)]">
                    <p className="flex items-center gap-2 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <span className="font-medium text-[var(--theme-text)]">
                        {formatDisplayDate(appt.date, { year: undefined })}
                      </span>
                      <span>·</span>
                      <Clock className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <span>
                        {formatTime12h(appt.startTime)} ({appt.durationMinutes}m)
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <Link
                        to={`/therapists/${therapist?.id}`}
                        className="hover:text-[var(--theme-primary)] hover:underline truncate"
                      >
                        {therapist?.name}
                      </Link>
                    </p>
                    {isRecurring && (
                      <p className="flex items-center gap-1.5 text-[var(--theme-primary)] font-medium">
                        <Repeat className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Recurring {appt.recurrence.frequency} ({appt.recurrence.index}/
                          {appt.recurrence.total})
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--theme-border-soft)] pt-3">
                  <span className="text-sm font-bold text-[var(--theme-text)] tabular-nums">
                    {formatBDT(appt.feeBDT)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/appointments/${appt.id}`)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      aria-label={`Delete appointment for ${client?.childName}`}
                      onClick={() => deleteAppointment(appt.id)}
                      className="px-2.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="theme-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)] text-xs font-semibold text-[var(--theme-text)]">
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Child</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Therapist</th>
                  <th className="px-4 py-3 text-right">Fee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {pagination.data.map((appt) => {
                  const client = clients.find((c) => c.id === appt.clientId);
                  const therapist = therapists.find((t) => t.id === appt.therapistId);
                  const service = services.find((s) => s.id === appt.serviceId);
                  return (
                    <tr
                      key={appt.id}
                      className="transition-colors hover:bg-[var(--theme-tint)]/55"
                    >
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <Link
                          to={`/appointments/${appt.id}`}
                          className="text-xs font-bold text-[var(--theme-primary)] hover:underline block"
                        >
                          {formatDisplayDate(appt.date, { year: undefined })}
                        </Link>
                        <span className="text-xs text-[var(--theme-text-muted)]">
                          {formatTime12h(appt.startTime)} · {appt.durationMinutes}m
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/clients/${client?.id}`}
                          className="text-sm font-semibold text-[var(--theme-text)] hover:text-[var(--theme-primary)] hover:underline"
                        >
                          {client?.childName}
                        </Link>
                        <p className="text-xs text-[var(--theme-text-muted)]">
                          {client?.guardianName}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[var(--theme-text)]">
                        {service?.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] whitespace-nowrap">
                        <Link
                          to={`/therapists/${therapist?.id}`}
                          className="hover:text-[var(--theme-primary)] hover:underline"
                        >
                          {therapist?.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-bold text-[var(--theme-text)] tabular-nums whitespace-nowrap">
                        {formatBDT(appt.feeBDT)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText status={appt.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/appointments/${appt.id}`)}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            aria-label={`Delete appointment for ${client?.childName}`}
                            onClick={() => deleteAppointment(appt.id)}
                            className="px-2.5"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
    </div>
  );
}
