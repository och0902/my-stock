export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export function getStoredUserInfo() {
   try {
      const raw = localStorage.getItem('userInfo');
      return raw ? JSON.parse(raw) : null;
   } catch {
      return null;
   }
}

export function clearStoredUserInfo() {
   localStorage.removeItem('userInfo');
}

export function getWebSocketUrl(token) {
   const encodedToken = encodeURIComponent(token || '');
   if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
      const url = new URL(API_BASE_URL);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      url.pathname = `${url.pathname.replace(/\/$/, '')}/ws`;
      url.search = `token=${encodedToken}`;
      return url.toString();
   }
   const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
   return `${protocol}//${window.location.host}${API_BASE_URL}/ws?token=${encodedToken}`;
}
