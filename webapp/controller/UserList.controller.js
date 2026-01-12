// filepath: webapp/controller/UserList.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/m/MessageBox',
    'sap/m/MessageToast'
  ],
  function (BaseController, Filter, FilterOperator, MessageBox, MessageToast) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.UserList', {

      onInit: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('user_list').attachPatternMatched(this._onRouteMatched, this);

        // Get the usersOData model
        const oUsersModel = this.getOwnerComponent().getModel('usersOData');
        this.getView().setModel(oUsersModel, 'usersOData');
      },

      _onRouteMatched: function () {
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
        const oTable = this.byId('usersTable');
        const oBinding = oTable.getBinding('items');

        if (!oBinding) {
          return;
        }

        const aFilters = [];

        // Search filter
        if (sSearchQuery) {
          aFilters.push(
            new Filter({
              filters: [
                new Filter({
                  path: 'email',
                  operator: FilterOperator.Contains,
                  value1: sSearchQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'firstName',
                  operator: FilterOperator.Contains,
                  value1: sSearchQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'lastName',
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
        const oTable = this.byId('usersTable');
        const oBinding = oTable.getBinding('items');

        if (oBinding) {
          oBinding.refresh();
        }
      },

      /**
       * Synchronize users data
       */
      onSyncUsers: function () {
        const that = this;
        const oBundle = this.getView().getModel('i18n').getResourceBundle();
        const oModel = this.getView().getModel('usersOData');

        // Show busy indicator
        this.getView().setBusy(true);

        // Call synchronize action
        const oContextBinding = oModel.bindContext('/synchronize(...)');
        oContextBinding.execute()
          .then(function () {
            that.getView().setBusy(false);
            const oResponse = oContextBinding.getBoundContext().getObject();

            if (oResponse && oResponse.success) {
              MessageToast.show(oBundle.getText('syncUsersSuccess'));
              that._refreshTableData();

              return;
            }

            MessageBox.error(oResponse.message || oBundle.getText('syncUsersError'));
          })
          .catch(function (oError) {
            that.getView().setBusy(false);
            let sErrorMessage = oBundle.getText('syncUsersError');
            if (oError && oError.message) {
              sErrorMessage = oError.message;
            }
            MessageBox.error(sErrorMessage);
          });
      },

      /**
       * Navigate to create user page
       */
      onCreateUser: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('create_user');
      },

      /**
       * Navigate to edit user page
       * @param {sap.ui.base.Event} oEvent - The button press event
       */
      onEditUser: function (oEvent) {
        const oRouter = this.getOwnerComponent().getRouter();
        const oItem = oEvent.getSource().getBindingContext('usersOData');
        const sUserId = oItem.getProperty('ID');

        oRouter.navTo('edit_user', {
          userId: sUserId
        });
      },

      /**
       * Delete user
       * @param {sap.ui.base.Event} oEvent - The button press event
       */
      onDeleteUser: function (oEvent) {
        const that = this;
        const oContext = oEvent.getSource().getBindingContext('usersOData');
        const sUserEmail = oContext.getProperty('email');
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        // Confirm deletion
        MessageBox.confirm(
          oBundle.getText('confirmDeleteUser', [sUserEmail]),
          {
            title: oBundle.getText('confirmDeleteTitle'),
            onClose: function (oAction) {
              if (oAction === MessageBox.Action.OK) {
                that._deleteUser(oContext);
              }
            }
          }
        );
      },

      /**
       * Delete user from backend
       * @private
       * @param {sap.ui.model.odata.v4.Context} oContext - The context to delete
       */
      _deleteUser: function (oContext) {
        const that = this;
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        // Show busy indicator
        this.getView().setBusy(true);

        // Delete the context
        oContext.delete('$auto')
          .then(function () {
            that.getView().setBusy(false);
            MessageToast.show(oBundle.getText('userDeletedSuccess'));
            that._refreshTableData();
          })
          .catch(function (oError) {
            that.getView().setBusy(false);

            let sErrorMessage = oBundle.getText('userDeletedError');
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
