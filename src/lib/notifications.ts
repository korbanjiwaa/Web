import {Platform} from 'react-native';
import Constants, {ExecutionEnvironment} from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import type {SleepScreen} from './notification-routing';

export const CHANNEL = 'sleep-reminders';
export const isNative = Platform.OS === 'android' || Platform.OS === 'ios';
export const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

if (isNative) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission() {
  if (!isNative) throw new Error('Notifikasi demo hanya tersedia di Android/iOS.');
  // Must create a channel before requesting permission on Android 13+.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Pengingat tidur',
      // The SDK re-exports this enum; ESLint import/namespace misreads its compiled export.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Izin notifikasi ditolak. Aktifkan melalui pengaturan HP.');
}

export async function scheduleSleepNotification(screen: SleepScreen, seconds: number) {
  await ensurePermission();
  const content = {
    title: screen === 'bedtime' ? 'Waktunya bersiap tidur' : screen === 'wake-up' ? 'Catat tidurmu' : 'SleepTrack',
    body: screen === 'bedtime' ? 'Ketuk untuk membuka pengingat tidur.' : screen === 'wake-up' ? 'Ketuk untuk membuka layar bangun.' : 'Ketuk untuk membuka beranda.',
    sound: 'default' as const,
    data: {screen, source: 'sleeptrack-local'},
  };
  return Notifications.scheduleNotificationAsync({
    content,
    trigger: seconds === 0
      ? Platform.OS === 'android' ? {channelId: CHANNEL} : null
      : {type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false, channelId: CHANNEL},
  });
}

export async function registerForPushNotificationsAsync() {
  if (!isNative || !Device.isDevice) throw new Error('Gunakan HP fisik untuk pengujian push.');
  if (Platform.OS === 'android' && inExpoGo) throw new Error('Push jarak jauh Android memerlukan development build (bukan Expo Go).');
  await ensurePermission();
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('Project ID belum ada. Jalankan npx eas-cli@latest init dan ikuti README.');
  return (await Notifications.getExpoPushTokenAsync({projectId})).data;
}
