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
     * Format createdBy object to display name
     * @param {object} oCreatedBy - CreatedBy object with email, firstName, lastName
     * @returns {string} - Formatted display name (firstName lastName or email)
     */
    formatCreatedBy: function(oCreatedBy) {
      if (!oCreatedBy) {
        return '';
      }

      const sFirstName = oCreatedBy.firstName || '';
      const sLastName = oCreatedBy.lastName || '';
      const sEmail = oCreatedBy.email || '';

      // Return full name if available, otherwise email
      const sFullName = `${sFirstName} ${sLastName}`.trim();

      return sFullName || sEmail;
    },

    /**
     * Format createdBy from separate parts (for OData V4 binding)
     * @param {string} sEmail - Email
     * @param {string} sFirstName - First name
     * @param {string} sLastName - Last name
     * @returns {string} - Formatted display name (firstName lastName or email)
     */
    formatCreatedByParts: function(sEmail, sFirstName, sLastName) {
      const sFirst = sFirstName || '';
      const sLast = sLastName || '';
      const sFullName = `${sFirst} ${sLast}`.trim();

      return sFullName || sEmail || '';
    },

    /**
     * Formatter to check if Edit button should be enabled
     * Only allow edit for status 1, 3, 5, 9 and created by current user (except Admin role)
     * @param {number} nStatus - Status of the sales order
     * @param {object} oCreatedBy - CreatedBy object with email, firstName, lastName
     * @returns {boolean} - true if edit is allowed, false otherwise
     */
    isEditEnabled: function (nStatus, oCreatedBy) {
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

      return oCreatedBy?.email === sCurrentUserEmail;
    },

    /**
     * Formatter to check if Delete button should be enabled
     * Only allow delete for status 1, 3, 4, 5 and created by current user (except Admin role)
     * @param {number} nStatus - Status of the sales order
     * @param {object} oCreatedBy - CreatedBy object with email, firstName, lastName
     * @returns {boolean} - true if delete is allowed, false otherwise
     */
    isDeleteEnabled: function (nStatus, oCreatedBy) {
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

      return oCreatedBy?.email === sCurrentUserEmail;
    },

    /**
     * Check if current user can create sales order
     * Uses ROUTE_PERMISSIONS from Permissions.js
     * @returns {boolean} - true if user can create SO
     */
    canCreateSalesOrder: function () {
      const aAllowedRoles = Permissions.ROUTE_PERMISSIONS['create_so'] || [];

      return this.hasAnyRole(aAllowedRoles);
    },

    /**
     * Get Customer and Dealer role restrictions for sold-to party filtering
     * @param {sap.ui.model.json.JSONModel} oUserInfoModel - User info model
     * @returns {object} Object containing role flags and allowed sold-to party IDs
     * @returns {boolean} returns.bIsCustomer - True if user has Customer role
     * @returns {boolean} returns.bIsDealer - True if user has Dealer role
     * @returns {array} returns.aAllowedSoldToPartyIds - Array of allowed sold-to party IDs
     */
    _getCustomerAndDealerRestrictions: function(oUserInfoModel) {
      const aRoles = oUserInfoModel.getProperty('/roles') || [];
      const sSoldToPartyId = oUserInfoModel.getProperty('/soldToPartyId');
      const aUserRoles = oUserInfoModel.getProperty('/userRoles') || [];

      const bIsCustomer = aRoles.includes('Customer');
      const bIsDealer = aRoles.includes('Dealer');

      let aAllowedSoldToPartyIds = [];

      // Customer role: add their soldToPartyId
      if (bIsCustomer && sSoldToPartyId) {
        aAllowedSoldToPartyIds.push(sSoldToPartyId);
      }

      // Dealer role: add all associated customer soldToPartyIds
      if (bIsDealer) {
        const oDealerRole = aUserRoles.find(oRole => oRole.role && oRole.role.name === 'Dealer');
        if (oDealerRole && oDealerRole.customerIds && oDealerRole.customerIds.length > 0) {
          const aDealerSoldToPartyIds = oDealerRole.customerIds
            .filter(oCustomer => oCustomer.soldToPartyId)
            .map(oCustomer => oCustomer.soldToPartyId);

          aAllowedSoldToPartyIds = aAllowedSoldToPartyIds.concat(aDealerSoldToPartyIds);
        }
      }

      // Remove duplicates
      aAllowedSoldToPartyIds = [...new Set(aAllowedSoldToPartyIds)];

      return { bIsCustomer, bIsDealer, aAllowedSoldToPartyIds };
    },

    /**
     * Enable sold-to party field (no restrictions)
     * @param {sap.ui.model.json.JSONModel} oModel - Model to update
     */
    _enableSoldToPartyField: function(oModel) {
      oModel.setProperty('/isSoldToPartyDisabled', false);
      oModel.setProperty('/allowedSoldToPartyIds', null);
    }
  });
});
