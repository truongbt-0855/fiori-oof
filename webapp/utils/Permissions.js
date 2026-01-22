sap.ui.define([], function () {
  'use strict';

  return {
    /**
     * Define route permissions mapping
     * Key: route name
     * Value: array of roles that can access the route
     */
    ROUTE_PERMISSIONS: {
      'list_so': ['Admin', 'Customer', 'Dealer', 'SalesRep', 'SalesManager', 'FinanceOfficer', 'CreditOfficer'],
      'create_so': ['Admin', 'Customer', 'Dealer', 'SalesRep', 'SalesManager', 'FinanceOfficer', 'CreditOfficer'],
      'sales_area_list': ['Admin'],
      'user_list': ['Admin'],
      'role_list': ['Admin']
    },

    /**
     * Roles that can access Sales Order features
     */
    SALES_ORDER_ROLES: ['Admin', 'Customer', 'Dealer', 'SalesRep', 'SalesManager', 'FinanceOfficer', 'CreditOfficer'],

    /**
     * Admin only access
     */
    ADMIN_ONLY: ['Admin'],

    /**
     * Check if a role has permission for a route
     * @param {string} routeName - Route name
     * @param {array} userRoles - User's roles
     * @returns {boolean} true if user has permission
     */
    hasRoutePermission: function(routeName, userRoles) {
      const requiredRoles = this.ROUTE_PERMISSIONS[routeName];
      if (!requiredRoles) {
        return true; // No permission required for this route
      }

      return userRoles.some(role => requiredRoles.includes(role));
    }
  };
});
