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
      // Try to get detailModel from Component first (shared model)
      let oDetailModel = this.getOwnerComponent().getModel('detailModel');

      // If not found, try to get from view
      if (!oDetailModel) {
        oDetailModel = this.getView().getModel('detailModel');
      }

      // Check if model exists and has data with matching ID
      if (oDetailModel && oDetailModel.getData() && oDetailModel.getData().ID === sSalesOrderId) {
        // Set model to view if not already set
        if (!this.getView().getModel('detailModel')) {
          this.getView().setModel(oDetailModel, 'detailModel');
        }

        // Data already exists, no need to fetch from backend
        return;
      }

      // Initialize or get detail model
      if (!oDetailModel) {
        oDetailModel = new JSONModel();
        this.getView().setModel(oDetailModel, 'detailModel');
        this.getOwnerComponent().setModel(oDetailModel, 'detailModel');
      } else {
        // Set existing Component model to view
        if (!this.getView().getModel('detailModel')) {
          this.getView().setModel(oDetailModel, 'detailModel');
        }
      }

      // Fetch from backend only if data doesn't exist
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
        console.error('Error loading sales order:', oError);
        this.getView().setBusy(false);
        MessageBox.error(`Failed to load Sales Order: ${ oError.message}`);
        this.onNavBack();
      }
    },

    onNavBack: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('list_so');
    },

    onEditPress: function () {
      const oContext = this.getView().getBindingContext();
      const sSalesOrderId = oContext.getProperty('ID');

      MessageToast.show(`Edit functionality coming soon for SO: ${ sSalesOrderId}`);

      // TODO: Navigate to edit page
      // this.getOwnerComponent().getRouter().navTo('edit_so', {
      //     salesOrderId: sSalesOrderId
      // });
    },

    onDeletePress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sId = oDetailModel.getProperty('/ID');

      // Store reference to this controller
      const that = this;

      MessageBox.confirm(
        `Are you sure you want to delete Sales Order ${sId}?`,
        function (oAction) {
          if (oAction === MessageBox.Action.OK) {
            // Call delete API function
            that._deleteSalesOrder(sId);

            return;
          }

          MessageToast.show('Delete action cancelled');
        },
        'Confirm Delete'
      );
    },

    _deleteSalesOrder: async function (sId) {
      const oODataModel = this.getOwnerComponent().getModel();

      // Show loading
      MessageToast.show(`Deleting Sales Order ${ sId }...`);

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
        MessageToast.show(`Sales Order ${ sId } deleted successfully!`);
        this.onNavBack();
      } catch (oError) {
        console.error('Error deleting sales order:', oError);
        MessageBox.error(`Failed to delete sales order: ${ oError.message}`);
      }
    }
  });
});
