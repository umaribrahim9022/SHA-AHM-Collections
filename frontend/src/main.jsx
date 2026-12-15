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
  document.documentElement.classList.toggle(
    'dark',
    localStorage.getItem('shaahm-theme') === 'dark'
  );

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err?.message || err);
      });
    });
  }
}

createRoot(document.getElementById('root')).render(

    <Provider store={store}>
      <App />
    </Provider>

)