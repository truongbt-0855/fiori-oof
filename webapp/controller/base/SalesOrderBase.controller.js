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
     * Only allow edit for status 1, 3, 5, 9 and created by current user (except Admin role)
     * @param {number} nStatus - Status of the sales order
     * @param {string} sCreatedBy - Email of user who created the SO
     * @returns {boolean} - true if edit is allowed, false otherwise
     */
    isEditEnabled: function (nStatus, sCreatedBy) {
      const aAllowedStatuses = [1, 3, 5, 9];

      if (!aAllowedStatuses.includes(nStatus)) {
        return false;
      }

      // Admin can edit any SO regardless of createdBy
      if (this.hasRole('Admin')) {
        return true;
      }

      // Non-admin users can only edit their own SOs
      const oUserInfoModel = this.getOwnerComponent().getModel('userInfo');
      const sCurrentUserEmail = oUserInfoModel.getProperty('/email');

      return sCreatedBy === sCurrentUserEmail;
    },

    /**
     * Formatter to check if Delete button should be enabled
     * Only allow delete for status 1, 3, 4, 5 and created by current user (except Admin role)
     * @param {number} nStatus - Status of the sales order
     * @param {string} sCreatedBy - Email of user who created the SO
     * @returns {boolean} - true if delete is allowed, false otherwise
     */
    isDeleteEnabled: function (nStatus, sCreatedBy) {
      const aAllowedStatuses = [1, 3, 4, 5];

      if (!aAllowedStatuses.includes(nStatus)) {
        return false;
      }

      // Admin can delete any SO regardless of createdBy
      if (this.hasRole('Admin')) {
        return true;
      }

      // Non-admin users can only delete their own SOs
      const oUserInfoModel = this.getOwnerComponent().getModel('userInfo');
      const sCurrentUserEmail = oUserInfoModel.getProperty('/email');

      return sCreatedBy === sCurrentUserEmail;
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
