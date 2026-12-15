'use client';

import { motion } from 'framer-motion';
import { Clock, Leaf, Users } from 'lucide-react';
import type { VehicleCategoryConfig } from '@yatri/config';
import { formatInrFromPaise } from '@yatri/utils/currency';
import { Badge } from './Badge.js';
import { cn } from '../lib/cn.js';

export interface VehicleCategoryCardProps {
  category: VehicleCategoryConfig;
  estimatedFarePaise?: number;
  selected?: boolean;
  onSelect?: () => void;
}

export function VehicleCategoryCard({
  category,
  estimatedFarePaise,
  selected = false,
  onSelect,
}: VehicleCategoryCardProps) {
  const displayPrice = formatInrFromPaise(estimatedFarePaise ?? category.minimumFarePaise);

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      className={cn(
        'w-full rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4FA45]',
        selected
          ? 'border-[#C4FA45] bg-[#C4FA45]/10'
          : 'border-[var(--yatri-border)] bg-[var(--yatri-surface)] hover:border-[#7965F5]/60',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-display text-base font-bold">{category.name}</h4>
            {category.isElectricPreferred && (
              <Badge variant="success">
                <Leaf className="h-3 w-3" /> EV
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--yatri-muted)]">{category.description}</p>
        </div>
        <span className="font-display text-lg font-bold text-[#C4FA45]">{displayPrice}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--yatri-muted)]">
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5" /> {category.capacity} seats
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> ~{category.baseEtaMinutes} min ETA
        </span>
        <span>~{category.estimatedGCo2PerKm} gCO2/km est.</span>
      </div>
    </motion.button>
  );
}
