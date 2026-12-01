import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { useThemeStore } from '../store/useThemeStore.js';
import { paginateItems, sortItems } from '../lib/collection.js';
import { formatBDT } from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import {
  CollectionToolbar,
  DataPagination,
} from '../components/shared/DataControls.jsx';
import { StatusText } from '../components/ui/avatar.jsx';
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
import { Switch } from '../components/ui/overlays.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Status: All' },
  { value: 'active', label: 'Active Only' },
  { value: 'inactive', label: 'Inactive Only' },
];

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Sort: Name (A–Z)' },
  { value: 'fee_desc', label: 'Sort: Fee (High–Low)' },
  { value: 'fee_asc', label: 'Sort: Fee (Low–High)' },
  { value: 'duration_desc', label: 'Sort: Duration (Longest)' },
];

export default function ServicesPage() {
  const { services, therapists, addService, updateService, deleteService } =
    useClinic();
  const { defaultView, defaultPageSize } = useThemeStore();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState(defaultView || 'card');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize || 6);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Communication',
    durationMinutes: '60',
    feeBDT: '2200',
    room: '',
    description: '',
  });

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter, sortBy, pageSize]);

  const categories = useMemo(
    () => Array.from(new Set(services.map((s) => s.category))),
    [services]
  );

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    sortBy !== 'name_asc' ||
    search.trim() !== '';

  const handleReset = () => {
    setSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setSortBy('name_asc');
    setPage(1);
  };

  const processed = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = services.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (statusFilter === 'active' && !s.active) return false;
      if (statusFilter === 'inactive' && s.active) return false;
      if (q) {
        const hay = `${s.name} ${s.code} ${s.category} ${s.room} ${s.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortItems(filtered, sortBy, {
      name_asc: { getValue: (s) => s.name, direction: 'asc' },
      fee_desc: { getValue: (s) => s.feeBDT, direction: 'desc', type: 'number' },
      fee_asc: { getValue: (s) => s.feeBDT, direction: 'asc', type: 'number' },
      duration_desc: {
        getValue: (s) => s.durationMinutes,
        direction: 'desc',
        type: 'number',
      },
    });
  }, [services, categoryFilter, statusFilter, search, sortBy]);

  const pagination = useMemo(
    () => paginateItems(processed, page, pageSize),
    [processed, page, pageSize]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      code: '',
      name: '',
      category: 'Communication',
      durationMinutes: '60',
      feeBDT: '2200',
      room: '',
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (srv) => {
    setEditingId(srv.id);
    setForm({
      code: srv.code,
      name: srv.name,
      category: srv.category,
      durationMinutes: String(srv.durationMinutes),
      feeBDT: String(srv.feeBDT),
      room: srv.room,
      description: srv.description,
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      code: form.code.trim() || `SRV-${form.durationMinutes}`,
      name: form.name.trim(),
      category: form.category.trim(),
      durationMinutes: Number(form.durationMinutes) || 60,
      feeBDT: Number(form.feeBDT) || 2000,
      room: form.room.trim() || 'Consultation Suite',
      description: form.description.trim(),
    };
    if (editingId) {
      updateService(editingId, payload);
    } else {
      addService(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Therapy Services"
        subtitle="Configure session durations, room assignments, and standard BDT fee schedule."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Add Service</span>
          </Button>
        }
      />

      <CollectionToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search service name, code, room..."
        filters={[
          {
            id: 'category',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: 'all', label: 'Category: All' },
              ...categories.map((cat) => ({ value: cat, label: cat })),
            ],
            ariaLabel: 'Filter by category',
          },
          {
            id: 'status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: STATUS_OPTIONS,
            ariaLabel: 'Filter by status',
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
            No services match your filters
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
          {pagination.data.map((srv) => {
            const count = therapists.filter((t) =>
              t.serviceIds.includes(srv.id)
            ).length;
            return (
              <article
                key={srv.id}
                className="theme-card flex flex-col justify-between p-4 sm:p-5 space-y-4 transition-colors hover:border-[var(--theme-primary)]/60"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/services/${srv.id}`}
                        className="text-base font-bold text-[var(--theme-primary)] hover:underline block truncate"
                      >
                        {srv.name}
                      </Link>
                      <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                        {srv.code} · {srv.category}
                      </p>
                    </div>
                    <StatusText status={srv.active ? 'Active' : 'Inactive'} />
                  </div>

                  <p className="text-xs text-[var(--theme-text-muted)] line-clamp-2 leading-relaxed">
                    {srv.description}
                  </p>

                  <div className="flex items-center justify-between border-t border-[var(--theme-border-soft)] pt-3 text-xs text-[var(--theme-text)]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                      {srv.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Users className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                      {count} therapists
                    </span>
                    <span className="text-sm font-bold tabular-nums">
                      {formatBDT(srv.feeBDT)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--theme-border-soft)] pt-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={srv.active}
                      onCheckedChange={(checked) =>
                        updateService(srv.id, { active: checked })
                      }
                      aria-label={`Toggle ${srv.name} active status`}
                    />
                    <span className="text-xs text-[var(--theme-text-muted)]">
                      {srv.active ? 'Enabled' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(srv)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/services/${srv.id}`)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      aria-label={`Delete ${srv.name}`}
                      onClick={() => deleteService(srv.id)}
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
        <div className="theme-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)] text-xs font-semibold text-[var(--theme-text)]">
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Therapists</th>
                  <th className="px-4 py-3 text-right">Fee (BDT)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-border-soft)]">
                {pagination.data.map((srv) => {
                  const count = therapists.filter((t) =>
                    t.serviceIds.includes(srv.id)
                  ).length;
                  return (
                    <tr
                      key={srv.id}
                      className="hover:bg-[var(--theme-tint)]/55 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/services/${srv.id}`}
                          className="font-bold text-[var(--theme-primary)] hover:underline"
                        >
                          {srv.name}
                        </Link>
                        <p className="text-xs text-[var(--theme-text-muted)]">
                          {srv.code} · {srv.room}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text)]">
                        {srv.category}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] tabular-nums whitespace-nowrap">
                        {srv.durationMinutes} min
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-muted)] tabular-nums whitespace-nowrap">
                        {count} assigned
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-bold text-[var(--theme-text)] tabular-nums whitespace-nowrap">
                        {formatBDT(srv.feeBDT)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText status={srv.active ? 'Active' : 'Inactive'} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/services/${srv.id}`)}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            aria-label={`Delete ${srv.name}`}
                            onClick={() => deleteService(srv.id)}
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

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? 'Edit Therapy Service' : 'Add Therapy Service'}
            </DialogTitle>
            <DialogDescription>
              Service durations and BDT fees are used automatically during appointment
              booking.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="srv-name">Service Name</Label>
                <Input
                  id="srv-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Play & Social Skills Group"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="srv-code">Code</Label>
                <Input
                  id="srv-code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g., PSG-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="srv-category">Category</Label>
                <Input
                  id="srv-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <ThemedSelect
                  value={form.durationMinutes}
                  onValueChange={(val) =>
                    setForm({ ...form, durationMinutes: val })
                  }
                  ariaLabel="Service duration"
                  options={[30, 45, 60, 90].map((m) => ({
                    value: String(m),
                    label: `${m} minutes`,
                  }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="srv-fee">Fee (BDT)</Label>
                <Input
                  id="srv-fee"
                  type="number"
                  min="500"
                  step="100"
                  value={form.feeBDT}
                  onChange={(e) => setForm({ ...form, feeBDT: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="srv-room">Default Room</Label>
              <Input
                id="srv-room"
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="e.g., Room 202 · Play Studio"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="srv-desc">Description</Label>
              <Textarea
                id="srv-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingId ? 'Save Changes' : 'Create Service'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
