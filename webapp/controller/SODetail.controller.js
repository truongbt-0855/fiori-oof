sap.ui.define([
  'com/internal/oof/controller/base/SalesOrderBase.controller',
  'sap/m/MessageToast',
  'sap/m/MessageBox'
], function (SalesOrderBase, MessageToast, MessageBox) {
  'use strict';

  return SalesOrderBase.extend('com.internal.oof.controller.SODetail', {

    onInit: function () {
      // Initialize detail model
      const oDetailModel = new sap.ui.model.json.JSONModel();
      this.getView().setModel(oDetailModel, 'detailModel');
    },

    onCloseDetailPress: function () {
      // Communicate back to parent controller
      const oEventBus = sap.ui.getCore().getEventBus();
      oEventBus.publish('SODetail', 'close', {});
    },

    onDetailPress: function () {
      // Navigate to full detail page
      const oDetailModel = this.getView().getModel('detailModel');
      const nSalesOrderId = oDetailModel.getProperty('/ID');

      if (!nSalesOrderId) {
        MessageBox.error(this._getText('salesOrderIDNotFound'));

        return;
      }

      // Store data in Component-level model for sharing across views
      const oData = oDetailModel.getData();
      let oComponentModel = this.getOwnerComponent().getModel('detailModel');
      if (!oComponentModel) {
        const JSONModel = sap.ui.require('sap/ui/model/json/JSONModel');
        oComponentModel = new JSONModel();
        this.getOwnerComponent().setModel(oComponentModel, 'detailModel');
      }
      oComponentModel.setData(oData);

      // Get router from owner component
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('so_detail', {
        salesOrderId: nSalesOrderId
      });
    },

    onEditDetailPress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sSalesOrderId = oDetailModel.getProperty('/ID');

      // Navigate to edit page
      this.getOwnerComponent().getRouter().navTo('so_edit', {
        salesOrderId: sSalesOrderId
      });
    },

    onDeleteDetailPress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sId = oDetailModel.getProperty('/ID');

      // Store reference to this controller
      const that = this;

      MessageBox.confirm(
        that._getText('confirmDeleteSalesOrder', [sId]),
        function(oAction) {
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
      } catch (error) {
        MessageBox.error(this._getText('failedToDeleteSalesOrderMsg', [error.message]));
      }
    },

    loadDetail: async function (sSalesOrderId) {
      const oODataModel = this.getOwnerComponent().getModel();

      // Show loading
      this.byId('detailPanel').setBusy(true);

      try {
        const sPath = `/SalesOrders(${sSalesOrderId})`;
        const oContext = oODataModel.bindContext(sPath);
        const data = await oContext.requestObject();

        // Set detail data to view-level model
        const oDetailModel = this.getView().getModel('detailModel');
        oDetailModel.setData(data);

        // Also set to Component-level model for sharing across views
        let oComponentModel = this.getOwnerComponent().getModel('detailModel');
        if (!oComponentModel) {
          const JSONModel = sap.ui.require('sap/ui/model/json/JSONModel');
          oComponentModel = new JSONModel();
          this.getOwnerComponent().setModel(oComponentModel, 'detailModel');
        }
        oComponentModel.setData(data);

        this.byId('detailPanel').setBusy(false);
        MessageToast.show(this._getText('salesOrderDetailsLoaded'));
      } catch (error) {
        this.byId('detailPanel').setBusy(false);
        MessageBox.error(this._getText('failedToLoadSalesOrderDetails', [error.message]));
      }
    },

    showPanel: function () {
      const oDetailPanel = this.byId('detailPanel');
      oDetailPanel.setVisible(true);

      // Add animation class
      setTimeout(() => {
        oDetailPanel.addStyleClass('show');
        oDetailPanel.removeStyleClass('hide');
      }, 50);
    },

    hidePanel: function () {
      const oDetailPanel = this.byId('detailPanel');

      // Add hide animation
      oDetailPanel.addStyleClass('hide');
      oDetailPanel.removeStyleClass('show');

      // Hide panel completely after animation
      setTimeout(() => {
        oDetailPanel.setVisible(false);
      }, 300);
    }
  });
});