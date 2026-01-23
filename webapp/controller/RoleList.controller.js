// filepath: webapp/controller/RoleList.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageBox',
    'sap/m/MessageToast'
  ],
  function (BaseController, Filter, FilterOperator, JSONModel, MessageBox, MessageToast) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.RoleList', {

      onInit: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('role_list').attachPatternMatched(this._onRouteMatched, this);

        // Get the rolesOData model
        const oRolesModel = this.getOwnerComponent().getModel('rolesOData');
        this.getView().setModel(oRolesModel, 'rolesOData');

        // Initialize detail model with undefined name to hide detail panel initially
        const oDetailModel = new JSONModel({
          name: undefined
        });
        this.getView().setModel(oDetailModel, 'detailModel');
      },

      _onRouteMatched: function () {
        // Close detail panel when returning to list
        this._closeDetailPanel();

        // Refresh data when route is matched
        this._refreshTableData();
      },

      onNavBack: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('overview');
      },

      onSearch: function (oEvent) {
        const sQuery = oEvent.getParameter('query') || oEvent.getParameter('newValue') || '';
        this._applyFilters(sQuery);
      },

      onStatusFilterChange: function () {
        const sSearchQuery = this.byId('searchField').getValue();
        this._applyFilters(sSearchQuery);
      },

      _applyFilters: function (sSearchQuery) {
        const oTable = this.byId('rolesTable');
        const oBinding = oTable.getBinding('items');

        if (!oBinding) {
          return;
        }

        const aFilters = [];

        // Search filter - search in name, description, and roleTemplateName
        if (sSearchQuery) {
          aFilters.push(
            new Filter({
              filters: [
                new Filter({
                  path: 'name',
                  operator: FilterOperator.Contains,
                  value1: sSearchQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'description',
                  operator: FilterOperator.Contains,
                  value1: sSearchQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'roleTemplateName',
                  operator: FilterOperator.Contains,
                  value1: sSearchQuery,
                  caseSensitive: false
                })
              ],
              and: false
            })
          );
        }

        // Status filter
        const sStatusKey = this.byId('statusFilter').getSelectedKey();
        if (sStatusKey !== 'all') {
          const bIsActive = sStatusKey === 'active';
          aFilters.push(
            new Filter({
              path: 'isActive',
              operator: FilterOperator.EQ,
              value1: bIsActive
            })
          );
        }

        // Apply all filters with AND logic
        oBinding.filter(aFilters.length > 0 ? aFilters : []);
      },

      _refreshTableData: function () {
        const oTable = this.byId('rolesTable');
        const oBinding = oTable.getBinding('items');

        if (oBinding) {
          oBinding.refresh();
        }
      },

      onItemPress: function (oEvent) {
        const oItem = oEvent.getParameter('listItem');
        const oContext = oItem.getBindingContext('rolesOData');

        if (!oContext) {
          return;
        }

        // Get role data directly from context (already loaded in list)
        const oData = oContext.getObject();
        this._showRoleInPanel(oData);
      },

      _showRoleInPanel: function (oData) {
        const oDetailModel = this.getView().getModel('detailModel');
        oDetailModel.setData(oData);

        // Resize panels to show detail
        this._resizePanels('60%', '40%');
      },

      onCloseDetailPanel: function () {
        this._closeDetailPanel();
      },

      _closeDetailPanel: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        oDetailModel.setData({
          name: undefined
        });

        // Resize panels back to default
        this._resizePanels('100%', '0%');

        // Deselect the item in the table
        const oTable = this.byId('rolesTable');
        oTable.removeSelections(true);
      },

      /**
       * Navigate to role detail page
       */
      onViewRoleDetail: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        // Use 'ID' as the role identifier since it's the key in OData
        const sRoleId = oDetailModel.getProperty('/ID');

        if (sRoleId) {
          const oRouter = this.getOwnerComponent().getRouter();
          oRouter.navTo('role_detail', {
            roleId: encodeURIComponent(sRoleId)
          });
        }
      },

      /**
       * Synchronize roles data
       */
      onSyncRoles: function () {
        const that = this;
        const oBundle = this.getView().getModel('i18n').getResourceBundle();
        const oModel = this.getView().getModel('rolesOData');

        // Show busy indicator
        this.getView().setBusy(true);

        // Call synchronize action
        const oContextBinding = oModel.bindContext('/synchronize(...)');
        oContextBinding.execute()
          .then(function () {
            that.getView().setBusy(false);
            const oResponse = oContextBinding.getBoundContext().getObject();

            if (oResponse && oResponse.success) {
              MessageToast.show(oBundle.getText('syncRolesSuccess'));
              that._refreshTableData();

              return;
            }

            MessageBox.error(oResponse.message || oBundle.getText('syncRolesError'));
          })
          .catch(function (oError) {
            that.getView().setBusy(false);
            let sErrorMessage = oBundle.getText('syncRolesError');
            if (oError && oError.message) {
              sErrorMessage = oError.message;
            }
            MessageBox.error(sErrorMessage);
          });
      },

      /**
       * Formatter for active status text
       * @param {string} bIsActive - The isActive string value
       * @returns {string} The formatted status text
       */
      formatActiveStatus: function (bIsActive) {
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        return bIsActive === 'true' ? oBundle.getText('activeText') : oBundle.getText('inactiveText');
      },

      /**
       * Formatter for active status state
       * @param {string} bIsActive - The isActive string value
       * @returns {string} The status state (Success or Error)
       */
      formatActiveState: function (bIsActive) {
        return bIsActive === 'true' ? 'Success' : 'Error';
      }
    });
  }
);
