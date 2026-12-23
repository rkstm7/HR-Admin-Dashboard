import { ROLES } from './roles';

/**
 * NAVIGATION CONFIG — Delhivery HR & Operations Admin Panel
 * SVG icon path strings, labels, routes, and role visibility.
 */

export const NAV_ITEMS = [
  {
    group: 'Main',
    items: [
      {
        label: 'Dashboard',
        to:    '/dashboard',
        icon:  'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE, ROLES.JUMBO_LOADER],
      },
    ],
  },
  {
    group: 'HR Operations',
    items: [
      {
        label: 'Center Management',
        to:    '/center-management',
        icon:  'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
        children: [
          {
            label: 'Center Name',
            to:    '/center-management/centers',
            icon:  'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
          {
            label: 'Shift Time',
            to:    '/center-management/shifts',
            icon:  'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
          {
            label: 'Contact Details',
            to:    '/center-management/contacts',
            icon:  'M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0M19.293 17.293A9 9 0 1112 3a9 9 0 017.293 14.293z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
        ],
      },
      {
        label: 'Attendance',
        to:    '/attendance',
        icon:  'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE],
        children: [
          {
            label: 'FE Attendance',
            to:    '/attendance/fe',
            icon:  'M16 7a4 4 0 11-8 0 4 4 0 018 0M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE],
          },
          {
            label: 'JL Attendance',
            to:    '/attendance/jl',
            icon:  'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
        ],
      },
      {
        label: 'Task Tracker',
        to:    '/operations',
        icon:  'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE],
      },
      {
        label: 'Billing & Expenses',
        to:    '/billing',
        icon:  'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
        children: [
          {
            label: 'Vendor Bill',
            to:    '/billing/vendor-bill',
            icon:  'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
          {
            label: 'Other Expense',
            to:    '/billing/other-expense',
            icon:  'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
        ],
      },
    ],
  },
  {
    group: 'Support & Helpdesk',
    items: [
      {
        label: 'Support & Helpdesk',
        to:    '/support',
        icon:  'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE, ROLES.JUMBO_LOADER],
        children: [
          {
            label: 'All Requests',
            to:    '/support/all-requests',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
          {
            label: 'FE Support',
            to:    '/support/fe-requests',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE],
          },
          {
            label: 'JL Support',
            to:    '/support/jl-requests',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.JUMBO_LOADER],
          },
          {
            label: 'Resolved Requests',
            to:    '/support/resolved',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR],
          },
          {
            label: 'Public Links',
            to:    '/support/public-links',
            roles: [ROLES.ADMIN, ROLES.EXECUTIVE],
          },
        ],
      },
    ],
  },
  {
    group: 'Analytics',
    items: [
      {
        label: 'Reports',
        to:    '/reports',
        icon:  'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
        roles: [ROLES.ADMIN, ROLES.EXECUTIVE],
      },
    ],
  },
  {
    group: 'System',
    items: [
      {
        label: 'User Management',
        to:    '/users',
        icon:  'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
        roles: [ROLES.ADMIN],
      },
      {
        label: 'Roles & Permissions',
        to:    '/roles',
        icon:  'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z',
        roles: [ROLES.ADMIN],
      },
      {
        label: 'Settings',
        to:    '/settings',
        icon:  'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
        roles: [ROLES.ADMIN],
      },
    ],
  },
];
