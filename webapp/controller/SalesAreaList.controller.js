// filepath: webapp/controller/SalesAreaList.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageToast',
    'sap/m/MessageBox'
  ],
  function (BaseController, Filter, FilterOperator, JSONModel, MessageToast, MessageBox) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.SalesAreaList', {

      onInit: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('sales_area_list').attachPatternMatched(this._onRouteMatched, this);

        // Get the salesAreaOData model
        const oSalesAreaModel = this.getOwnerComponent().getModel('salesAreaOData');
        this.getView().setModel(oSalesAreaModel, 'salesAreaOData');

        // Initialize detail model with undefined ID to hide detail panel initially
        const oDetailModel = new JSONModel({
          ID: undefined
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
          this._getText('syncConfirmMessage'),
          {
            title: this._getText('syncConfirmTitle'),
            onClose: (oAction) => {
              if (oAction === MessageBox.Action.OK) {
                // Show busy indicator
                oView.setBusy(true);

                // For OData V4, use bindContext to call function/action
                const oOperation = oSalesAreaModel.bindContext('/synchronize(...)');

                oOperation.execute().then(() => {
                  oView.setBusy(false);
                  oButton.setEnabled(true);
                  MessageToast.show(this._getText('syncSuccessMessage'));
                  this._refreshTableData();
                }).catch((oError) => {
                  oView.setBusy(false);
                  oButton.setEnabled(true);
                  let sErrorMessage = this._getText('syncErrorMessage');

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
      },

      onItemPress: function (oEvent) {
        const oItem = oEvent.getParameter('listItem');
        const oContext = oItem.getBindingContext('salesAreaOData');

        if (!oContext) {
          return;
        }

        const sPath = oContext.getPath();
        this._loadSalesAreaDetail(sPath);
      },

      _loadSalesAreaDetail: function (sPath) {
        const oView = this.getView();
        const oSalesAreaModel = oView.getModel('salesAreaOData');

        oView.setBusy(true);

        // Request the context with the specific path
        const oContext = oSalesAreaModel.bindContext(sPath);

        oContext.requestObject().then((oData) => {
          const oDetailModel = oView.getModel('detailModel');
          oDetailModel.setData(oData);

          // Resize panels to show detail
          this._resizePanels('60%', '40%');

          oView.setBusy(false);
        }).catch((oError) => {
          oView.setBusy(false);
          let sErrorMessage = this._getText('loadDetailErrorMessage') || 'Error loading sales area details';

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
      },

      onCloseDetailPanel: function () {
        this._closeDetailPanel();
      },

      _closeDetailPanel: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        oDetailModel.setData({
          ID: undefined
        });

        // Resize panels back to default
        this._resizePanels('100%', '0%');

        // Deselect the item in the table
        const oTable = this.byId('salesAreaTable');
        oTable.removeSelections(true);
      },

      _resizePanels: function (sLeftSize, sRightSize) {
        const oLeftLayoutData = this.byId('leftPanelLayoutData');
        const oRightLayoutData = this.byId('rightPanelLayoutData');

        if (oLeftLayoutData) {
          oLeftLayoutData.setSize(sLeftSize);
        }
        if (oRightLayoutData) {
          oRightLayoutData.setSize(sRightSize);
        }
      },

      onEditSalesArea: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        const sSalesAreaId = oDetailModel.getProperty('/ID');

        if (sSalesAreaId) {
          const oRouter = this.getOwnerComponent().getRouter();
          oRouter.navTo('edit_sales_area', {
            salesAreaId: sSalesAreaId
          });
        }
      }
    });
  }
);
