'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Headphones,
  Lock,
  MessageSquare,
  PlusCircle,
  RefreshCcw,
  Send,
  ShieldAlert,
  TicketCheck,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  Label,
  RoleShell,
  StatCard,
  useToast,
  type NavItem,
} from '@yatri/ui';
import { formatInrFromPaise } from '@yatri/utils/currency';
import { apiRequest } from '@/lib/api-client';
import { useYatriTheme } from '@/components/ThemeProvider';

type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
type TicketStatus =
  'OPEN' | 'IN_PROGRESS' | 'WAITING_ON_USER' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
type TicketCategory =
  | 'RIDE_DISPUTE'
  | 'LOST_ITEM'
  | 'REFUND_REQUEST'
  | 'PASSENGER_COMPLAINT'
  | 'DRIVER_COMPLAINT'
  | 'SAFETY_ESCALATION'
  | 'PARCEL_ISSUE'
  | 'ACCOUNT_SUPPORT';

interface SupportMessageEntry {
  id: string;
  ticketId: string;
  authorId: string;
  authorRole: string;
  body: string;
  isInternalNote: boolean;
  createdAtIso: string;
}

interface SupportTicketItem {
  id: string;
  requesterId: string;
  requesterEmailMasked: string;
  rideId: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  description: string;
  assignedAgentId: string | null;
  escalatedToSafety: boolean;
  messages: SupportMessageEntry[];
  createdAtIso: string;
  updatedAtIso: string;
  resolvedAtIso: string | null;
}

interface RefundQueueItem {
  id: string;
  paymentId: string;
  amountPaise: number;
  reason: string;
  status: 'PENDING' | 'PROCESSED';
  createdAtIso: string;
}

const INITIAL_DEMO_TICKETS: SupportTicketItem[] = [
  {
    id: 'tkt_demo_001',
    requesterId: 'usr_p_01',
    requesterEmailMasked: 'a***@yatri.in',
    rideId: 'ride_blr_8491',
    category: 'LOST_ITEM',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    subject: 'Left laptop backpack in YATRI EV cab',
    description: 'Dropped at Indiranagar 100ft Rd around 19:20 IST. Black sleeve inside rear boot.',
    assignedAgentId: 'agent_meera',
    escalatedToSafety: false,
    messages: [
      {
        id: 'msg_01',
        ticketId: 'tkt_demo_001',
        authorId: 'agent_meera',
        authorRole: 'SUPPORT_AGENT',
        body: 'Called Captain Vikram via masked relay; bag located on rear seat.',
        isInternalNote: true,
        createdAtIso: '2026-12-16T05:30:00.000Z',
      },
      {
        id: 'msg_02',
        ticketId: 'tkt_demo_001',
        authorId: 'agent_meera',
        authorRole: 'SUPPORT_AGENT',
        body: 'We confirmed with your Captain that your backpack is safe. Coordinating drop-off hub.',
        isInternalNote: false,
        createdAtIso: '2026-12-16T05:32:00.000Z',
      },
    ],
    createdAtIso: '2026-12-16T05:10:00.000Z',
    updatedAtIso: '2026-12-16T05:32:00.000Z',
    resolvedAtIso: null,
  },
  {
    id: 'tkt_demo_002',
    requesterId: 'usr_p_02',
    requesterEmailMasked: 'r***@gmail.com',
    rideId: 'ride_del_3912',
    category: 'REFUND_REQUEST',
    priority: 'MEDIUM',
    status: 'OPEN',
    subject: 'Toll overcharge dispute on Airport Express route',
    description: 'Charged ₹145 extra over FareLock quote; no FastTag toll crossing occurred.',
    assignedAgentId: null,
    escalatedToSafety: false,
    messages: [],
    createdAtIso: '2026-12-16T06:00:00.000Z',
    updatedAtIso: '2026-12-16T06:00:00.000Z',
    resolvedAtIso: null,
  },
  {
    id: 'tkt_demo_003',
    requesterId: 'usr_p_03',
    requesterEmailMasked: 'k***@yatri.in',
    rideId: 'ride_mum_2041',
    category: 'SAFETY_ESCALATION',
    priority: 'URGENT',
    status: 'ESCALATED',
    subject: 'Route deviation alert triggered on late-night BKC trip',
    description:
      'NightGuard detected 450m corridor detour near Bandra flyover. Passenger requested callback.',
    assignedAgentId: 'agent_meera',
    escalatedToSafety: true,
    messages: [
      {
        id: 'msg_03',
        ticketId: 'tkt_demo_003',
        authorId: 'agent_meera',
        authorRole: 'SUPPORT_AGENT',
        body: 'Simulated YATRI Shield telemetry shows flyover construction diversion; verifying with passenger.',
        isInternalNote: true,
        createdAtIso: '2026-12-16T06:15:00.000Z',
      },
    ],
    createdAtIso: '2026-12-16T06:12:00.000Z',
    updatedAtIso: '2026-12-16T06:15:00.000Z',
    resolvedAtIso: null,
  },
];

const INITIAL_DEMO_REFUNDS: RefundQueueItem[] = [
  {
    id: 'ref_demo_101',
    paymentId: 'pay_8491_fare',
    amountPaise: 14500,
    reason: 'Toll overcharge vs FareLock quote',
    status: 'PENDING',
    createdAtIso: '2026-12-16T06:05:00.000Z',
  },
  {
    id: 'ref_demo_102',
    paymentId: 'pay_3018_cancel',
    amountPaise: 5000,
    reason: 'Driver delayed >12m past ETA; cancellation waiver',
    status: 'PROCESSED',
    createdAtIso: '2026-12-15T18:20:00.000Z',
  },
];

const PRIORITY_BADGE: Record<TicketPriority, 'default' | 'violet' | 'warning' | 'error'> = {
  LOW: 'default',
  MEDIUM: 'violet',
  HIGH: 'warning',
  URGENT: 'error',
};

const STATUS_BADGE: Record<
  TicketStatus,
  'default' | 'lime' | 'violet' | 'warning' | 'error' | 'success'
> = {
  OPEN: 'warning',
  IN_PROGRESS: 'violet',
  WAITING_ON_USER: 'default',
  ESCALATED: 'error',
  RESOLVED: 'success',
  CLOSED: 'default',
};

export default function SupportWorkspacePage() {
  const { theme, toggleTheme } = useYatriTheme();
  const { pushToast } = useToast();

  const [tickets, setTickets] = useState<SupportTicketItem[]>(INITIAL_DEMO_TICKETS);
  const [refunds, setRefunds] = useState<RefundQueueItem[]>(INITIAL_DEMO_REFUNDS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_TICKETS[0]?.id ?? '');

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [composerBody, setComposerBody] = useState('');
  const [composerMode, setComposerMode] = useState<'PUBLIC' | 'INTERNAL'>('PUBLIC');
  const [nextStatus, setNextStatus] = useState<TicketStatus | ''>('');
  const [escalateTargetId, setEscalateTargetId] = useState<string | null>(null);
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<TicketCategory>('RIDE_DISPUTE');
  const [newPriority, setNewPriority] = useState<TicketPriority>('MEDIUM');

  const syncFromApi = useCallback(async () => {
    try {
      const [remoteTickets, remoteRefunds] = await Promise.all([
        apiRequest<SupportTicketItem[]>('/support/tickets'),
        apiRequest<RefundQueueItem[]>('/refunds'),
      ]);
      if (Array.isArray(remoteTickets) && remoteTickets.length > 0) {
        setTickets(remoteTickets);
        setSelectedId((prev) =>
          remoteTickets.some((t) => t.id === prev) ? prev : (remoteTickets[0]?.id ?? ''),
        );
      }
      if (Array.isArray(remoteRefunds) && remoteRefunds.length > 0) {
        setRefunds(remoteRefunds);
      }
    } catch {
      // Unauthenticated preview mode cleanly retains seeded demo records
    }
  }, []);

  useEffect(() => {
    void syncFromApi();
  }, [syncFromApi]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      if (statusFilter !== 'ALL' && ticket.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && ticket.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL' && ticket.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const needle = searchQuery.trim().toLowerCase();
        const hay =
          `${ticket.id} ${ticket.subject} ${ticket.requesterEmailMasked} ${ticket.rideId ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [tickets, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? filteredTickets[0] ?? null,
    [tickets, selectedId, filteredTickets],
  );

  const openCount = tickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length;
  const escalatedCount = tickets.filter(
    (t) => t.escalatedToSafety || t.status === 'ESCALATED',
  ).length;
  const pendingRefundCount = refunds.filter((r) => r.status === 'PENDING').length;

  const handleAssignToMe = async (ticketId: string) => {
    try {
      const updated = await apiRequest<SupportTicketItem>(`/support/tickets/${ticketId}/assign`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
    } catch {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                assignedAgentId: 'agent_meera',
                status: t.status === 'OPEN' ? 'IN_PROGRESS' : t.status,
              }
            : t,
        ),
      );
    }
    pushToast({
      title: 'Ticket Claimed',
      description: `Assigned ${ticketId} to Support Agent session.`,
      tone: 'success',
    });
  };

  const handleSendMessage = async () => {
    if (!selectedTicket || !composerBody.trim()) return;
    const isInternalNote = composerMode === 'INTERNAL';
    const bodyText = composerBody.trim();
    const targetId = selectedTicket.id;

    try {
      const updated = await apiRequest<SupportTicketItem>(`/support/tickets/${targetId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          body: bodyText,
          isInternalNote,
          ...(nextStatus ? { nextStatus } : {}),
        }),
      });
      setTickets((prev) => prev.map((t) => (t.id === targetId ? updated : t)));
    } catch {
      const newEntry: SupportMessageEntry = {
        id: `msg_${Date.now().toString(36)}`,
        ticketId: targetId,
        authorId: 'agent_meera',
        authorRole: 'SUPPORT_AGENT',
        body: bodyText,
        isInternalNote,
        createdAtIso: new Date().toISOString(),
      };
      setTickets((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? {
                ...t,
                status: nextStatus || t.status,
                messages: [...t.messages, newEntry],
                updatedAtIso: new Date().toISOString(),
              }
            : t,
        ),
      );
    }

    setComposerBody('');
    setNextStatus('');
    pushToast({
      title: isInternalNote ? 'Internal Agent Note Saved' : 'Customer Reply Sent',
      description: isInternalNote
        ? 'Hidden from passenger & captain views.'
        : 'Dispatched via ticket thread.',
      tone: 'info',
    });
  };

  const handleEscalateConfirm = async () => {
    if (!escalateTargetId) return;
    const targetId = escalateTargetId;
    try {
      const updated = await apiRequest<SupportTicketItem>(`/support/tickets/${targetId}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Support agent YATRI Shield escalation' }),
      });
      setTickets((prev) => prev.map((t) => (t.id === targetId ? updated : t)));
    } catch {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? {
                ...t,
                status: 'ESCALATED',
                priority: 'URGENT',
                escalatedToSafety: true,
              }
            : t,
        ),
      );
    }
    setEscalateTargetId(null);
    pushToast({
      title: 'Escalated to YATRI Shield',
      description: `Ticket ${targetId} flagged for priority safety desk review.`,
      tone: 'error',
    });
  };

  const handleProcessRefund = async (refundId: string) => {
    try {
      const updated = await apiRequest<RefundQueueItem>(`/refunds/${refundId}/process`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setRefunds((prev) => prev.map((r) => (r.id === refundId ? updated : r)));
    } catch {
      setRefunds((prev) =>
        prev.map((r) => (r.id === refundId ? { ...r, status: 'PROCESSED' } : r)),
      );
    }
    pushToast({
      title: 'Refund Credited',
      description: `Processed refund ${refundId} back to passenger wallet ledger.`,
      tone: 'success',
    });
  };

  const handleCreateTicket = async () => {
    if (!newSubject.trim() || !newDescription.trim()) return;
    try {
      const created = await apiRequest<SupportTicketItem>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          category: newCategory,
          priority: newPriority,
          subject: newSubject.trim(),
          description: newDescription.trim(),
        }),
      });
      setTickets((prev) => [created, ...prev]);
      setSelectedId(created.id);
    } catch {
      const demo: SupportTicketItem = {
        id: `tkt_local_${Date.now().toString().slice(-4)}`,
        requesterId: 'usr_agent_log',
        requesterEmailMasked: 'c***@yatri.in',
        rideId: null,
        category: newCategory,
        priority: newPriority,
        status: 'OPEN',
        subject: newSubject.trim(),
        description: newDescription.trim(),
        assignedAgentId: 'agent_meera',
        escalatedToSafety: newCategory === 'SAFETY_ESCALATION',
        messages: [],
        createdAtIso: new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
        resolvedAtIso: null,
      };
      setTickets((prev) => [demo, ...prev]);
      setSelectedId(demo.id);
    }
    setNewSubject('');
    setNewDescription('');
    setNewTicketOpen(false);
    pushToast({
      title: 'Support Ticket Logged',
      description: 'Added to active queue with masked requester PII.',
      tone: 'success',
    });
  };

  const navItems: NavItem[] = [
    {
      href: '/support',
      label: 'Ticket Queue',
      icon: <Headphones className="h-4 w-4" />,
      active: true,
    },
    {
      href: '/support#refund-desk',
      label: 'Refund Desk',
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      href: '/dashboard/safety',
      label: 'YATRI Shield',
      icon: <ShieldAlert className="h-4 w-4" />,
    },
    {
      href: '/dashboard',
      label: 'Passenger App',
      icon: <TicketCheck className="h-4 w-4" />,
    },
  ];

  return (
    <RoleShell
      roleLabel="Support Agent Workspace"
      navItems={navItems}
      headerRight={<Badge variant="violet">Meera Nair · SUPPORT_AGENT</Badge>}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="violet" className="mb-2">
              Restricted PII Masking Active
            </Badge>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Support Desk & Dispute Operations
            </h1>
            <p className="text-sm text-[var(--yatri-muted)]">
              Manage passenger/captain complaints, lost items, wallet refunds, and YATRI Shield
              escalations. Sensitive contacts stay masked.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void syncFromApi()}>
              <RefreshCcw className="h-4 w-4" /> Sync Queue
            </Button>
            <Button size="sm" onClick={() => setNewTicketOpen((v) => !v)}>
              <PlusCircle className="h-4 w-4" /> Log Ticket
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Open / Active Queue"
            value={String(openCount)}
            delta="SLA target < 15m"
          />
          <StatCard
            label="Safety Escalations"
            value={String(escalatedCount)}
            deltaTone={escalatedCount > 0 ? 'error' : 'success'}
            delta={escalatedCount > 0 ? 'Priority Shield review' : 'All clear'}
          />
          <StatCard
            label="Pending Wallet Refunds"
            value={String(pendingRefundCount)}
            delta="Integer paise ledger"
          />
          <StatCard
            label="Total Tracked Cases"
            value={String(tickets.length)}
            deltaTone="success"
          />
        </div>

        {newTicketOpen ? (
          <Card>
            <CardHeader>
              <CardTitle>Log New Support Case</CardTitle>
              <CardDescription>Creates a masked-PII ticket in the support queue.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="new-ticket-subject">Subject</Label>
                <Input
                  id="new-ticket-subject"
                  placeholder="Brief issue summary"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-ticket-category">Category</Label>
                <select
                  id="new-ticket-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                  className="h-10 w-full rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
                >
                  <option value="RIDE_DISPUTE">Ride Dispute</option>
                  <option value="LOST_ITEM">Lost Item</option>
                  <option value="REFUND_REQUEST">Refund Request</option>
                  <option value="PASSENGER_COMPLAINT">Passenger Complaint</option>
                  <option value="DRIVER_COMPLAINT">Driver Complaint</option>
                  <option value="SAFETY_ESCALATION">Safety Escalation</option>
                  <option value="PARCEL_ISSUE">Parcel Issue</option>
                  <option value="ACCOUNT_SUPPORT">Account Support</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-ticket-priority">Priority</Label>
                <select
                  id="new-ticket-priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                  className="h-10 w-full rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="new-ticket-desc">Description</Label>
                <textarea
                  id="new-ticket-desc"
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe incident timeline, ride ID, or refund context..."
                  className="w-full rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-3 text-sm"
                />
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button onClick={() => void handleCreateTicket()}>Create Ticket</Button>
                <Button variant="ghost" onClick={() => setNewTicketOpen(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Queue Filters</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              aria-label="Search tickets"
              placeholder="Search subject, ticket ID, ride..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
            >
              <option value="ALL">All Categories</option>
              <option value="RIDE_DISPUTE">Ride Dispute</option>
              <option value="LOST_ITEM">Lost Item</option>
              <option value="REFUND_REQUEST">Refund Request</option>
              <option value="PASSENGER_COMPLAINT">Passenger Complaint</option>
              <option value="DRIVER_COMPLAINT">Driver Complaint</option>
              <option value="SAFETY_ESCALATION">Safety Escalation</option>
              <option value="PARCEL_ISSUE">Parcel Issue</option>
              <option value="ACCOUNT_SUPPORT">Account Support</option>
            </select>
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-10 rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">URGENT</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="WAITING_ON_USER">WAITING_ON_USER</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {filteredTickets.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-[var(--yatri-muted)]">
                  No tickets match current filters.
                </CardContent>
              </Card>
            ) : (
              filteredTickets.map((ticket) => {
                const active = selectedTicket?.id === ticket.id;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedId(ticket.id)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-[#C4FA45] bg-[var(--yatri-surface-elevated)] shadow-sm'
                        : 'border-[var(--yatri-border)] bg-[var(--yatri-surface)] hover:border-[var(--yatri-muted)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[var(--yatri-muted)]">
                        {ticket.id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={PRIORITY_BADGE[ticket.priority]}>{ticket.priority}</Badge>
                        <Badge variant={STATUS_BADGE[ticket.status]}>{ticket.status}</Badge>
                      </div>
                    </div>
                    <p className="mt-2 font-medium">{ticket.subject}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--yatri-muted)]">
                      <span>{ticket.category}</span>
                      <span>Requester: {ticket.requesterEmailMasked}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="lg:col-span-7">
            {selectedTicket ? (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={PRIORITY_BADGE[selectedTicket.priority]}>
                          {selectedTicket.priority}
                        </Badge>
                        <Badge variant={STATUS_BADGE[selectedTicket.status]}>
                          {selectedTicket.status}
                        </Badge>
                        {selectedTicket.escalatedToSafety ? (
                          <Badge variant="error">Shield Escalated</Badge>
                        ) : null}
                      </div>
                      <CardTitle className="mt-2">{selectedTicket.subject}</CardTitle>
                      <CardDescription>
                        Masked Requester: {selectedTicket.requesterEmailMasked}
                        {selectedTicket.rideId ? ` · Ride ${selectedTicket.rideId}` : ''}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleAssignToMe(selectedTicket.id)}
                      >
                        {selectedTicket.assignedAgentId ? 'Re-claim Case' : 'Assign to Me'}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setEscalateTargetId(selectedTicket.id)}
                      >
                        <AlertTriangle className="h-4 w-4" /> Escalate Safety
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-3 text-sm">
                    {selectedTicket.description}
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-sm font-semibold">Case Thread</h2>
                    {selectedTicket.messages.length === 0 ? (
                      <p className="text-xs text-[var(--yatri-muted)]">
                        No replies or internal agent notes logged yet.
                      </p>
                    ) : (
                      selectedTicket.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-lg border p-3 text-sm ${
                            msg.isInternalNote
                              ? 'border-amber-500/40 bg-amber-500/10'
                              : 'border-[var(--yatri-border)] bg-[var(--yatri-surface)]'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              {msg.isInternalNote ? (
                                <>
                                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                                  Internal Agent Note (Staff Only)
                                </>
                              ) : (
                                <>
                                  <MessageSquare className="h-3.5 w-3.5 text-[#C4FA45]" />
                                  Customer Reply ({msg.authorRole})
                                </>
                              )}
                            </span>
                            <span className="text-[var(--yatri-muted)]">
                              {msg.createdAtIso.slice(0, 16).replace('T', ' ')}
                            </span>
                          </div>
                          <p>{msg.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-3 border-t border-[var(--yatri-border)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-2" role="group" aria-label="Reply visibility">
                        <Button
                          size="sm"
                          variant={composerMode === 'PUBLIC' ? 'primary' : 'secondary'}
                          onClick={() => setComposerMode('PUBLIC')}
                        >
                          Customer Reply
                        </Button>
                        <Button
                          size="sm"
                          variant={composerMode === 'INTERNAL' ? 'primary' : 'secondary'}
                          onClick={() => setComposerMode('INTERNAL')}
                        >
                          <Lock className="h-3.5 w-3.5" /> Internal Note
                        </Button>
                      </div>
                      <select
                        aria-label="Update ticket status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as TicketStatus | '')}
                        className="h-9 rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-2.5 text-xs"
                      >
                        <option value="">Keep current status</option>
                        <option value="IN_PROGRESS">Mark IN_PROGRESS</option>
                        <option value="WAITING_ON_USER">Mark WAITING_ON_USER</option>
                        <option value="RESOLVED">Mark RESOLVED</option>
                      </select>
                    </div>
                    <textarea
                      aria-label="Ticket response body"
                      rows={3}
                      value={composerBody}
                      onChange={(e) => setComposerBody(e.target.value)}
                      placeholder={
                        composerMode === 'INTERNAL'
                          ? 'Write private investigation note (never exposed to passengers or captains)...'
                          : 'Write customer-visible resolution message...'
                      }
                      className="w-full rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-3 text-sm"
                    />
                    <Button onClick={() => void handleSendMessage()}>
                      <Send className="h-4 w-4" />{' '}
                      {composerMode === 'INTERNAL' ? 'Save Internal Note' : 'Send Customer Reply'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>

        <Card id="refund-desk">
          <CardHeader>
            <CardTitle>Support Refund Desk</CardTitle>
            <CardDescription>
              Approve verified ride dispute waivers or overcharges directly to the passenger wallet
              ledger (idempotent processing).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {refunds.map((refund) => (
              <div
                key={refund.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--yatri-border)] p-3"
              >
                <div>
                  <p className="font-medium">
                    {formatInrFromPaise(refund.amountPaise)} · {refund.reason}
                  </p>
                  <p className="font-mono text-xs text-[var(--yatri-muted)]">
                    {refund.id} · Payment {refund.paymentId}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={refund.status === 'PROCESSED' ? 'success' : 'warning'}>
                    {refund.status}
                  </Badge>
                  {refund.status === 'PENDING' ? (
                    <Button size="sm" onClick={() => void handleProcessRefund(refund.id)}>
                      <CheckCircle2 className="h-4 w-4" /> Approve & Credit
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(escalateTargetId)}
        title="Escalate to YATRI Shield Safety Desk?"
        description="This immediately promotes the ticket to URGENT / ESCALATED status for priority safety monitoring. Emergency service actions remain simulated in local environments."
        confirmLabel="Confirm Escalation"
        variant="danger"
        onCancel={() => setEscalateTargetId(null)}
        onConfirm={() => void handleEscalateConfirm()}
      />
    </RoleShell>
  );
}
