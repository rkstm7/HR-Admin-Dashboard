/**
/**
 * Google Apps Script — Data Layer
 * All requests use GET with query params to avoid CORS preflight.
 *
 * URL priority (highest → lowest):
 *   1. localStorage key 'gsheet_api_url'  — set via Settings → Data Integration
 *   2. VITE_GSHEET_API_KEY in .env        — build-time default
 */

import { EXTENDED_PERMISSIONS, ROLE_META } from '../config/roles';

const LS_KEY = 'gsheet_api_url';
const ENV_URL = import.meta.env.VITE_GSHEET_API_KEY || '';

/** Always returns the latest URL — localStorage overrides .env */
export function getApiUrl() {
  try {
    return localStorage.getItem(LS_KEY) || ENV_URL;
  } catch {
    return ENV_URL;
  }
}

/** Save a new URL to localStorage so all future API calls use it */
export function setApiUrl(url) {
  try {
    localStorage.setItem(LS_KEY, url.trim());
  } catch {}
}

// ─── Core request helper ──────────────────────────────────────

async function scriptCall(params = {}) {
  const BASE_URL = getApiUrl();
  if (!BASE_URL) throw new Error('Google Sheet URL not configured. Go to Settings → Data Integration to connect.');
  const qs  = new URLSearchParams(params).toString();
  const url = `${BASE_URL}?${qs}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const text = await res.text();
  try { return JSON.parse(text); }
  catch { throw new Error(`Bad response: ${text.slice(0, 120)}`); }
}

// ─────────────────────────────────────────────────────────────
//  ROLES
// ─────────────────────────────────────────────────────────────

// Fallback: system roles from config (used when sheet is empty)
const SYSTEM_ROLES = Object.entries(ROLE_META).map(([key, meta]) => ({
  key,
  label:       meta.label,
  description: meta.description || '',
  color:       { admin:'red', executive:'purple', supervisor:'blue', field_executive:'green', jumbo_loader:'orange' }[key] || 'grey',
  active:      true,
  permissions: EXTENDED_PERMISSIONS[key] || {},
}));

export async function fetchRoles() {
  try {
    const data = await scriptCall({ action: 'getRoles' });
    if (Array.isArray(data) && data.length > 0) {
      return data.map(r => ({
        ...r,
        active: r.active !== false && r.active !== 'false',
        permissions: typeof r.permissions === 'string'
          ? JSON.parse(r.permissions || '{}')
          : (r.permissions || {}),
      }));
    }
    return SYSTEM_ROLES;
  } catch (e) {
    console.error('fetchRoles:', e.message);
    return SYSTEM_ROLES;
  }
}

export async function saveRole(roleData) {
  const payload = {
    ...roleData,
    permissions: JSON.stringify(roleData.permissions || {}),
    active: (roleData.active === true || roleData.active === 'true') ? 'true' : 'false',
  };
  const res = await scriptCall({ action: 'saveRole', data: JSON.stringify(payload) });
  if (res?.success === false) throw new Error(res.error || 'Save role failed');
  return res;
}

export async function deleteRole(key) {
  const res = await scriptCall({ action: 'deleteRole', key });
  if (res?.success === false) throw new Error(res.error || 'Delete role failed');
  return res;
}

export async function fetchActiveRoles() {
  const roles = await fetchRoles();
  return roles.filter(r => r.active !== false && r.active !== 'false');
}

// ─────────────────────────────────────────────────────────────
//  USERS
// ─────────────────────────────────────────────────────────────

export async function fetchUsers() {
  try {
    const data = await scriptCall({ action: 'getUsers' });
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.users)) return data.users;
    return [];
  } catch (e) {
    console.error('fetchUsers:', e.message);
    return [];
  }
}

export async function addUser(userData) {
  const res = await scriptCall({ action: 'addUser', data: JSON.stringify(userData) });
  if (res?.success === false) throw new Error(res.error || 'Add user failed');
  return res;
}

export async function updateUser(userData) {
  const res = await scriptCall({ action: 'updateUser', data: JSON.stringify(userData) });
  if (res?.success === false) throw new Error(res.error || 'Update user failed');
  return res;
}

export async function deleteUser(email) {
  const res = await scriptCall({ action: 'deleteUser', email });
  if (res?.success === false) throw new Error(res.error || 'Delete user failed');
  return res;
}

export async function updateUserPermissions(email, permissions) {
  const res = await scriptCall({ action: 'updatePermissions', email, permissions: JSON.stringify(permissions) });
  if (res?.success === false) throw new Error(res.error || 'Update permissions failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  AUTH
// ─────────────────────────────────────────────────────────────

export async function loginWithGSheet(email, password) {
  const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
  const adminPass  = import.meta.env.VITE_ADMIN_PASSWORD;

  if (adminEmail && adminPass &&
      email.toLowerCase() === adminEmail.toLowerCase() &&
      password === adminPass) {
    return { email: adminEmail, name: 'Rohit Singh', role: 'admin', phone: '', active: 'true' };
  }

  const users = await fetchUsers();
  const match = users.find(u =>
    u.email?.toLowerCase() === email.toLowerCase() &&
    u.password === password &&
    u.active !== 'false'
  );
  if (!match) throw new Error('Invalid email or password.');
  const { password: _, ...safeUser } = match;
  return safeUser;
}

// ─────────────────────────────────────────────────────────────
//  DASHBOARD DATA
// ─────────────────────────────────────────────────────────────

const MOCK_ATTENDANCE = [
  { date:'16 Dec', present:30, absent:2, mismatch:1, pending:1 },
  { date:'17 Dec', present:31, absent:2, mismatch:0, pending:1 },
  { date:'18 Dec', present:32, absent:1, mismatch:1, pending:0 },
  { date:'19 Dec', present:31, absent:2, mismatch:1, pending:0 },
  { date:'20 Dec', present:32, absent:1, mismatch:1, pending:0 },
  { date:'21 Dec', present:31, absent:2, mismatch:0, pending:1 },
  { date:'22 Dec', present:32, absent:1, mismatch:1, pending:0 },
];

export async function fetchAttendance() {
  try {
    const data = await scriptCall({ action: 'getAttendance' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        date: r.date || '', present: Number(r.present)||0,
        absent: Number(r.absent)||0, mismatch: Number(r.mismatch)||0, pending: Number(r.pending)||0,
      }));
    }
    return MOCK_ATTENDANCE;
  } catch { return MOCK_ATTENDANCE; }
}

const MOCK_MANPOWER = { total:48, present:34, pendingAttendance:6, activeCenters:6, fe:32, jl:16 };

export async function fetchManpower() {
  try {
    const data = await scriptCall({ action: 'getManpower' });
    if (data && typeof data === 'object' && !Array.isArray(data) && data.total) {
      return {
        total:             Number(data.total)             || MOCK_MANPOWER.total,
        present:           Number(data.present)           || MOCK_MANPOWER.present,
        pendingAttendance: Number(data.pendingAttendance) || MOCK_MANPOWER.pendingAttendance,
        activeCenters:     Number(data.activeCenters)     || MOCK_MANPOWER.activeCenters,
        fe:                Number(data.fe)                || MOCK_MANPOWER.fe,
        jl:                Number(data.jl)                || MOCK_MANPOWER.jl,
      };
    }
    return MOCK_MANPOWER;
  } catch { return MOCK_MANPOWER; }
}

const MOCK_CENTERS = [
  { name:'Jodhpur Main',   fe:6, jl:2, marked:7, status:'Active' },
  { name:'Jaipur Hub',     fe:5, jl:3, marked:7, status:'Active' },
  { name:'Pune Central',   fe:6, jl:2, marked:6, status:'Active' },
  { name:'Udaipur Center', fe:5, jl:3, marked:6, status:'Active' },
];

export async function fetchCenters() {
  try {
    const data = await scriptCall({ action: 'getCenters' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        name: r.name||'', fe: Number(r.fe)||0, jl: Number(r.jl)||0,
        marked: Number(r.marked)||0, status: r.status||'Active',
      }));
    }
    return MOCK_CENTERS;
  } catch { return MOCK_CENTERS; }
}

const MOCK_TASKS = [
  { title:'Reconcile biometric records', status:'Pending',     icon:'🔄' },
  { title:'Review FM deployment',        status:'In Progress', icon:'📋' },
  { title:'Update JL shift roster',      status:'Completed',   icon:'✅' },
];

export async function fetchTasks() {
  try {
    const data = await scriptCall({ action: 'getTasks' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({ title: r.title||'', status: r.status||'Pending', icon: r.icon||'📋' }));
    }
    return MOCK_TASKS;
  } catch { return MOCK_TASKS; }
}

// ─────────────────────────────────────────────────────────────
//  JL MASTER — CRUD
// ─────────────────────────────────────────────────────────────

export async function fetchJLMaster() {
  try {
    const data = await scriptCall({ action: 'getJLMaster' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        employeeId:    r.employeeid    || r.employeeId    || '',
        name:          r.name          || '',
        center:        r.center        || '',
        shift:         r.shift         || '',
        manpowerOwner: r.manpowerowner || r.manpowerOwner || '',
        status:        r.status        || 'Active',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchJLMaster:', e.message);
    return [];
  }
}

export async function addJLEmployee(data) {
  const res = await scriptCall({ action: 'addJLEmployee', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add JL employee failed');
  return res;
}

export async function updateJLEmployee(data) {
  const res = await scriptCall({ action: 'updateJLEmployee', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update JL employee failed');
  return res;
}

export async function deleteJLEmployee(id) {
  const res = await scriptCall({ action: 'deleteJLEmployee', employeeId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete JL employee failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  JL ATTENDANCE
// ─────────────────────────────────────────────────────────────

export async function fetchJLAttendance(date) {
  try {
    const params = { action: 'getJLAttendance' };
    if (date) params.date = date;
    const data = await scriptCall(params);
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        date:          r.date          || '',
        employeeId:    r.employeeid    || r.employeeId    || '',
        name:          r.name          || '',
        center:        r.center        || '',
        shift:         r.shift         || '',
        manpowerOwner: r.manpowerowner || r.manpowerOwner || '',
        manual:        r.manual        || 'false',
        biometric:     r.biometric     || 'false',
        type:          r.type          || 'regular',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchJLAttendance:', e.message);
    return [];
  }
}

export async function markJLAttendance(data) {
  const res = await scriptCall({ action: 'markJLAttendance', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Mark attendance failed');
  return res;
}

export async function addAdhocJL(data) {
  const res = await scriptCall({ action: 'addAdhocJL', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add ad-hoc worker failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  CENTER MANAGEMENT
// ─────────────────────────────────────────────────────────────

export async function fetchCenterDirectory() {
  try {
    const data = await scriptCall({ action: 'getCenterDirectory' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        centerId:   r.centerid   || r.centerId   || '',
        name:       r.name       || '',
        centerCode: r.centercode || r.centerCode || '',
        city:       r.city       || '',
        state:      r.state      || '',
        address:    r.address    || '',
        status:     r.status     || 'Active',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchCenterDirectory:', e.message);
    return [];
  }
}

export async function addCenter(data) {
  const res = await scriptCall({ action: 'addCenter', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add center failed');
  return res;
}

export async function updateCenter(data) {
  const res = await scriptCall({ action: 'updateCenter', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update center failed');
  return res;
}

export async function deleteCenter(centerId) {
  const res = await scriptCall({ action: 'deleteCenter', centerId });
  if (res?.success === false) throw new Error(res.error || 'Delete center failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  SHIFT TIMINGS
// ─────────────────────────────────────────────────────────────

export async function fetchShiftTimings() {
  try {
    const data = await scriptCall({ action: 'getShiftTimings' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        id:         r.id         || '',
        center:     r.center     || '',
        shift:      r.shift      || '',
        startTime:  r.starttime  || r.startTime  || '',
        endTime:    r.endtime    || r.endTime    || '',
        breakMin:   r.breakmin   || r.breakMin   || '',
        graceMin:   r.gracemin   || r.graceMin   || '',
        nextDay:    r.nextday    || r.nextDay    || 'false',
        status:     r.status     || 'Active',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchShiftTimings:', e.message);
    return [];
  }
}

export async function saveShiftTiming(data) {
  const res = await scriptCall({ action: 'saveShiftTiming', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Save shift timing failed');
  return res;
}

export async function updateShiftTiming(data) {
  const res = await scriptCall({ action: 'updateShiftTiming', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update shift timing failed');
  return res;
}

export async function deleteShiftTiming(id) {
  const res = await scriptCall({ action: 'deleteShiftTiming', id });
  if (res?.success === false) throw new Error(res.error || 'Delete shift timing failed');
  return res;
}

export async function fetchShiftNames() {
  try {
    const data = await scriptCall({ action: 'getShiftNames' });
    if (Array.isArray(data) && data.length) return data.map(r => r.name || r);
    return [];
  } catch (e) {
    console.error('fetchShiftNames:', e.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
//  CONTACT DETAILS
// ─────────────────────────────────────────────────────────────

export async function fetchContacts() {
  try {
    const data = await scriptCall({ action: 'getContacts' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        id:       r.id       || '',
        name:     r.name     || '',
        center:   r.center   || '',
        category: r.category || '',
        company:  r.company  || '',
        mobile:   r.mobile   || '',
        email:    r.email    || '',
        status:   r.status   || 'Active',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchContacts:', e.message);
    return [];
  }
}

export async function addContact(data) {
  const res = await scriptCall({ action: 'addContact', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add contact failed');
  return res;
}

export async function updateContact(data) {
  const res = await scriptCall({ action: 'updateContact', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update contact failed');
  return res;
}

export async function deleteContact(id) {
  const res = await scriptCall({ action: 'deleteContact', id });
  if (res?.success === false) throw new Error(res.error || 'Delete contact failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  PUBLIC LINKS
// ─────────────────────────────────────────────────────────────

export async function fetchPublicLinks() {
  try {
    const data = await scriptCall({ action: 'getPublicLinks' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        id:      r.id      || '',
        type:    r.type    || '',
        center:  r.center  || '',
        url:     r.url     || '',
        enabled: r.enabled !== 'false' && r.enabled !== false,
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchPublicLinks:', e.message);
    return [];
  }
}

export async function savePublicLink(data) {
  const res = await scriptCall({ action: 'savePublicLink', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Save public link failed');
  return res;
}

export async function togglePublicLink(id, enabled) {
  const res = await scriptCall({ action: 'togglePublicLink', id, enabled: String(enabled) });
  if (res?.success === false) throw new Error(res.error || 'Toggle public link failed');
  return res;
}

export async function fetchGlobalFormAccess() {
  try {
    const data = await scriptCall({ action: 'getGlobalFormAccess' });
    return {
      fe: data?.fe !== false && data?.fe !== 'false',
      jl: data?.jl !== false && data?.jl !== 'false',
    };
  } catch {
    return { fe: true, jl: true };
  }
}

export async function setGlobalFormAccess(type, enabled) {
  const res = await scriptCall({ action: 'setGlobalFormAccess', type, enabled: String(enabled) });
  if (res?.success === false) throw new Error(res.error || 'Set form access failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  FE MASTER — CRUD
// ─────────────────────────────────────────────────────────────

export async function fetchFEMaster() {
  try {
    const data = await scriptCall({ action: 'getFEMaster' });
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        employeeId:    r.employeeid    || r.employeeId    || '',
        name:          r.name          || '',
        center:        r.center        || '',
        department:    r.department    || '',
        shift:         r.shift         || '',
        manpowerOwner: r.manpowerowner || r.manpowerOwner || '',
        phone:         r.phone         || '',
        status:        r.status        || 'Active',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchFEMaster:', e.message);
    return [];
  }
}

export async function addFEEmployee(data) {
  const res = await scriptCall({ action: 'addFEEmployee', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add FE employee failed');
  return res;
}

export async function updateFEEmployee(data) {
  const res = await scriptCall({ action: 'updateFEEmployee', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update FE employee failed');
  return res;
}

export async function deleteFEEmployee(id) {
  const res = await scriptCall({ action: 'deleteFEEmployee', employeeId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete FE employee failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  FE ATTENDANCE
// ─────────────────────────────────────────────────────────────

export async function fetchFEAttendance(date) {
  try {
    const params = { action: 'getFEAttendance' };
    if (date) params.date = date;
    const data = await scriptCall(params);
    if (Array.isArray(data) && data.length) {
      return data.map(r => ({
        date:          r.date          || '',
        employeeId:    r.employeeid    || r.employeeId    || '',
        name:          r.name          || '',
        center:        r.center        || '',
        department:    r.department    || '',
        shift:         r.shift         || '',
        manpowerOwner: r.manpowerowner || r.manpowerOwner || '',
        manual:        r.manual        || 'false',
        biometric:     r.biometric     || 'false',
        type:          r.type          || 'regular',
      }));
    }
    return [];
  } catch (e) {
    console.error('fetchFEAttendance:', e.message);
    return [];
  }
}

export async function markFEAttendance(data) {
  const res = await scriptCall({ action: 'markFEAttendance', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Mark FE attendance failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  VENDOR BILLS
// ─────────────────────────────────────────────────────────────

export async function fetchVendorBills() {
  try {
    const data = await scriptCall({ action: 'getVendorBills' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchVendorBills:', e.message);
    return [];
  }
}

export async function addVendorBill(data) {
  const res = await scriptCall({ action: 'addVendorBill', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add vendor bill failed');
  return res;
}

export async function updateVendorBill(data) {
  const res = await scriptCall({ action: 'updateVendorBill', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update vendor bill failed');
  return res;
}

export async function deleteVendorBill(id) {
  const res = await scriptCall({ action: 'deleteVendorBill', billId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete vendor bill failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  OTHER EXPENSES
// ─────────────────────────────────────────────────────────────

export async function fetchOtherExpenses() {
  try {
    const data = await scriptCall({ action: 'getOtherExpenses' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchOtherExpenses:', e.message);
    return [];
  }
}

export async function addOtherExpense(data) {
  const res = await scriptCall({ action: 'addOtherExpense', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add expense failed');
  return res;
}

export async function updateOtherExpense(data) {
  const res = await scriptCall({ action: 'updateOtherExpense', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update expense failed');
  return res;
}

export async function deleteOtherExpense(id) {
  const res = await scriptCall({ action: 'deleteOtherExpense', expenseId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete expense failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  OPERATIONS TASKS
// ─────────────────────────────────────────────────────────────

export async function fetchOperationsTasks() {
  try {
    const data = await scriptCall({ action: 'getOperationsTasks' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchOperationsTasks:', e.message);
    return [];
  }
}

export async function addOperationsTask(data) {
  const res = await scriptCall({ action: 'addOperationsTask', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add task failed');
  return res;
}

export async function updateOperationsTask(data) {
  const res = await scriptCall({ action: 'updateOperationsTask', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update task failed');
  return res;
}

export async function deleteOperationsTask(id) {
  const res = await scriptCall({ action: 'deleteOperationsTask', taskId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete task failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  SUPPORT REQUESTS (ALL)
// ─────────────────────────────────────────────────────────────

export async function fetchSupportRequests() {
  try {
    const data = await scriptCall({ action: 'getSupportRequests' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchSupportRequests:', e.message);
    return [];
  }
}

export async function resolveSupportRequest(id, remarks) {
  const res = await scriptCall({ action: 'resolveSupportRequest', requestId: id, remarks });
  if (res?.success === false) throw new Error(res.error || 'Resolve request failed');
  return res;
}

export async function deleteSupportRequest(id) {
  const res = await scriptCall({ action: 'deleteSupportRequest', requestId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete request failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  SUPPORT DATE SANITIZER
// ─────────────────────────────────────────────────────────────

/** GSheet sometimes converts "23 Dec 2026" to a JS Date string.
 *  This pulls just the date part back as "23 Dec 2026". */
function sanitizeDate(val) {
  if (!val) return '';
  // Already clean "23 Dec 2026" format
  if (/^\d{1,2} [A-Za-z]{3} \d{4}$/.test(val.trim())) return val.trim();
  // ISO or JS Date string — parse and reformat
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
  } catch { /* fall through */ }
  return val;
}

// ─────────────────────────────────────────────────────────────
//  FE SUPPORT REQUESTS
// ─────────────────────────────────────────────────────────────

export async function fetchFESupportRequests() {
  try {
    const data = await scriptCall({ action: 'getFESupportRequests' });
    if (Array.isArray(data) && data.length)
      return data.map(r => ({ ...r, attendanceDate: sanitizeDate(r.attendanceDate) }));
    return [];
  } catch (e) {
    console.error('fetchFESupportRequests:', e.message);
    return [];
  }
}

export async function resolveFERequest(id, remarks) {
  const res = await scriptCall({ action: 'resolveFERequest', requestId: id, remarks });
  if (res?.success === false) throw new Error(res.error || 'Resolve FE request failed');
  return res;
}

export async function deleteFERequest(id) {
  const res = await scriptCall({ action: 'deleteFERequest', requestId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete FE request failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  JL SUPPORT REQUESTS
// ─────────────────────────────────────────────────────────────

export async function fetchJLSupportRequests() {
  try {
    const data = await scriptCall({ action: 'getJLSupportRequests' });
    if (Array.isArray(data) && data.length)
      return data.map(r => ({ ...r, attendanceDate: sanitizeDate(r.attendanceDate) }));
    return [];
  } catch (e) {
    console.error('fetchJLSupportRequests:', e.message);
    return [];
  }
}

export async function resolveJLRequest(id, remarks) {
  const res = await scriptCall({ action: 'resolveJLRequest', requestId: id, remarks });
  if (res?.success === false) throw new Error(res.error || 'Resolve JL request failed');
  return res;
}

export async function deleteJLRequest(id) {
  const res = await scriptCall({ action: 'deleteJLRequest', requestId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete JL request failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  RESOLVED REQUESTS
// ─────────────────────────────────────────────────────────────

export async function fetchResolvedRequests() {
  try {
    const data = await scriptCall({ action: 'getResolvedRequests' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchResolvedRequests:', e.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
//  DASHBOARD SUMMARY  (live stats for AdminDashboard)
// ─────────────────────────────────────────────────────────────

export async function fetchDashboardSummary(date, center) {
  try {
    const params = { action: 'getDashboardSummary' };
    if (date)                             params.date   = date;
    if (center && center !== 'All centers') params.center = center;
    const data = await scriptCall(params);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    return null;
  } catch (e) {
    console.error('fetchDashboardSummary:', e.message);
    return null;
  }
}

export async function fetchDashboardCenters(date, center) {
  try {
    const params = { action: 'getDashboardCenters' };
    if (date)                             params.date   = date;
    if (center && center !== 'All centers') params.center = center;
    const data = await scriptCall(params);
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchDashboardCenters:', e.message);
    return [];
  }
}

export async function fetchDashboardBilling(month, center) {
  try {
    const params = { action: 'getDashboardBilling' };
    if (month)                            params.month  = month;
    if (center && center !== 'All centers') params.center = center;
    const data = await scriptCall(params);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    return null;
  } catch (e) {
    console.error('fetchDashboardBilling:', e.message);
    return null;
  }
}

export async function fetchDashboardChart(date, center) {
  try {
    const params = { action: 'getDashboardChart' };
    if (date)                             params.date   = date;
    if (center && center !== 'All centers') params.center = center;
    const data = await scriptCall(params);
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchDashboardChart:', e.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
//  WORKSPACE SETTINGS
// ─────────────────────────────────────────────────────────────

export async function fetchWorkspaceSettings() {
  try {
    const data = await scriptCall({ action: 'getWorkspaceSettings' });
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    return {};
  } catch (e) {
    console.error('fetchWorkspaceSettings:', e.message);
    return {};
  }
}

export async function saveWorkspaceSettings(settings) {
  const res = await scriptCall({ action: 'saveWorkspaceSettings', data: JSON.stringify(settings) });
  if (res?.success === false) throw new Error(res.error || 'Save settings failed');
  return res;
}

export async function fetchAttendanceSettings() {
  try {
    const data = await scriptCall({ action: 'getAttendanceSettings' });
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    return {};
  } catch (e) {
    console.error('fetchAttendanceSettings:', e.message);
    return {};
  }
}

export async function saveAttendanceSettings(settings) {
  const res = await scriptCall({ action: 'saveAttendanceSettings', data: JSON.stringify(settings) });
  if (res?.success === false) throw new Error(res.error || 'Save attendance settings failed');
  return res;
}


// ─────────────────────────────────────────────────────────────
//  FIELD REPORTS
// ─────────────────────────────────────────────────────────────

export async function fetchFieldReports() {
  try {
    const data = await scriptCall({ action: 'getFieldReports' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchFieldReports:', e.message);
    return [];
  }
}

export async function addFieldReport(data) {
  const res = await scriptCall({ action: 'addFieldReport', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add field report failed');
  return res;
}

export async function updateFieldReport(data) {
  const res = await scriptCall({ action: 'updateFieldReport', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update field report failed');
  return res;
}

export async function deleteFieldReport(id) {
  const res = await scriptCall({ action: 'deleteFieldReport', reportId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete field report failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  INVENTORY
// ─────────────────────────────────────────────────────────────

export async function fetchInventory() {
  try {
    const data = await scriptCall({ action: 'getInventory' });
    if (Array.isArray(data) && data.length) return data;
    return [];
  } catch (e) {
    console.error('fetchInventory:', e.message);
    return [];
  }
}

export async function addInventoryItem(data) {
  const res = await scriptCall({ action: 'addInventoryItem', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Add inventory item failed');
  return res;
}

export async function updateInventoryItem(data) {
  const res = await scriptCall({ action: 'updateInventoryItem', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Update inventory item failed');
  return res;
}

export async function deleteInventoryItem(id) {
  const res = await scriptCall({ action: 'deleteInventoryItem', itemId: id });
  if (res?.success === false) throw new Error(res.error || 'Delete inventory item failed');
  return res;
}

// ─────────────────────────────────────────────────────────────
//  PUBLIC FORM SUBMISSIONS
// ─────────────────────────────────────────────────────────────

export async function submitFEPublicForm(data) {
  const res = await scriptCall({ action: 'submitFEPublicForm', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Submit FE form failed');
  return res;
}

export async function submitJLPublicForm(data) {
  const res = await scriptCall({ action: 'submitJLPublicForm', data: JSON.stringify(data) });
  if (res?.success === false) throw new Error(res.error || 'Submit JL form failed');
  return res;
}
