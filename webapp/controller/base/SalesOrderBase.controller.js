sap.ui.define([
  '../BaseController',
  '../../utils/Permissions'
], function (BaseController, Permissions) {
  'use strict';

  return BaseController.extend('com.internal.oof.controller.base.SalesOrderBase', {

    // Các hàm formatter chung
    formatStatus: function (sStatus) {
      const statusMap = {
        '1': 'Draft',
        '2': 'Submitted',
        '3': 'Submit Failed',
        '4': 'In Approval',
        '5': 'Rejected',
        '6': 'Approved',
        '7': 'Creating in S4',
        '8': 'Created in S4',
        '9': 'Sync Failed',
        '11': 'Updated in S4',
        '12': 'Deleted in S4'
      };

      return statusMap[sStatus] || 'Unknown';
    },

    formatStatusState: function (sStatus) {
      const stateMap = {
        '1': 'Warning',
        '2': 'Success',
        '3': 'Error',
        '4': 'Information',
        '5': 'Error',
        '6': 'Success',
        '7': 'Information',
        '8': 'Success',
        '9': 'Error',
        '11': 'Success',
        '12': 'None'
      };

      return stateMap[sStatus] || 'None';
    },

    /**
     * Formatter to check if Edit button should be enabled
     * Only allow edit for status 1, 3, 5, 9
     * @param {number} nStatus - Status of the sales order
     * @returns {boolean} - true if edit is allowed, false otherwise
     */
    isEditEnabled: function (nStatus) {
      const aAllowedStatuses = [1, 3, 5, 9];

      return aAllowedStatuses.includes(nStatus);
    },

    /**
     * Formatter to check if Delete button should be enabled
     * Only allow delete for status 1, 3, 4, 5
     * @param {number} nStatus - Status of the sales order
     * @returns {boolean} - true if delete is allowed, false otherwise
     */
    isDeleteEnabled: function (nStatus) {
      const aAllowedStatuses = [1, 3, 4, 5];

      return aAllowedStatuses.includes(nStatus);
    },

    /**
     * Check if current user can create sales order
     * Uses ROUTE_PERMISSIONS from Permissions.js
     * @returns {boolean} - true if user can create SO
     */
    canCreateSalesOrder: function () {
      const aAllowedRoles = Permissions.ROUTE_PERMISSIONS['create_so'] || [];

      return this.hasAnyRole(aAllowedRoles);
    }
  });
});
