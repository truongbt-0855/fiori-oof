// filepath: webapp/controller/SalesAreaList.controller.js
sap.ui.define(
  [
    'sap/ui/core/mvc/Controller',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/m/MessageToast',
    'sap/m/MessageBox'
  ],
  function (Controller, Filter, FilterOperator, MessageToast, MessageBox) {
    'use strict';

    return Controller.extend('com.internal.oof.controller.SalesAreaList', {

      onInit: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('sales_area_list').attachPatternMatched(this._onRouteMatched, this);

        // Get the salesAreaOData model
        const oSalesAreaModel = this.getOwnerComponent().getModel('salesAreaOData');
        this.getView().setModel(oSalesAreaModel, 'salesAreaOData');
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
        const oTable = this.byId('salesAreaTable');
        const oBinding = oTable.getBinding('items');

        if (!oBinding) {
          return;
        }

        if (sQuery) {
          // Create filters using tolower() for case-insensitive search
          const aFilters = [
            new Filter({
              filters: [
                new Filter({
                  path: 'ID',
                  operator: FilterOperator.Contains,
                  value1: sQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'description',
                  operator: FilterOperator.Contains,
                  value1: sQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'salesOrganization',
                  operator: FilterOperator.Contains,
                  value1: sQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'distributionChannel',
                  operator: FilterOperator.Contains,
                  value1: sQuery,
                  caseSensitive: false
                }),
                new Filter({
                  path: 'division',
                  operator: FilterOperator.Contains,
                  value1: sQuery,
                  caseSensitive: false
                })
              ],
              and: false
            })
          ];

          oBinding.filter(aFilters, 'Application');

          return;
        }

        oBinding.filter([], 'Application');
      },

      onSyncData: function () {
        const oView = this.getView();
        const oSalesAreaModel = oView.getModel('salesAreaOData');
        const oButton = this.byId('syncButton');

        // Disable button during sync
        oButton.setEnabled(false);

        MessageBox.confirm(
          this.getView().getModel('i18n').getResourceBundle().getText('syncConfirmMessage'),
          {
            title: this.getView().getModel('i18n').getResourceBundle().getText('syncConfirmTitle'),
            onClose: (oAction) => {
              if (oAction === MessageBox.Action.OK) {
                // Show busy indicator
                oView.setBusy(true);

                // For OData V4, use bindContext to call function/action
                const oOperation = oSalesAreaModel.bindContext('/synchronize(...)');

                oOperation.execute().then(() => {
                  oView.setBusy(false);
                  oButton.setEnabled(true);
                  MessageToast.show(
                    this.getView().getModel('i18n').getResourceBundle().getText('syncSuccessMessage')
                  );
                  this._refreshTableData();
                }).catch((oError) => {
                  oView.setBusy(false);
                  oButton.setEnabled(true);
                  let sErrorMessage = this.getView().getModel('i18n').getResourceBundle().getText('syncErrorMessage');

                  try {
                    if (oError.error && oError.error.message) {
                      sErrorMessage = oError.error.message;
                    } else if (oError.message) {
                      sErrorMessage = oError.message;
                    }
                  } catch (e) {
                    // Use default error message
                  }

                  MessageBox.error(sErrorMessage);
                });
              } else {
                oButton.setEnabled(true);
              }
            }
          }
        );
      },

      _refreshTableData: function () {
        const oTable = this.byId('salesAreaTable');
        const oBinding = oTable.getBinding('items');

        if (oBinding) {
          oBinding.refresh();
        }
      }
    });
  }
);
