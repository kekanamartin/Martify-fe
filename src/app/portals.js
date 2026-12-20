/**
 * Navigation for every portal (back-office role). The sidebar items, header badge
 * and footer text come from the Stitch screens for that role.
 * Paths must match src/app/routeManifest.js.
 */

export const portals = {
  account: {
    label: 'My Account',
    home: '/account',
    sections: [
      {
        title: 'Overview',
        items: [
          { to: '/account', icon: 'dashboard', label: 'Account Dashboard', end: true },
          { to: '/account/profile', icon: 'person', label: 'Profile' },
          { to: '/account/addresses', icon: 'location_on', label: 'Delivery Addresses' },
        ],
      },
      {
        title: 'Orders & Returns',
        items: [
          { to: '/account/orders', icon: 'package_2', label: 'My Orders' },
          { to: '/account/returns', icon: 'assignment_return', label: 'Return Requests' },
          { to: '/account/refunds', icon: 'currency_exchange', label: 'Refund History' },
          { to: '/account/invoices', icon: 'receipt_long', label: 'Invoices' },
        ],
      },
      {
        title: 'Saved & Wallet',
        items: [
          { to: '/account/wishlist', icon: 'favorite', label: 'Wishlist' },
          { to: '/account/wallet', icon: 'account_balance_wallet', label: 'Martify Wallet' },
          { to: '/account/reviews', icon: 'rate_review', label: 'My Reviews' },
        ],
      },
      {
        title: 'Help',
        items: [
          { to: '/account/tickets', icon: 'support_agent', label: 'Support Tickets' },
          { to: '/account/notifications', icon: 'notifications', label: 'Notifications' },
        ],
      },
    ],
  },

  vendor: {
    label: 'Vendor Central',
    home: '/vendor',
    user: { icon: 'verified', name: 'Vendor Central' },
    footer: '© 2026 Martify Vendor Central',
    sections: [
      {
        title: 'Overview',
        items: [
          { to: '/vendor', icon: 'dashboard', label: 'Dashboard', end: true },
          { to: '/vendor/reports', icon: 'bar_chart', label: 'Reports' },
          { to: '/vendor/reports/all', icon: 'summarize', label: 'Business Reports' },
        ],
      },
      {
        title: 'Catalogue',
        items: [
          { to: '/vendor/products', icon: 'inventory_2', label: 'Products' },
          { to: '/vendor/inventory', icon: 'warehouse', label: 'Inventory' },
          { to: '/vendor/pricing', icon: 'sell', label: 'Pricing & Promos' },
        ],
      },
      {
        title: 'Orders & Fulfilment',
        items: [
          { to: '/vendor/orders', icon: 'shopping_cart', label: 'Incoming Orders' },
          { to: '/vendor/inbound-shipments', icon: 'local_shipping', label: 'Inbound Shipments' },
          { to: '/vendor/warehouses', icon: 'warehouse', label: 'Martify Warehouses' },
          { to: '/vendor/shipping', icon: 'tune', label: 'Shipping Settings' },
          { preview: true, to: '/vendor/returns', icon: 'assignment_return', label: 'Returns' },
          { to: '/vendor/reviews', icon: 'star', label: 'Customer Reviews' },
        ],
      },
      {
        title: 'Finance & Business',
        items: [
          { to: '/vendor/wallet', icon: 'account_balance_wallet', label: 'Vendor Wallet' },
          { to: '/vendor/commissions', icon: 'receipt_long', label: 'Commissions' },
          { to: '/vendor/payouts', icon: 'payments', label: 'Payouts' },
          { to: '/vendor/refunds', icon: 'currency_exchange', label: 'Refunds' },
          { to: '/vendor/profile', icon: 'business', label: 'Business Profile' },
        ],
      },
    ],
  },

  admin: {
    label: 'Admin Control',
    home: '/admin',
    user: { icon: 'shield_person', name: 'Admin' },
    headerLinks: [{ to: '/', icon: 'open_in_new', label: 'Public Store' }],
    footer: '© 2026 Martify Admin Control',
    footerLink: { to: '/admin/audit-logs', label: 'System Audit Logs' },
    sections: [
      {
        title: 'Core',
        items: [
          { to: '/admin', icon: 'dashboard', label: 'Dashboard Overview', end: true },
          { to: '/admin/orders', icon: 'shopping_bag', label: 'Orders' },
          { to: '/admin/returns', icon: 'assignment_return', label: 'Returns' },
          { to: '/admin/customers', icon: 'group', label: 'Customers' },
          { to: '/admin/support', icon: 'support_agent', label: 'Customer Support' },
        ],
      },
      {
        title: 'Catalogue & Vendors',
        items: [
          { to: '/admin/products', icon: 'inventory_2', label: 'Products & Approvals' },
          { to: '/admin/categories', icon: 'category', label: 'Categories' },
          { to: '/admin/brands', icon: 'sell', label: 'Brands' },
          { to: '/admin/vendors', icon: 'store', label: 'Vendors' },
          { to: '/admin/reviews', icon: 'rate_review', label: 'Reviews' },
          { to: '/admin/promotions', icon: 'local_offer', label: 'Promotions & Coupons' },
        ],
      },
      {
        title: 'Logistics Network',
        items: [
          { to: '/admin/logistics', icon: 'monitoring', label: 'Logistics Dashboard' },
          { to: '/admin/warehouses', icon: 'warehouse', label: 'Warehouses' },
          { to: '/admin/distribution-centres', icon: 'hub', label: 'Distribution Centres' },
          { to: '/admin/retail-points', icon: 'storefront', label: 'Retail Points' },
          { to: '/admin/transfers', icon: 'swap_horiz', label: 'Stock Transfers' },
          { to: '/admin/inventory', icon: 'inventory', label: 'Inventory Reports' },
          { to: '/admin/shipments', icon: 'local_shipping', label: 'Shipments' },
          { to: '/admin/delivery-partners', icon: 'two_wheeler', label: 'Drivers' },
          { to: '/admin/shipday', icon: 'api', label: 'Shipday' },
        ],
      },
      {
        title: 'Finance',
        items: [
          { to: '/admin/finance', icon: 'monitoring', label: 'Finance Dashboard' },
          { to: '/admin/payments', icon: 'credit_card', label: 'Payments' },
          { to: '/admin/refunds', icon: 'currency_exchange', label: 'Refunds & Disputes' },
          { to: '/admin/ledger', icon: 'menu_book', label: 'Ledger' },
          { to: '/admin/wallets/martify', icon: 'account_balance', label: 'Martify Wallet' },
          { to: '/admin/wallets/customers', icon: 'account_balance_wallet', label: 'Customer Wallets' },
          { to: '/admin/wallets/vendors', icon: 'account_balance_wallet', label: 'Vendor Wallets' },
          { to: '/admin/wallets/retail-points', icon: 'account_balance_wallet', label: 'Retail Point Wallets' },
          { to: '/admin/wallets/delivery-partners', icon: 'account_balance_wallet', label: 'Delivery Partner Wallets' },
          { to: '/admin/settings', icon: 'tune', label: 'Commercial Settings' },
          { to: '/admin/commissions', icon: 'percent', label: 'Commission Rules' },
          { to: '/admin/payouts', icon: 'payments', label: 'Payouts' },
          { to: '/admin/reports', icon: 'bar_chart', label: 'Sales Report' },
          { to: '/admin/reports/all', icon: 'summarize', label: 'Business Reports' },
        ],
      },
      {
        title: 'Governance',
        items: [
          { to: '/admin/staff', icon: 'admin_panel_settings', label: 'Staff & Permissions' },
          { to: '/admin/retention', icon: 'auto_delete', label: 'Data Retention' },
          { to: '/admin/website-settings', icon: 'web', label: 'Website Settings' },
          { to: '/admin/notification-templates', icon: 'mail', label: 'Notification Templates' },
          { to: '/admin/integrations', icon: 'api', label: 'API Integrations' },
          { to: '/admin/audit-logs', icon: 'history', label: 'Audit Logs' },
        ],
      },
    ],
  },

  warehouse: {
    label: 'Warehouse Ops',
    home: '/warehouse',
    user: { icon: 'warehouse', name: 'Warehouse' },
    footer: '© 2026 Martify Warehouse Operations',
    sections: [
      {
        title: 'Fulfilment',
        items: [
          { to: '/warehouse', icon: 'dashboard', label: 'Dashboard', end: true },
          { to: '/warehouse/picking', icon: 'shopping_basket', label: 'Picking', perm: ['warehouse.fulfil'] },
          { to: '/warehouse/packing', icon: 'package_2', label: 'Packing', perm: ['warehouse.fulfil'] },
          { to: '/warehouse/dispatch', icon: 'local_shipping', label: 'Dispatch', perm: ['warehouse.fulfil'] },
          { to: '/warehouse/manifests', icon: 'list_alt', label: 'Manifests' },
        ],
      },
      {
        title: 'Stock',
        items: [
          { to: '/warehouse/incoming', icon: 'move_to_inbox', label: 'Inbound Shipments', perm: ['warehouse.inbound', 'warehouse.manage'] },
          { to: '/warehouse/inventory', icon: 'inventory_2', label: 'Stock & Movements' },
          { to: '/warehouse/adjustments', icon: 'tune', label: 'Stock Adjustments', perm: ['warehouse.manage'] },
          { to: '/warehouse/transfers', icon: 'swap_horiz', label: 'Stock Transfers', perm: ['warehouse.manage', 'warehouse.inbound'] },
          { to: '/warehouse/returns', icon: 'assignment_return', label: 'Returns', perm: ['warehouse.inbound'] },
          { to: '/warehouse/reports', icon: 'bar_chart', label: 'Reports', perm: ['reports.inventory'] },
        ],
      },
    ],
  },

  dc: {
    label: 'Distribution Centre',
    home: '/dc',
    user: { icon: 'hub', name: 'Distribution Centre' },
    footer: '© 2026 Martify Distribution Centre',
    sections: [
      {
        title: 'Parcel Flow',
        items: [
          { to: '/dc', icon: 'dashboard', label: 'Dashboard', end: true },
          { to: '/dc/incoming', icon: 'move_to_inbox', label: 'Incoming & Scan-in' },
          { to: '/dc/scanning', icon: 'qr_code_scanner', label: 'Sorting & Allocation' },
          { to: '/dc/manifests', icon: 'local_shipping', label: 'Manifests' },
        ],
      },
      {
        title: 'Reports',
        items: [
          { to: '/dc/returns', icon: 'assignment_return', label: 'Returns & Refunds' },
          { to: '/dc/discrepancies', icon: 'report_problem', label: 'Discrepancies' },
          { to: '/dc/reports', icon: 'bar_chart', label: 'Performance' },
        ],
      },
    ],
  },

  retail: {
    label: 'Retail Point',
    home: '/retail-point',
    user: { icon: 'storefront', name: 'Retail Point' },
    footer: '© 2026 Martify Retail Point Network',
    sections: [
      {
        title: 'Parcels',
        items: [
          { to: '/retail-point', icon: 'dashboard', label: 'Dashboard', end: true },
          { to: '/retail-point/incoming', icon: 'move_to_inbox', label: 'Receive Parcels' },
          { to: '/retail-point/ready', icon: 'inventory', label: 'Ready for Collection' },
          { to: '/retail-point/collection', icon: 'qr_code_scanner', label: 'Customer Collection' },
          { to: '/retail-point/outgoing', icon: 'outbox', label: 'To Return' },
          { to: '/retail-point/returns', icon: 'assignment_return', label: 'Customer Returns' },
        ],
      },
      {
        title: 'Fees',
        items: [{ to: '/retail-point/transactions', icon: 'receipt_long', label: 'Fee Records' }, { to: '/retail-point/earnings', icon: 'account_balance_wallet', label: 'Earnings' }],
      },
    ],
  },

  delivery: {
    label: 'Driver',
    home: '/delivery',
    headerLinks: [{ to: '/staff/profile', label: 'Profile' }],
    footer: '© 2026 Martify Delivery Network',
    sections: [
      {
        title: 'Today',
        items: [{ to: '/delivery', icon: 'local_shipping', label: 'My Tasks', end: true }, { to: '/delivery/earnings', icon: 'account_balance_wallet', label: 'Earnings' }],
      },
    ],
  },

  shared: {
    label: 'Account Settings',
    home: '/staff/profile',
    headerLinks: [{ to: '/staff/notifications', label: 'Notifications' }],
    footer: '© 2026 Martify Platform',
    footerLink: { to: '/staff/notifications', label: 'Notifications' },
    sections: [],
  },
};
