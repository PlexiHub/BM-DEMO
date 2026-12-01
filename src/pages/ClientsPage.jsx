import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Phone, Plus, Stethoscope, User } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { useThemeStore } from '../store/useThemeStore.js';
import { paginateItems, sortItems } from '../lib/collection.js';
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
import { Input, Label, Textarea } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

const STATUS_OPTIONS = [
  { value: 'All', label: 'Status: All' },
  { value: 'Active', label: 'Active' },
  { value: 'Assessment', label: 'In Assessment' },
  { value: 'On Hold', label: 'On Hold' },
  { value: 'Discharged', label: 'Discharged' },
];

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Sort: Name (A–Z)' },
  { value: 'name_desc', label: 'Sort: Name (Z–A)' },
  { value: 'age_asc', label: 'Sort: Age (Youngest)' },
  { value: 'enrolled_desc', label: 'Sort: Recently Enrolled' },
];

export default function ClientsPage() {
  const { clients, therapists, services, addClient } = useClinic();
  const { defaultView, defaultPageSize } = useThemeStore();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(defaultView || 'card');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [therapistFilter, setTherapistFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize || 6);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    childName: '',
    ageYears: '5',
    dob: '2021-05-10',
    gender: 'Male',
    guardianName: '',
    guardianRelation: 'Mother',
    phone: '+880 17',
    email: '',
    address: '',
    emergencyContact: '',
    primaryTherapistId: therapists[0]?.id || '',
    primaryServiceId: services[0]?.id || '',
    diagnosisFocus: '',
    clinicalSummary: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, serviceFilter, therapistFilter, sortBy, pageSize]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    serviceFilter !== 'all' ||
    therapistFilter !== 'all' ||
    sortBy !== 'name_asc' ||
    search.trim() !== '';

  const handleReset = () => {
    setSearch('');
    setStatusFilter('All');
    setServiceFilter('all');
    setTherapistFilter('all');
    setSortBy('name_asc');
    setPage(1);
  };

  const processed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = clients.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && c.primaryServiceId !== serviceFilter)
        return false;
      if (therapistFilter !== 'all' && c.primaryTherapistId !== therapistFilter)
        return false;
      if (q) {
        const therapist = therapists.find((t) => t.id === c.primaryTherapistId);
        const service = services.find((s) => s.id === c.primaryServiceId);
        const hay = `${c.childName} ${c.guardianName} ${c.phone} ${c.code} ${therapist?.name} ${service?.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortItems(filtered, sortBy, {
      name_asc: { getValue: (c) => c.childName, direction: 'asc' },
      name_desc: { getValue: (c) => c.childName, direction: 'desc' },
      age_asc: { getValue: (c) => c.ageYears, direction: 'asc', type: 'number' },
      enrolled_desc: { getValue: (c) => c.enrolledDate, direction: 'desc' },
    });
  }, [clients, therapists, services, search, statusFilter, serviceFilter, therapistFilter, sortBy]);

  const pagination = useMemo(
    () => paginateItems(processed, page, pageSize),
    [processed, page, pageSize]
  );

  const handleCreateClient = (e) => {
    e.preventDefault();
    if (!form.childName.trim() || !form.guardianName.trim() || !form.phone.trim()) {
      setFormError('Child name, guardian name, and phone number are required.');
      return;
    }
    const created = addClient({
      ...form,
      ageYears: Number(form.ageYears) || 5,
    });
    setAddOpen(false);
    setFormError('');
    setForm((prev) => ({
      ...prev,
      childName: '',
      guardianName: '',
      phone: '+880 17',
      email: '',
      address: '',
      emergencyContact: '',
      diagnosisFocus: '',
      clinicalSummary: '',
    }));
    navigate(`/clients/${created.id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clients / Children"
        subtitle={`${clients.length} enrolled children · ${
          clients.filter((c) => c.status === 'Active').length
        } active in therapy`}
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Enroll New Child</span>
          </Button>
        }
      />

      <CollectionToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search child, guardian, phone, or ID..."
        filters={[
          {
            id: 'status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: STATUS_OPTIONS,
            ariaLabel: 'Filter by client status',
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
            No matching children found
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pagination.data.map((client) => {
            const therapist = therapists.find(
              (t) => t.id === client.primaryTherapistId
            );
            const service = services.find((s) => s.id === client.primaryServiceId);

            return (
              <article
                key={client.id}
                className="theme-card flex flex-col justify-between p-4 sm:p-5 space-y-4 transition-colors hover:border-[var(--theme-primary)]/60"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={client.childName} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/clients/${client.id}`}
                          className="text-base font-bold text-[var(--theme-primary)] hover:underline block truncate"
                        >
                          {client.childName}
                        </Link>
                        <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                          {client.ageYears} yrs · {client.gender} · {client.code}
                        </p>
                      </div>
                    </div>
                    <StatusText status={client.status} />
                  </div>

                  <div className="space-y-1.5 border-t border-[var(--theme-border-soft)] pt-3 text-xs text-[var(--theme-text-muted)]">
                    <p className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <span className="truncate">
                        {client.guardianName} ({client.guardianRelation})
                      </span>
                    </p>
                    <p className="flex items-center gap-2 tabular-nums">
                      <Phone className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <span>{client.phone}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Stethoscope className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                      <span className="truncate">
                        {therapist?.name} · {service?.name}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-[var(--theme-border-soft)] pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/clients/${client.id}`)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Profile</span>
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
                  <th className="px-4 py-3">Child Name</th>
                  <th className="px-4 py-3">Guardian</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Therapist</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {pagination.data.map((client) => {
                  const therapist = therapists.find(
                    (t) => t.id === client.primaryTherapistId
                  );
                  const service = services.find(
                    (s) => s.id === client.primaryServiceId
                  );

                  return (
                    <tr
                      key={client.id}
                      className="transition-colors hover:bg-[var(--theme-tint)]/55"
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/clients/${client.id}`}
                          className="font-bold text-[var(--theme-primary)] hover:underline"
                        >
                          {client.childName}
                        </Link>
                        <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                          {client.ageYears} yrs · {client.code}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text)]">
                        {client.guardianName}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] tabular-nums whitespace-nowrap">
                        {client.phone}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] whitespace-nowrap">
                        <Link
                          to={`/therapists/${therapist?.id}`}
                          className="hover:text-[var(--theme-primary)] hover:underline"
                        >
                          {therapist?.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text)]">
                        {service?.name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText status={client.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/clients/${client.id}`)}
                        >
                          View Profile
                        </Button>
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

      {/* Enroll New Child Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Enroll New Child</DialogTitle>
            <DialogDescription>
              Register a child and guardian profile for therapy scheduling.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateClient} className="space-y-4">
            {formError && (
              <p className="rounded-[var(--theme-radius)] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="new-child-name">Child Full Name</Label>
                <Input
                  id="new-child-name"
                  value={form.childName}
                  onChange={(e) => setForm({ ...form, childName: e.target.value })}
                  placeholder="e.g., Zayan Siddiqui"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-child-age">Age (Years)</Label>
                <Input
                  id="new-child-age"
                  type="number"
                  min="1"
                  max="18"
                  value={form.ageYears}
                  onChange={(e) => setForm({ ...form, ageYears: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-guardian-name">Guardian Name</Label>
                <Input
                  id="new-guardian-name"
                  value={form.guardianName}
                  onChange={(e) =>
                    setForm({ ...form, guardianName: e.target.value })
                  }
                  placeholder="e.g., Farhana Siddiqui"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-guardian-phone">Guardian Phone (BD)</Label>
                <Input
                  id="new-guardian-phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+880 1711-000000"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Primary Therapy Service</Label>
                <ThemedSelect
                  value={form.primaryServiceId}
                  onValueChange={(val) =>
                    setForm({ ...form, primaryServiceId: val })
                  }
                  ariaLabel="Primary therapy service"
                  options={services.map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assigned Therapist</Label>
                <ThemedSelect
                  value={form.primaryTherapistId}
                  onValueChange={(val) =>
                    setForm({ ...form, primaryTherapistId: val })
                  }
                  ariaLabel="Assigned therapist"
                  options={therapists.map((t) => ({ value: t.id, label: t.name }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-address">Dhaka Residential Address</Label>
              <Input
                id="new-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="House, Road, Block, Area, Dhaka"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-focus">Therapy Focus / Intake Summary</Label>
              <Textarea
                id="new-focus"
                rows={2}
                value={form.diagnosisFocus}
                onChange={(e) =>
                  setForm({ ...form, diagnosisFocus: e.target.value })
                }
                placeholder="Primary developmental or therapeutic goals..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Client Profile</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
