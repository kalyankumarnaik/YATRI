import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';

export interface AiQueryResult {
  intent: string;
  reply: string;
  provider: string;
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
    tripTag: string;
    scheduledTimeLocal?: string;
    requiresConfirmation: true;
  } | null;
  requiresConfirmation: boolean;
}

@Injectable()
export class AiService {
  private readonly pendingDrafts = new Map<string, NonNullable<AiQueryResult['draftAction']>>();

  private ruleFallbackQuery(message: string): AiQueryResult {
    const q = message.toLowerCase();

    if (
      q.includes('cancellation') ||
      (q.includes('cancel') && (q.includes('fee') || q.includes('charge')))
    ) {
      return {
        intent: 'POLICY_EXPLANATION',
        reply:
          'YATRI Cancellation Policy: Free while searching or immediately after assignment; 50% fee once captain is arriving; 100% once captain has arrived.',
        provider: 'nest-rule-fallback',
        fallbackUsed: true,
        recommendedCategory: null,
        suggestedRoute: '/dashboard/rides',
        fareComparison: [],
        draftAction: null,
        requiresConfirmation: false,
      };
    }

    if (q.includes('previous ride') || q.includes('history') || q.includes('my rides')) {
      return {
        intent: 'NAVIGATE_HISTORY',
        reply: 'Showing your completed and active rides in My Rides.',
        provider: 'nest-rule-fallback',
        fallbackUsed: true,
        recommendedCategory: null,
        suggestedRoute: '/dashboard/rides',
        fareComparison: [],
        draftAction: null,
        requiresConfirmation: false,
      };
    }

    if (q.includes('electric') || /\bev\b/.test(q)) {
      const actionId = `act_${randomUUID().slice(0, 10)}`;
      const draft = {
        actionId,
        category: 'EV',
        destinationHint: 'Selected Destination',
        tripTag: 'STANDARD',
        requiresConfirmation: true as const,
      };
      this.pendingDrafts.set(actionId, draft);
      return {
        intent: 'ECO_EV_SEARCH',
        reply:
          'YATRI EV recommended (~₹148 est, 2x Green Points). Confirm explicitly to start booking.',
        provider: 'nest-rule-fallback',
        fallbackUsed: true,
        recommendedCategory: 'EV',
        suggestedRoute: '/dashboard/book',
        fareComparison: [
          { category: 'EV', estimatedInr: 148, etaMinutes: 4, notes: 'Zero tailpipe emissions' },
          { category: 'MINI', estimatedInr: 138, etaMinutes: 4, notes: 'Compact hatch' },
        ],
        draftAction: draft,
        requiresConfirmation: true,
      };
    }

    if (q.includes('compare') || q.includes('cheapest')) {
      const actionId = `act_${randomUUID().slice(0, 10)}`;
      const draft = {
        actionId,
        category: q.includes('cheapest') ? 'BIKE' : 'AUTO',
        destinationHint:
          q.includes('railway') || q.includes('station') ? 'Railway Station' : 'City Destination',
        tripTag: q.includes('railway') || q.includes('station') ? 'RAILWAY' : 'STANDARD',
        requiresConfirmation: true as const,
      };
      this.pendingDrafts.set(actionId, draft);
      return {
        intent: q.includes('cheapest') ? 'COMPARE_CHEAPEST' : 'COMPARE_MODES',
        reply:
          'Compared Bike (~₹68), Auto (~₹102), and Mini (~₹142). Explicit confirmation required to book.',
        provider: 'nest-rule-fallback',
        fallbackUsed: true,
        recommendedCategory: draft.category,
        suggestedRoute: '/dashboard/book',
        fareComparison: [
          { category: 'BIKE', estimatedInr: 68, etaMinutes: 3, notes: 'Lowest fare' },
          { category: 'AUTO', estimatedInr: 102, etaMinutes: 4, notes: 'Up to 3 passengers' },
          { category: 'MINI', estimatedInr: 142, etaMinutes: 5, notes: 'AC compact car' },
        ],
        draftAction: draft,
        requiresConfirmation: true,
      };
    }

    const actionId = `act_${randomUUID().slice(0, 10)}`;
    const category = q.includes('bike') ? 'BIKE' : q.includes('college') ? 'CAMPUS' : 'MINI';
    const draft = {
      actionId,
      category,
      destinationHint: q.includes('college') ? 'College Campus' : 'Selected Destination',
      tripTag: q.includes('college') ? 'CAMPUS' : 'STANDARD',
      scheduledTimeLocal: q.includes('tomorrow') || q.includes('8 am') ? '08:00' : undefined,
      requiresConfirmation: true as const,
    };
    this.pendingDrafts.set(actionId, draft);
    return {
      intent: 'BOOK_RIDE_DRAFT',
      reply: `Prepared a ${category} ride draft to ${draft.destinationHint}. Please confirm before booking.`,
      provider: 'nest-rule-fallback',
      fallbackUsed: true,
      recommendedCategory: category,
      suggestedRoute: '/dashboard/book',
      fareComparison: [],
      draftAction: draft,
      requiresConfirmation: true,
    };
  }

  async queryAssistant(message: string, currentCity = 'BLR'): Promise<AiQueryResult> {
    const endpoint = process.env.AI_ASSISTANT_URL;
    if (endpoint && process.env.NODE_ENV !== 'test') {
      try {
        const res = await fetch(`${endpoint}/api/v1/assistant/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, current_city: currentCity }),
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            intent: string;
            reply: string;
            provider: string;
            fallback_used: boolean;
            recommended_category: string | null;
            suggested_route: string | null;
            fare_comparison: Array<{
              category: string;
              estimated_inr: number;
              eta_minutes: number;
              notes: string;
            }>;
            draft_action: {
              action_id: string;
              category: string;
              destination_hint: string;
              trip_tag: string;
              scheduled_time_local?: string;
            } | null;
            requires_confirmation: boolean;
          };
          const mappedDraft = data.draft_action
            ? {
                actionId: data.draft_action.action_id,
                category: data.draft_action.category,
                destinationHint: data.draft_action.destination_hint,
                tripTag: data.draft_action.trip_tag,
                scheduledTimeLocal: data.draft_action.scheduled_time_local,
                requiresConfirmation: true as const,
              }
            : null;
          if (mappedDraft) {
            this.pendingDrafts.set(mappedDraft.actionId, mappedDraft);
          }
          return {
            intent: data.intent,
            reply: data.reply,
            provider: data.provider,
            fallbackUsed: data.fallback_used,
            recommendedCategory: data.recommended_category,
            suggestedRoute: data.suggested_route,
            fareComparison: data.fare_comparison.map((c) => ({
              category: c.category,
              estimatedInr: c.estimated_inr,
              etaMinutes: c.eta_minutes,
              notes: c.notes,
            })),
            draftAction: mappedDraft,
            requiresConfirmation: data.requires_confirmation,
          };
        }
      } catch {
        // Fall through cleanly to local rule-based fallback
      }
    }

    return this.ruleFallbackQuery(message);
  }

  confirmDraftAction(actionId: string, confirmed: boolean) {
    const draft = this.pendingDrafts.get(actionId);
    if (!draft) {
      throw new NotFoundException('Draft action not found or already resolved');
    }
    this.pendingDrafts.delete(actionId);
    if (!confirmed) {
      return { actionId, executed: false, status: 'CANCELLED_BY_USER' };
    }
    return {
      actionId,
      executed: true,
      status: 'CONFIRMED_FOR_BOOKING',
      draft,
    };
  }

  async predictDemand(zoneId: string, hour: number, dayOfWeek: number, weatherRain = 0) {
    const mlUrl = process.env.DEMAND_PREDICTION_URL;
    if (mlUrl && process.env.NODE_ENV !== 'test') {
      try {
        const res = await fetch(`${mlUrl}/api/v1/demand/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            zone_id: zoneId,
            hour,
            day_of_week: dayOfWeek,
            weather_rain: weatherRain,
          }),
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          return res.json();
        }
      } catch {
        // Fall back to deterministic local demand baseline
      }
    }

    const peakBonus = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20) ? 28 : 0;
    const weekendFactor = dayOfWeek >= 5 ? -6 : 4;
    const predictedRides = Math.max(
      8,
      26 + peakBonus + weekendFactor + Math.round(weatherRain * 14),
    );
    const demandLevel = predictedRides >= 52 ? 'HIGH' : predictedRides >= 28 ? 'NORMAL' : 'LOW';
    return {
      zone_id: zoneId,
      hour,
      day_of_week: dayOfWeek,
      predicted_rides: predictedRides,
      demand_level: demandLevel,
      confidence: 0.82,
      is_synthetic_model: true,
      model_version: 'smartdemand-fallback-v1',
      limitations:
        'Synthetic development estimate; do not represent as real-world historical telemetry.',
    };
  }
}
