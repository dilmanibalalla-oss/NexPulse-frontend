import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ApiError } from '@/shared/api/errors';
import { Text } from '@/shared/components';
import { theme } from '@/shared/theme';

import { loadAnalytics } from '../api';

type Range = '24h' | '7d' | '30d';

type Bucket = {
  start: string;
  checks: number;
  failures: number;
  averageLatencyMs: number | null;
  uptimePercent: number | null;
};

type Report = {
  uptimePercent: number | null;
  averageLatencyMs: number | null;
  p95LatencyMs: number | null;
  failureRatePercent: number | null;
  mttrSeconds: number | null;
  incidentCount: number;
  anomaly: boolean;
  anomalyMessage: string | null;
  buckets: Bucket[];
};

type Props = {
  monitorId: number;
};

export function AnalyticsPanel({ monitorId }: Props) {
  const [range, setRange] = useState<Range>('24h');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    setSelected(null);
    loadAnalytics(monitorId, range)
      .then((data) => {
        if (active) {
          setReport(data as Report);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof ApiError ? cause.message : 'Analytics are unavailable.');
        }
      });
    return () => {
      active = false;
    };
  }, [monitorId, range]);

  const maxChecks = Math.max(1, ...(report?.buckets.map((bucket) => bucket.checks) ?? [1]));

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {(['24h', '7d', '30d'] as Range[]).map((item) => (
          <Pressable key={item} accessibilityRole="button" onPress={() => setRange(item)}>
            <Text variant="body" style={{ color: range === item ? theme.colors.accent : theme.colors.text }}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>
      {error ? <Text variant="body">{error}</Text> : null}
      {report ? (
        <>
          <Text variant="body">Uptime {report.uptimePercent ?? 'n/a'}%</Text>
          <Text variant="body">Average latency {report.averageLatencyMs ?? 'n/a'} ms</Text>
          <Text variant="body">P95 latency {report.p95LatencyMs ?? 'n/a'} ms</Text>
          <Text variant="body">Failure rate {report.failureRatePercent ?? 'n/a'}%</Text>
          <Text variant="body">MTTR {report.mttrSeconds ?? 'n/a'} seconds</Text>
          <Text variant="body">Incidents {report.incidentCount}</Text>
          {report.anomaly ? <Text variant="body">{report.anomalyMessage}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 72 }}>
            {report.buckets.map((bucket, index) => (
              <Pressable
                key={bucket.start}
                accessibilityRole="button"
                accessibilityLabel={`${bucket.uptimePercent ?? 100}% uptime`}
                onPress={() => setSelected(index)}
                style={{
                  flex: 1,
                  height: Math.max(4, (bucket.checks / maxChecks) * 72),
                  backgroundColor: bucket.failures > 0 ? theme.colors.down : theme.colors.up,
                }}
              />
            ))}
          </View>
          {selected != null && report.buckets[selected] ? (
            <Text variant="body">
              {report.buckets[selected].checks} checks, {report.buckets[selected].failures} failures, latency{' '}
              {report.buckets[selected].averageLatencyMs ?? 'n/a'} ms
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
