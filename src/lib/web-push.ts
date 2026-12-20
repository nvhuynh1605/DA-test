/**
 * Web Push phía trình duyệt: đăng ký service worker (/sw.js), xin quyền và tạo / huỷ PushSubscription.
 * Máy chủ chỉ lưu subscription của người đang đăng nhập (xem services/push.ts).
 */
import { API_URL } from './api';

const SW_URL = '/sw.js';

export function webPushSupported() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** Khoá VAPID base64url => Uint8Array cho applicationServerKey */
function toBytes(base64Url: string) {
  const base64 = base64Url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(base64Url.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

const sameKey = (a: ArrayBuffer | null, b: Uint8Array) =>
  a !== null && a.byteLength === b.byteLength && new Uint8Array(a).every((v, i) => v === b[i]);

export async function currentPushSubscription() {
  if (!webPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration(SW_URL);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export class PushPermissionError extends Error {}

/** Xin quyền + đăng ký; khoá máy chủ đã đổi => đăng ký lại. Trả về dạng JSON để gửi cho máy chủ. */
export async function enableWebPush(publicKey: string): Promise<PushSubscriptionJSON> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new PushPermissionError(permission);
  const registration = await navigator.serviceWorker.register(SW_URL);
  await navigator.serviceWorker.ready;
  const key = toBytes(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  return subscription.toJSON();
}

/** Huỷ đăng ký trên trình duyệt; trả về endpoint đã huỷ (để báo máy chủ) */
export async function disableWebPush() {
  const subscription = await currentPushSubscription();
  if (!subscription) return null;
  const { endpoint } = subscription;
  await subscription.unsubscribe();
  return endpoint;
}

/**
 * Đăng xuất: gỡ trình duyệt này khỏi tài khoản (dùng token TRƯỚC khi xoá phiên) rồi huỷ đăng ký,
 * để người đăng nhập sau trên cùng máy không nhận thông báo của người trước. Lỗi được bỏ qua.
 */
export async function detachWebPush(token: string | null) {
  try {
    const subscription = await currentPushSubscription();
    if (!subscription) return;
    if (token && API_URL) {
      await fetch(`${API_URL}/account/push/subscriptions`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
        keepalive: true,
      }).catch(() => undefined);
    }
    await subscription.unsubscribe();
  } catch {
    // không chặn đăng xuất
  }
}
