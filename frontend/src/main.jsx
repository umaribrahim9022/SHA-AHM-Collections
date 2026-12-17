import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './Store/store.js'
import { clearCredentials } from './Slice/AuthSlice.js'
import { setupAuthInterceptor } from './utils/apiClient.js'
import { initAnalytics } from './utils/analytics.js'
import './index.css'
import App from './App.jsx'

initAnalytics();
setupAuthInterceptor(() => {
  store.dispatch(clearCredentials());
});

if (typeof window !== 'undefined') {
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