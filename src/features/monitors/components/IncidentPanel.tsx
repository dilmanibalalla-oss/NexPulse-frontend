import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { ApiError } from '@/shared/api/errors';
import { Text } from '@/shared/components';
import { theme } from '@/shared/theme';

import { acknowledgeMonitor, addIncidentNote, loadIncidents, resolveIncident, setIncidentSeverity } from '../api';

type Event = {
  occurredAt: string;
  type: string;
  message: string;
};

type Incident = {
  id: number;
  openedAt: string;
  acknowledgedAt: string | null;
  recoveredAt: string | null;
  resolvedAt: string | null;
  severity: string;
  events: Event[];
};

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

type Props = {
  monitorId: number;
};

export function IncidentPanel({ monitorId }: Props) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');

  function refresh() {
    return loadIncidents(monitorId)
      .then((data) => setIncidents(data as Incident[]))
      .catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : 'Incidents are unavailable.'));
  }

  useEffect(() => {
    void refresh();
  }, [monitorId]);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await refresh();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'That incident action failed.');
    }
  }

  return (
    <View style={{ gap: theme.spacing.sm }}>
      {error ? <Text variant="body">{error}</Text> : null}
      {incidents.length === 0 ? <Text variant="body">No incidents.</Text> : null}
      {incidents.map((incident) => (
        <View key={incident.id} style={{ gap: theme.spacing.xs }}>
          <Text variant="body">
            {incident.severity} since {incident.openedAt}
            {incident.recoveredAt ? `, recovered ${incident.recoveredAt}` : ''}
            {incident.resolvedAt ? `, resolved ${incident.resolvedAt}` : ''}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
            {SEVERITIES.map((severity) => (
              <Pressable key={severity} accessibilityRole="button" onPress={() => void run(() => setIncidentSeverity(incident.id, severity))}>
                <Text variant="body">{severity}</Text>
              </Pressable>
            ))}
            {!incident.acknowledgedAt ? (
              <Pressable accessibilityRole="button" onPress={() => void run(() => acknowledgeMonitor(monitorId))}>
                <Text variant="body">Acknowledge</Text>
              </Pressable>
            ) : null}
            {!incident.resolvedAt ? (
              <Pressable accessibilityRole="button" onPress={() => void run(() => resolveIncident(incident.id))}>
                <Text variant="body">Resolve</Text>
              </Pressable>
            ) : null}
          </View>
          {incident.events.map((event) => (
            <Text key={`${event.occurredAt}-${event.type}`} variant="body">
              {event.type}: {event.message}
            </Text>
          ))}
          <TextInput
            accessibilityLabel="Incident note"
            value={note}
            onChangeText={setNote}
            placeholder="Add a note"
            placeholderTextColor={theme.colors.textMuted}
            style={{ color: theme.colors.text, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 8, padding: 8 }}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              void run(async () => {
                await addIncidentNote(incident.id, note.trim());
                setNote('');
              })
            }
          >
            <Text variant="body">Save note</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}
