/** Where the backend and the dashboard are. `adb reverse` makes localhost reach your computer. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '');
export const DASHBOARD_URL = (process.env.EXPO_PUBLIC_DASHBOARD_URL || 'http://localhost:3000').replace(
  /\/$/,
  '',
);
