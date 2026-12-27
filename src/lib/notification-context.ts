import {createContext, useContext} from 'react';
import type {Notification, NotificationResponse} from 'expo-notifications';

export const NotificationContext = createContext<{
  received: Notification | null;
  response: NotificationResponse | null;
}>({received: null, response: null});
export const useNotificationStatus = () => useContext(NotificationContext);
