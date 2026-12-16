'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, CheckCircle2, Send, Sparkles, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from '@yatri/ui';
import { apiRequest } from '@/lib/api-client';

interface AssistantReply {
  id: string;
  userQuery: string;
  intent: string;
  reply: string;
  fallbackUsed: boolean;
  recommendedCategory: string | null;
  suggestedRoute: string | null;
  fareComparison: Array<{
    category: string;
    estimatedInr: number;
    etaMinutes: number;
    notes: string;
  }>;
  draftAction: {
    actionId: string;
    category: string;
    destinationHint: string;
    requiresConfirmation: true;
  } | null;
  confirmed?: boolean;
}

const EXAMPLE_PROMPTS = [
  'Book a bike ride to my college',
  'Find the cheapest ride to the railway station',
  'Compare an auto and a cab',
  'Schedule a ride tomorrow at 8 AM',
  'Show my previous rides',
  'Explain my cancellation charges',
  'Find an electric vehicle',
];

function localRuleFallback(message: string): Omit<AssistantReply, 'id' | 'userQuery'> {
  const q = message.toLowerCase();
  if (q.includes('cancellation') || q.includes('cancel')) {
    return {
      intent: 'POLICY_EXPLANATION',
      reply:
        'Cancellation Policy: Free while searching or immediately after assignment; 50% fee once captain is arriving; 100% after arrival.',
      fallbackUsed: true,
      recommendedCategory: null,
      suggestedRoute: '/dashboard/rides',
      fareComparison: [],
      draftAction: null,
    };
  }
  if (q.includes('previous ride') || q.includes('history')) {
    return {
      intent: 'NAVIGATE_HISTORY',
      reply: 'Open My Rides to view trip history, invoices, and repeat booking.',
      fallbackUsed: true,
      recommendedCategory: null,
      suggestedRoute: '/dashboard/rides',
      fareComparison: [],
      draftAction: null,
    };
  }
  if (q.includes('electric') || /\bev\b/.test(q)) {
    return {
      intent: 'ECO_EV_SEARCH',
      reply: 'Recommended YATRI EV (~₹148 est, 2x Green Points). Confirm explicitly to draft ride.',
      fallbackUsed: true,
      recommendedCategory: 'EV',
      suggestedRoute: '/dashboard/book',
      fareComparison: [
        { category: 'EV', estimatedInr: 148, etaMinutes: 4, notes: 'Zero tailpipe emissions' },
        { category: 'MINI', estimatedInr: 138, etaMinutes: 4, notes: 'Standard compact cab' },
      ],
      draftAction: {
        actionId: `act-${Date.now()}`,
        category: 'EV',
        destinationHint: 'Selected Destination',
        requiresConfirmation: true,
      },
    };
  }
  if (q.includes('compare') || q.includes('cheapest')) {
    return {
      intent: q.includes('cheapest') ? 'COMPARE_CHEAPEST' : 'COMPARE_MODES',
      reply: 'Compared Bike (~₹68), Auto (~₹102), and Mini (~₹142). Confirm below before booking.',
      fallbackUsed: true,
      recommendedCategory: q.includes('cheapest') ? 'BIKE' : 'AUTO',
      suggestedRoute: '/dashboard/book',
      fareComparison: [
        { category: 'BIKE', estimatedInr: 68, etaMinutes: 3, notes: 'Lowest fare' },
        { category: 'AUTO', estimatedInr: 102, etaMinutes: 4, notes: '3 passengers' },
        { category: 'MINI', estimatedInr: 142, etaMinutes: 5, notes: 'AC compact car' },
      ],
      draftAction: {
        actionId: `act-${Date.now()}`,
        category: q.includes('cheapest') ? 'BIKE' : 'AUTO',
        destinationHint: 'Selected Destination',
        requiresConfirmation: true,
      },
    };
  }
  const cat = q.includes('bike') ? 'BIKE' : q.includes('college') ? 'CAMPUS' : 'MINI';
  return {
    intent: q.includes('schedule') ? 'SCHEDULE_RIDE' : 'BOOK_RIDE_DRAFT',
    reply: `Drafted a ${cat} booking request. Explicit confirmation required before proceeding.`,
    fallbackUsed: true,
    recommendedCategory: cat,
    suggestedRoute: '/dashboard/book',
    fareComparison: [],
    draftAction: {
      actionId: `act-${Date.now()}`,
      category: cat,
      destinationHint: q.includes('college') ? 'College Campus' : 'Selected Destination',
      requiresConfirmation: true,
    },
  };
}

export default function DashboardAssistantPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<AssistantReply[]>([]);

  const submitPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;
    setQuery('');

    let result: Omit<AssistantReply, 'id' | 'userQuery'>;
    try {
      result = await apiRequest<Omit<AssistantReply, 'id' | 'userQuery'>>('/ai/query', {
        method: 'POST',
        body: JSON.stringify({ message: clean, currentCity: 'BLR' }),
      });
    } catch {
      result = localRuleFallback(clean);
    }

    setHistory((prev) => [{ id: `msg-${Date.now()}`, userQuery: clean, ...result }, ...prev]);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(query);
  };

  const handleConfirmAction = (item: AssistantReply, confirmed: boolean) => {
    setHistory((prev) => prev.map((h) => (h.id === item.id ? { ...h, confirmed } : h)));
    if (!confirmed) {
      pushToast({ title: 'Draft Cancelled', description: 'No booking executed.', tone: 'info' });
      return;
    }
    pushToast({
      title: 'Action Confirmed',
      description: `Opening ${item.recommendedCategory ?? 'ride'} booking with prefilled intent.`,
      tone: 'success',
    });
    router.push(item.suggestedRoute ?? '/dashboard/book');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI AI Mobility Assistant</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Natural-language route comparison, fare advice, and confirmation-gated booking drafts.
          </p>
        </div>
        <Badge variant="violet">
          <Sparkles className="h-3.5 w-3.5" /> Confirmation Gate + Rule Fallback
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-5 w-5 text-[#C4FA45]" /> Quick Suggestions
          </CardTitle>
          <CardDescription>Click an example or ask your own mobility question.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((sample) => (
              <Button
                key={sample}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void submitPrompt(sample)}
              >
                {sample}
              </Button>
            ))}
          </div>

          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <Input
              aria-label="Ask YATRI AI Assistant"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Compare an auto and a cab to Railway Station"
            />
            <Button type="submit" variant="primary">
              <Send className="h-4 w-4" /> Ask
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {history.map((item) => (
          <Card key={item.id}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium text-[var(--yatri-muted)]">
                  You: &ldquo;{item.userQuery}&rdquo;
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="lime">{item.intent}</Badge>
                  {item.fallbackUsed && <Badge variant="default">Rule-Based Fallback</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">{item.reply}</p>

              {item.fareComparison.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-3">
                  {item.fareComparison.map((opt) => (
                    <div
                      key={opt.category}
                      className="rounded-xl border border-[var(--yatri-border)] p-3 text-xs"
                    >
                      <p className="font-display font-bold text-[#C4FA45]">
                        {opt.category} &bull; ₹{opt.estimatedInr}
                      </p>
                      <p className="text-[var(--yatri-muted)]">
                        ~{opt.etaMinutes} min ETA &bull; {opt.notes}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {item.draftAction && item.confirmed === undefined && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#7965F5]/40 bg-[#7965F5]/10 p-3 text-xs">
                  <span>
                    Draft Ready: <strong>{item.draftAction.category}</strong> to{' '}
                    <strong>{item.draftAction.destinationHint}</strong>
                  </span>
                  <div className="ml-auto flex gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleConfirmAction(item, true)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirm & Open Booking
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleConfirmAction(item, false)}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Dismiss
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
