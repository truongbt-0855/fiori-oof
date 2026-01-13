// filepath: webapp/mixin/UserRolesMixin.js
sap.ui.define([], function () {
  'use strict';

  /**
   * Mixin for user roles related functionality
   */
  return {
    /**
     * Sort user roles according to predefined order and ensure all roles are present
     * @param {Array} aUserRoles - Array of user roles
     * @returns {Array} Sorted array with all roles in predefined order
     */
    sortUserRoles: function (aUserRoles) {
      // Define the predefined order - always display all roles
      const aRoleOrder = ['Customer', 'Dealer', 'SalesRep', 'SalesManager', 'FinanceOfficer', 'CreditOfficer'];

      // Create a map of existing user roles for quick lookup
      const oUserRolesMap = {};
      aUserRoles.forEach((oUserRole) => {
        if (oUserRole.role && oUserRole.role.name) {
          oUserRolesMap[oUserRole.role.name] = oUserRole;
        }
      });

      // Create full list with all roles in predefined order
      const aFullRoleList = aRoleOrder.map((sRoleName) => {
        if (oUserRolesMap[sRoleName]) {
          // User has this role, return the actual data
          return oUserRolesMap[sRoleName];
        }

        // User doesn't have this role, create empty placeholder
        return {
          role: {
            name: sRoleName
          },
          userSalesAreas: [],
          dealerIds: [],
          customerIds: [],
          soldToPartyId: undefined
        };
      });

      return aFullRoleList;
    }
  };
});
