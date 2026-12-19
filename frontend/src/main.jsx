import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './Store/store.js'
import { clearCredentials } from './Slice/AuthSlice.js'
import { setupAuthInterceptor } from './utils/apiClient.js'
import { initAnalytics } from './utils/analytics.js'
import './index.css'
import App from './App.jsx'

setupAuthInterceptor(() => {
  store.dispatch(clearCredentials());
});

if (typeof window !== 'undefined') {
  const scheduleAnalytics = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => initAnalytics(), { timeout: 3000 });
    } else {
      window.setTimeout(() => initAnalytics(), 2000);
    }
  };
  if (document.readyState === 'complete') {
    scheduleAnalytics();
  } else {
    window.addEventListener('load', scheduleAnalytics, { once: true });
  }
  document.documentElement.classList.remove('dark');
  localStorage.removeItem('shaahm-theme');

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      if (import.meta.env.PROD) {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('Service worker registration skipped:', err?.message || err);
        });
      } else {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => reg.unregister());
        });
        if ('caches' in window) {
          window.caches.keys().then((keys) => {
            keys.forEach((key) => window.caches.delete(key));
          });
        }
      }
    });
  }
}

createRoot(document.getElementById('root')).render(

    <Provider store={store}>
      <App />
    </Provider>

)