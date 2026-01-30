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
    },

    /**
     * Get allowed soldToPartyIds from Customer role based on user's sales areas
     * This is for SalesRep and SalesManager roles
     * @param {sap.ui.model.json.JSONModel} oUserInfoModel - User info model
     * @returns {Promise<array>} Array of allowed sold-to party IDs
     */
    _getSoldToPartiesFromCustomerRole: async function(oUserInfoModel) {
      const aCurrentUserSalesAreas = this._extractUserSalesAreas(oUserInfoModel);

      if (aCurrentUserSalesAreas.length === 0) {
        return [];
      }

      try {
        const oCustomerRole = await this._loadCustomerRoleDetails();

        if (!oCustomerRole) {
          return [];
        }

        return this._filterSoldToPartiesBySalesAreas(
          oCustomerRole.users || [],
          aCurrentUserSalesAreas
        );
      } catch (oError) {
        console.error('Error loading Customer role details:', oError);

        return [];
      }
    },

    /**
     * Extract sales areas from user's SalesRep or SalesManager role
     * @param {sap.ui.model.json.JSONModel} oUserInfoModel - User info model
     * @returns {array} Array of sales area IDs
     * @private
     */
    _extractUserSalesAreas: function(oUserInfoModel) {
      const aUserRoles = oUserInfoModel.getProperty('/userRoles') || [];
      const oSalesRole = aUserRoles.find(oRole =>
        oRole.role && (oRole.role.name === 'SalesRep' || oRole.role.name === 'SalesManager')
      );

      if (!oSalesRole || !oSalesRole.userSalesAreas) {
        return [];
      }

      return oSalesRole.userSalesAreas
        .map(oUserSalesArea => oUserSalesArea.salesArea)
        .map(oSalesArea => oSalesArea.ID)
        .filter(sId => sId); // Remove null/undefined
    },

    /**
     * Load Customer role details from backend
     * @returns {Promise<object|null>} Customer role object or null if not found
     * @private
     */
    _loadCustomerRoleDetails: async function() {
      const oODataModel = this.getOwnerComponent().getModel('rolesOData');

      // Step 1: Find Customer role ID
      const sRoleId = await this._findCustomerRoleId(oODataModel);

      if (!sRoleId) {
        console.warn('Customer role not found');

        return null;
      }

      // Step 2: Load full role details
      const sPath = `/Roles('${sRoleId}')`;
      const oContextBinding = oODataModel.bindContext(sPath);
      const oCustomerRole = await oContextBinding.requestObject();

      if (!oCustomerRole) {
        console.warn('Customer role detail not found');

        return null;
      }

      return oCustomerRole;
    },

    /**
     * Find Customer role ID by name
     * @param {sap.ui.model.odata.v4.ODataModel} oODataModel - OData model
     * @returns {Promise<string|null>} Role ID or null if not found
     * @private
     */
    _findCustomerRoleId: async function(oODataModel) {
      const oBinding = oODataModel.bindList('/Roles', undefined, undefined, undefined, {
        $filter: 'name eq \'Customer\''
      });

      await oBinding.requestContexts(0, 1);
      const aContexts = oBinding.getContexts();

      if (!aContexts || aContexts.length === 0) {
        return null;
      }

      return aContexts[0].getObject().ID;
    },

    /**
     * Filter sold-to party IDs based on matching sales areas
     * @param {array} aCustomerUsers - Array of customer users
     * @param {array} aCurrentUserSalesAreas - Array of current user's sales area IDs
     * @returns {array} Array of allowed sold-to party IDs
     * @private
     */
    _filterSoldToPartiesBySalesAreas: function(aCustomerUsers, aCurrentUserSalesAreas) {
      const aAllowedSoldToPartyIds = [];

      aCustomerUsers.forEach(oUser => {
        if (!this._isValidCustomerUser(oUser)) {
          return;
        }

        const aUserSalesAreaIds = (oUser.salesAreas || []).map(oArea => oArea.ID);
        const bHasMatchingSalesArea = this._hasMatchingSalesArea(
          aUserSalesAreaIds,
          aCurrentUserSalesAreas
        );

        if (bHasMatchingSalesArea && !aAllowedSoldToPartyIds.includes(oUser.soldToPartyId)) {
          aAllowedSoldToPartyIds.push(oUser.soldToPartyId);
        }
      });

      return aAllowedSoldToPartyIds;
    },

    /**
     * Check if user is valid customer user
     * @param {object} oUser - User object
     * @returns {boolean} True if valid
     * @private
     */
    _isValidCustomerUser: function(oUser) {
      return oUser && oUser.isActive && oUser.soldToPartyId;
    },

    /**
     * Check if any sales area matches
     * @param {array} aUserSalesAreaIds - User's sales area IDs
     * @param {array} aCurrentUserSalesAreas - Current user's sales area IDs
     * @returns {boolean} True if has matching sales area
     * @private
     */
    _hasMatchingSalesArea: function(aUserSalesAreaIds, aCurrentUserSalesAreas) {
      return aUserSalesAreaIds.some(sSalesAreaId =>
        aCurrentUserSalesAreas.includes(sSalesAreaId)
      );
    },

    /**
     * Check and set customer restrictions based on user roles
     * Handles Admin, SalesRep, SalesManager, Customer, and Dealer roles
     * @param {sap.ui.model.json.JSONModel} oUserInfoModel - User info model
     * @param {sap.ui.model.json.JSONModel} oModel - Model to update (editModel or main model)
     * @returns {Promise<void>}
     */
    checkAndSetCustomerRestrictions: async function(oUserInfoModel, oModel) {
      // Admin has no restrictions
      if (this.hasRole('Admin')) {
        this._enableSoldToPartyField(oModel);

        return;
      }

      let aAllAllowedSoldToPartyIds = [];

      // Check SalesRep or SalesManager roles
      const bIsSalesRep = this.hasRole('SalesRep');
      const bIsSalesManager = this.hasRole('SalesManager');

      if (bIsSalesRep || bIsSalesManager) {
        const aSalesRepAllowedIds = await this._getSoldToPartiesFromCustomerRole(oUserInfoModel);
        aAllAllowedSoldToPartyIds = aAllAllowedSoldToPartyIds.concat(aSalesRepAllowedIds);
      }

      // Check Customer or Dealer roles
      const { bIsCustomer, bIsDealer, aAllowedSoldToPartyIds } = this._getCustomerAndDealerRestrictions(oUserInfoModel);

      if ((bIsCustomer || bIsDealer) && aAllowedSoldToPartyIds.length > 0) {
        aAllAllowedSoldToPartyIds = aAllAllowedSoldToPartyIds.concat(aAllowedSoldToPartyIds);
      }

      // Remove duplicates and apply restrictions
      aAllAllowedSoldToPartyIds = [...new Set(aAllAllowedSoldToPartyIds)];

      if (aAllAllowedSoldToPartyIds.length > 0) {
        oModel.setProperty('/allowedSoldToPartyIds', aAllAllowedSoldToPartyIds);

        return;
      }

      // No restrictions
      this._enableSoldToPartyField(oModel);
    },

    /**
     * Handle sold-to party search with local filtering for restricted users
     * @param {sap.ui.base.Event} oEvent - Search event
     * @param {sap.ui.model.json.JSONModel} oModel - Model containing allowedSoldToPartyIds
     * @param {object} oValueHelpConfig - Value help configuration
     * @param {object} ValueHelpMixin - Value help mixin reference
     */
    handleSoldToPartySearch: function(oEvent, oModel, oValueHelpConfig, ValueHelpMixin) {
      const aAllowedSoldToPartyIds = oModel.getProperty('/allowedSoldToPartyIds');

      // If restricted, filter locally instead of calling API
      if (aAllowedSoldToPartyIds && aAllowedSoldToPartyIds.length > 0) {
        const sValue = oEvent.getParameter('value');
        const oDialog = oValueHelpConfig.soldToParty.dialogRef ?
          this[oValueHelpConfig.soldToParty.dialogRef] : null;

        if (oDialog) {
          const oBinding = oDialog.getBinding('items');
          if (oBinding) {
            if (sValue) {
              const Filter = sap.ui.require('sap/ui/model/Filter');
              const FilterOperator = sap.ui.require('sap/ui/model/FilterOperator');

              const aFilters = [
                new Filter({
                  filters: [
                    new Filter('name', FilterOperator.Contains, sValue),
                    new Filter('description', FilterOperator.Contains, sValue)
                  ],
                  and: false
                })
              ];
              oBinding.filter(aFilters);
            } else {
              oBinding.filter([]);
            }
          }
        }

        return;
      }

      // Normal flow: call API search
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'soldToParty');
    }
  });
});
