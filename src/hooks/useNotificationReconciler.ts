import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { notificationService } from '@/services/notification.service';
import { useAppStore } from '@/stores/appStore';

/**
 * Reconciles the rolling notification horizon on DB ready and whenever the app returns to foreground.
 */
export function useNotificationReconciler() {
  const isDbReady = useAppStore((s) => s.isDbReady);
  const userId = useAppStore((s) => s.userId);

  useEffect(() => {
    if (!isDbReady) return;
    notificationService.reconcileHorizon(userId).catch(() => {});

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        notificationService.reconcileHorizon(userId).catch(() => {});
      }
    });

    return () => sub.remove();
  }, [isDbReady, userId]);
}
