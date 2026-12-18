import type { QueryClient } from '@tanstack/react-query';

const EVENT_QUERY_KEYS = [
  'events',
  'event',
  'calendar-occurrences',
  'calendar-range',
  'tasks-today',
  'tasks-upcoming',
  'tasks-completed',
  'overdue-occurrences',
  'global-search',
  'medications',
  'medication-logs',
  'payments',
  'payment-logs',
  'contacts',
  'meetings-today',
  'meetings-upcoming',
] as const;

export async function invalidateEventQueries(queryClient: QueryClient) {
  await Promise.all(
    EVENT_QUERY_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
  );
}
