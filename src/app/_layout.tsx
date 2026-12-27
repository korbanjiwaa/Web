import {useEffect, useRef, useState} from 'react';
import {Stack, useRootNavigationState, useRouter} from 'expo-router';
import * as Notifications from 'expo-notifications';
import {isNative} from '../lib/notifications';
import {NotificationContext} from '../lib/notification-context';
import {routeToMissionScreen} from '../lib/notification-routing';
import {AuthProvider,useAuth} from '../contexts/AuthContext';
import {ThemeProvider,useTheme} from '../contexts/ThemeContext';

export default function Layout(){return <AuthProvider><ThemeProvider><RootStack/></ThemeProvider></AuthProvider>;}
function RootStack() {
  const {hasAccess,loading}=useAuth();const {palette}=useTheme();
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  const [received, setReceived] = useState<Notifications.Notification | null>(null);
  const [response, setResponse] = useState<Notifications.NotificationResponse | null>(null);
  const handled = useRef(new Set<string>());
  const responseSequence = useRef(0);

  useEffect(() => {
    if (!isNative) return;
    let active = true;
    const receivedSub = Notifications.addNotificationReceivedListener(setReceived);
    // Register the listener first so taps while the app opens are captured.
    const responseSub = Notifications.addNotificationResponseReceivedListener(next => {
      responseSequence.current++;
      setResponse(next);
    });
    // Cold start: recover the notification that opened the app.
    const sequence = responseSequence.current;
    Notifications.getLastNotificationResponseAsync().then(last => {
      if (active && last && responseSequence.current === sequence) setResponse(last);
    }).catch(error => console.warn('Read notification response:', error));
    return () => {
      active = false;
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready || !response || !isNative) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = response.notification.request.identifier;
    if (handled.current.has(id)) return;
    handled.current.add(id);
    router.navigate(routeToMissionScreen(response.notification.request.content.data));
    // Avoid repeating a previous tap on a later launch.
    void Notifications.clearLastNotificationResponseAsync().catch(error => console.warn(error));
  }, [ready, response, router]);

  return (
    <NotificationContext.Provider value={{received, response}}>
      <Stack screenOptions={{headerStyle:{backgroundColor:palette.header},headerTintColor:palette.title,contentStyle:{backgroundColor:palette.background}}}>
        <Stack.Screen name="index" options={{title:'SleepTrack'}} />
        <Stack.Protected guard={!loading&&hasAccess}>
          <Stack.Screen name="dashboard" options={{title:'Catatan tidur',headerBackVisible:false}} />
          <Stack.Screen name="detail/[id]" options={{title:'Detail catatan'}} />
        </Stack.Protected>
        <Stack.Screen name="guide/index" options={{title:'Panduan'}} />
        <Stack.Screen name="guide/[...slug]" options={{title:'Detail panduan'}} />
        <Stack.Screen name="notifications" options={{title:'Notifikasi'}} />
        <Stack.Screen name="bedtime" options={{title:'Pengingat tidur'}} />
        <Stack.Screen name="wake-up" options={{title:'Pengingat bangun'}} />
      </Stack>
    </NotificationContext.Provider>
  );
}
