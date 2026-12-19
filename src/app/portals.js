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
          { preview: true, to: '/vendor/reports', icon: 'bar_chart', label: 'Reports' },
        ],
      },
      {
        title: 'Catalogue',
        items: [
          { to: '/vendor/products', icon: 'inventory_2', label: 'Products' },
          { to: '/vendor/inventory', icon: 'warehouse', label: 'Inventory' },
          { preview: true, to: '/vendor/pricing', icon: 'sell', label: 'Pricing & Promos' },
        ],
      },
      {
        title: 'Orders & Fulfilment',
        items: [
          { preview: true, to: '/vendor/orders', icon: 'shopping_cart', label: 'Incoming Orders' },
          { preview: true, to: '/vendor/send-stock', icon: 'local_shipping', label: 'Warehouse Inbound' },
          { to: '/vendor/shipping', icon: 'tune', label: 'Shipping Settings' },
          { preview: true, to: '/vendor/returns', icon: 'assignment_return', label: 'Returns' },
          { preview: true, to: '/vendor/reviews', icon: 'star', label: 'Customer Reviews' },
        ],
      },
      {
        title: 'Finance & Business',
        items: [
          { preview: true, to: '/vendor/wallet', icon: 'account_balance_wallet', label: 'Vendor Wallet' },
          { preview: true, to: '/vendor/commissions', icon: 'receipt_long', label: 'Commissions' },
          { preview: true, to: '/vendor/payouts', icon: 'payments', label: 'Payout Requests' },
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
          { to: '/admin/warehouses', icon: 'warehouse', label: 'Warehouses' },
          { to: '/admin/distribution-centres', icon: 'hub', label: 'Distribution Centres' },
          { to: '/admin/retail-points', icon: 'storefront', label: 'Retail Points' },
          { to: '/admin/inventory', icon: 'inventory', label: 'Inventory' },
          { to: '/admin/shipments', icon: 'local_shipping', label: 'Shipments' },
          { to: '/admin/delivery-partners', icon: 'two_wheeler', label: 'Delivery Partners' },
        ],
      },
      {
        title: 'Finance',
        items: [
          { to: '/admin/payments', icon: 'credit_card', label: 'Payments' },
          { to: '/admin/wallets/martify', icon: 'account_balance', label: 'Martify Wallet' },
          { to: '/admin/wallets/customers', icon: 'account_balance_wallet', label: 'Customer Wallets' },
          { to: '/admin/wallets/vendors', icon: 'account_balance_wallet', label: 'Vendor Wallets' },
          { to: '/admin/wallets/retail-points', icon: 'account_balance_wallet', label: 'Retail Point Wallets' },
          { to: '/admin/wallets/delivery-partners', icon: 'account_balance_wallet', label: 'Delivery Partner Wallets' },
          { to: '/admin/settings', icon: 'tune', label: 'Commercial Settings' },
          { to: '/admin/commissions', icon: 'percent', label: 'Commission Rules' },
          { to: '/admin/payouts', icon: 'payments', label: 'Payouts' },
          { to: '/admin/reports', icon: 'bar_chart', label: 'Reports' },
        ],
      },
      {
        title: 'Governance',
        items: [
          { to: '/admin/staff', icon: 'admin_panel_settings', label: 'Staff & Permissions' },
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
    user: { icon: 'warehouse', name: 'Gauteng Warehouse · WH-GP-01' },
    footer: '© 2026 Martify Warehouse Operations',
    sections: [
      {
        title: 'Operations',
        items: [
          { to: '/warehouse', icon: 'dashboard', label: 'Dashboard Overview', end: true },
          { to: '/warehouse/incoming', icon: 'move_to_inbox', label: 'Incoming Stock' },
          { to: '/warehouse/receiving', icon: 'qr_code_scanner', label: 'Stock Receiving (Scan)' },
          { to: '/warehouse/inventory', icon: 'inventory_2', label: 'Inventory' },
          { to: '/warehouse/allocation', icon: 'assignment_turned_in', label: 'Stock Allocation' },
          { to: '/warehouse/transfers', icon: 'swap_horiz', label: 'Stock Transfers' },
        ],
      },
      {
        title: 'Fulfilment',
        items: [
          { to: '/warehouse/picking', icon: 'shopping_basket', label: 'Picking' },
          { to: '/warehouse/packing', icon: 'package_2', label: 'Packing' },
          { to: '/warehouse/dispatch', icon: 'local_shipping', label: 'Dispatch' },
          { to: '/warehouse/returns', icon: 'assignment_return', label: 'Returns & Damaged' },
          { to: '/warehouse/adjustments', icon: 'tune', label: 'Stock Adjustments' },
          { to: '/warehouse/scanning', icon: 'barcode_scanner', label: 'Barcode Scanning' },
        ],
      },
      {
        title: 'Team',
        items: [
          { to: '/warehouse/staff', icon: 'badge', label: 'Staff Accounts' },
          { to: '/warehouse/reports', icon: 'bar_chart', label: 'Reports' },
        ],
      },
    ],
  },

  dc: {
    label: 'Distribution Centre',
    home: '/dc',
    user: { icon: 'hub', name: 'Johannesburg DC · DC-GP-01' },
    footer: '© 2026 Martify Distribution Centre',
    sections: [
      {
        title: 'Parcel Flow',
        items: [
          { to: '/dc', icon: 'dashboard', label: 'Dashboard Overview', end: true },
          { to: '/dc/incoming', icon: 'move_to_inbox', label: 'Incoming Shipments' },
          { to: '/dc/scanning', icon: 'qr_code_scanner', label: 'Scanning & Sorting' },
          { to: '/dc/shipment-allocation', icon: 'hub', label: 'Shipment Allocation' },
          { to: '/dc/route-allocation', icon: 'route', label: 'Retail & Delivery Allocation' },
          { to: '/dc/manifests', icon: 'local_shipping', label: 'Dispatch Manifests' },
          { to: '/dc/returns', icon: 'assignment_return', label: 'Returns Sorting' },
        ],
      },
      {
        title: 'Reports & Team',
        items: [
          { to: '/dc/discrepancies', icon: 'report_problem', label: 'Discrepancy Reports' },
          { to: '/dc/reports', icon: 'bar_chart', label: 'Performance Reports' },
          { to: '/dc/staff', icon: 'badge', label: 'Staff Accounts' },
        ],
      },
    ],
  },

  retail: {
    label: 'Retail Point #04',
    home: '/retail-point',
    user: { icon: 'storefront', name: 'Rosebank Corner Store' },
    footer: '© 2026 Martify Retail Point Network',
    sections: [
      {
        title: 'Parcels',
        items: [
          { to: '/retail-point', icon: 'dashboard', label: 'Dashboard Overview', end: true },
          { to: '/retail-point/incoming', icon: 'move_to_inbox', label: 'Incoming Parcels' },
          { to: '/retail-point/ready', icon: 'inventory', label: 'Ready for Collection' },
          { to: '/retail-point/collection', icon: 'qr_code_scanner', label: 'Customer Collection' },
          { to: '/retail-point/outgoing', icon: 'outbox', label: 'Outgoing Parcels' },
          { to: '/retail-point/returns', icon: 'assignment_return', label: 'Returns Acceptance' },
        ],
      },
      {
        title: 'Money & Team',
        items: [
          { to: '/retail-point/transactions', icon: 'receipt_long', label: 'Daily Transactions' },
          { to: '/retail-point/wallet', icon: 'account_balance_wallet', label: 'Wallet & Commissions' },
          { to: '/retail-point/staff', icon: 'badge', label: 'Staff Accounts' },
        ],
      },
    ],
  },

  delivery: {
    label: 'Delivery Partner',
    home: '/delivery',
    headerLinks: [
      { to: '/delivery/wallet', label: 'Earnings & Wallet' },
      { to: '/staff/profile', label: 'Profile' },
    ],
    footer: '© 2026 Martify Delivery Network',
    sections: [
      {
        title: 'Today',
        items: [
          { to: '/delivery', icon: 'local_shipping', label: 'Assigned Parcels', end: true },
          { to: '/delivery/parcel', icon: 'qr_code_scanner', label: 'Parcel Detail & Scan' },
          { to: '/delivery/proof', icon: 'draw', label: 'Proof of Delivery' },
          { to: '/delivery/failed', icon: 'report_problem', label: 'Failed Delivery Reasons' },
          { to: '/delivery/wallet', icon: 'account_balance_wallet', label: 'Earnings & Wallet' },
        ],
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
