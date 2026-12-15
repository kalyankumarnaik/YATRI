'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { YATRI_BRAND } from '@yatri/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card.js';

export interface YatriMetricChartProps {
  title: string;
  description?: string;
  data: Array<Record<string, string | number>>;
  xKey: string;
  yKey: string;
  secondaryKey?: string;
  kind?: 'area' | 'bar';
  height?: number;
}

export function YatriMetricChart({
  title,
  description,
  data,
  xKey,
  yKey,
  secondaryKey,
  kind = 'area',
  height = 240,
}: YatriMetricChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            {kind === 'bar' ? (
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey={xKey} stroke={YATRI_BRAND.colors.mutedText} fontSize={12} />
                <YAxis stroke={YATRI_BRAND.colors.mutedText} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: YATRI_BRAND.colors.midnightBlack,
                    borderColor: 'rgba(196,250,69,0.3)',
                    borderRadius: 12,
                  }}
                />
                <Bar dataKey={yKey} fill={YATRI_BRAND.colors.electricLime} radius={[6, 6, 0, 0]} />
                {secondaryKey && (
                  <Bar
                    dataKey={secondaryKey}
                    fill={YATRI_BRAND.colors.violet}
                    radius={[6, 6, 0, 0]}
                  />
                )}
              </BarChart>
            ) : (
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey={xKey} stroke={YATRI_BRAND.colors.mutedText} fontSize={12} />
                <YAxis stroke={YATRI_BRAND.colors.mutedText} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: YATRI_BRAND.colors.midnightBlack,
                    borderColor: 'rgba(196,250,69,0.3)',
                    borderRadius: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={yKey}
                  stroke={YATRI_BRAND.colors.electricLime}
                  fill="rgba(196, 250, 69, 0.18)"
                  strokeWidth={2.5}
                />
                {secondaryKey && (
                  <Area
                    type="monotone"
                    dataKey={secondaryKey}
                    stroke={YATRI_BRAND.colors.violet}
                    fill="rgba(121, 101, 245, 0.16)"
                    strokeWidth={2}
                  />
                )}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
