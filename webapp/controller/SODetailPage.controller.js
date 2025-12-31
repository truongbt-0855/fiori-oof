sap.ui.define([
  'com/internal/oof/controller/base/SalesOrderBase.controller',
  'sap/ui/model/json/JSONModel',
  'sap/m/MessageBox',
  'sap/m/MessageToast'
], function (SalesOrderBase, JSONModel, MessageBox, MessageToast) {
  'use strict';

  return SalesOrderBase.extend('com.internal.oof.controller.SODetailPage', {

    onInit: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute('so_detail').attachPatternMatched(this._onRouteMatched, this);
    },

    _onRouteMatched: function (oEvent) {
      const sSalesOrderId = oEvent.getParameter('arguments').salesOrderId;

      this._loadSalesOrderData(sSalesOrderId);
    },

    _loadSalesOrderData: function (sSalesOrderId) {
      // Always fetch fresh data from backend to ensure latest updates are shown
      // Initialize or get detail model
      let oDetailModel = this.getOwnerComponent().getModel('detailModel');

      if (!oDetailModel) {
        oDetailModel = new JSONModel();
        this.getView().setModel(oDetailModel, 'detailModel');
        this.getOwnerComponent().setModel(oDetailModel, 'detailModel');
      } else {
        // Set existing Component model to view if not already set
        if (!this.getView().getModel('detailModel')) {
          this.getView().setModel(oDetailModel, 'detailModel');
        }
      }

      // Always fetch from backend to get the latest data
      this._fetchFromBackend(sSalesOrderId);
    },

    _fetchFromBackend: async function (sSalesOrderId) {
      this.getView().setBusy(true);
      const oODataModel = this.getOwnerComponent().getModel();

      try {
        const sPath = `/SalesOrders(${sSalesOrderId})`;
        const oContext = oODataModel.bindContext(sPath);
        const oData = await oContext.requestObject();

        // Set data to detail model
        const oDetailModel = this.getView().getModel('detailModel');
        oDetailModel.setData(oData);

        this.getView().setBusy(false);
      } catch (oError) {
        this.getView().setBusy(false);
        MessageBox.error(this._getText('failedToLoadSalesOrder', [oError.message]));
        this.onNavBack();
      }
    },

    onNavBack: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('list_so');
    },

    onEditPress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sSalesOrderId = oDetailModel.getProperty('/ID');

      // Navigate to edit page
      this.getOwnerComponent().getRouter().navTo('so_edit', {
        salesOrderId: sSalesOrderId
      });
    },

    onDeletePress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sId = oDetailModel.getProperty('/ID');

      // Store reference to this controller
      const that = this;

      MessageBox.confirm(
        that._getText('confirmDeleteSalesOrder', [sId]),
        function (oAction) {
          if (oAction === MessageBox.Action.OK) {
            // Call delete API function
            that._deleteSalesOrder(sId);

            return;
          }

          MessageToast.show(that._getText('deleteActionCancelledMsg'));
        },
        that._getText('confirmDeleteTitle')
      );
    },

    _deleteSalesOrder: async function (sId) {
      const oODataModel = this.getOwnerComponent().getModel();

      // Show loading
      MessageToast.show(this._getText('deletingSalesOrder', [sId]));

      try {
        const sPath = `/SalesOrders(${sId})`;
        const oContextBinding = oODataModel.bindContext(sPath);

        // Request the object first to activate the context
        await oContextBinding.requestObject();

        // Get the bound context and delete it
        const oContext = oContextBinding.getBoundContext();
        await oContext.delete('$auto');

        // Communicate back to parent controller
        const oEventBus = sap.ui.getCore().getEventBus();
        oEventBus.publish('SODetail', 'delete', { id: sId });
        MessageToast.show(this._getText('salesOrderDeletedSuccess', [sId]));
        this.onNavBack();
      } catch (oError) {
        console.error('Error deleting sales order:', oError);
        MessageBox.error(this._getText('failedToDeleteSalesOrderMsg', [oError.message]));
      }
    }
  });
});
