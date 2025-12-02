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
          MessageBox.error('Sales Order ID not found');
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
      const sSalesOrder = oDetailModel.getProperty('/SalesOrder');
      MessageToast.show('Edit functionality for SO ' + sSalesOrder);
    },

    onDeleteDetailPress: function () {
      const oDetailModel = this.getView().getModel('detailModel');
      const sId = oDetailModel.getProperty('/ID');
      
      // Store reference to this controller
      const that = this;

      MessageBox.confirm(
        `Are you sure you want to delete Sales Order ${sId}?`,
        function(oAction) {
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

    _deleteSalesOrder: function (sId) {
      const sUrl = `https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/SalesOrders/${sId}`;
      
      // Show loading
      MessageToast.show('Deleting Sales Order ' + sId + '...');
      
      fetch(sUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to delete sales order');
        }

        // Communicate back to parent controller
        const oEventBus = sap.ui.getCore().getEventBus();
        oEventBus.publish('SODetail', 'delete', { id: sId });
        MessageToast.show('Sales Order ' + sId + ' deleted successfully!');
      })
      .catch(error => {
        MessageBox.error('Failed to delete sales order: ' + error.message);
      });
    },

    loadDetail: function (sSalesOrderId) {
      const sUrl = `https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/SalesOrders/${sSalesOrderId}`;

      // Show loading
      this.byId('detailPanel').setBusy(true);

      fetch(sUrl)
        .then(response => {
          if (!response.ok) {
            throw new Error('Network response was not ok');
          }
          return response.json();
        })
        .then(data => {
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
          MessageToast.show('Sales Order details loaded');
        })
        .catch(error => {
          this.byId('detailPanel').setBusy(false);
          MessageBox.error('Failed to load sales order details: ' + error.message);
          console.error('Error:', error);
        });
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