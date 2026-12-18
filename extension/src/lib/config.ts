/** Set when building (WXT_API_URL, WXT_DASHBOARD_URL); the defaults are for local use. */
export const API_URL: string = import.meta.env.WXT_API_URL || 'http://localhost:8080';
export const DASHBOARD_URL: string = import.meta.env.WXT_DASHBOARD_URL || 'http://localhost:3000';
