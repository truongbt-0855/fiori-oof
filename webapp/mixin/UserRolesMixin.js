// filepath: webapp/mixin/UserRolesMixin.js
sap.ui.define([], function () {
  'use strict';

  /**
   * Mixin for user roles related functionality
   */
  return {
    /**
     * Sort user roles according to predefined order
     * Only includes roles that are actually assigned to the user
     * @param {Array} aUserRoles - Array of user roles
     * @returns {Array} Sorted array with only assigned roles in predefined order
     */
    sortUserRoles: function (aUserRoles) {
      // Define the predefined order for sorting
      const aRoleOrder = ['Admin', 'Customer', 'Dealer', 'SalesRep', 'SalesManager', 'FinanceOfficer', 'CreditOfficer'];

      // Create a map for order lookup
      const oRoleOrderMap = {};
      aRoleOrder.forEach((sRoleName, iIndex) => {
        oRoleOrderMap[sRoleName] = iIndex;
      });

      // Create a new array and sort (don't mutate original array)
      const aSortedRoles = [...aUserRoles].sort((a, b) => {
        const sRoleNameA = a.role && a.role.name ? a.role.name : '';
        const sRoleNameB = b.role && b.role.name ? b.role.name : '';

        const iOrderA = oRoleOrderMap[sRoleNameA] !== undefined ? oRoleOrderMap[sRoleNameA] : 999;
        const iOrderB = oRoleOrderMap[sRoleNameB] !== undefined ? oRoleOrderMap[sRoleNameB] : 999;

        return iOrderA - iOrderB;
      });

      return aSortedRoles;
    }
  };
});
