sap.ui.define([
  './BaseController'
], function (BaseController) {
  'use strict';

  return BaseController.extend('com.internal.oof.controller.Overview', {

    onCreateSOPress: function () {
      this.getOwnerComponent().getRouter().navTo('create_so');
    },

    onSOListPress: function () {
      this.getOwnerComponent().getRouter().navTo('list_so');
    },

    onSalesAreaListPress: function () {
      this.getOwnerComponent().getRouter().navTo('sales_area_list');
    },

    onUserListPress: function () {
      this.getOwnerComponent().getRouter().navTo('user_list');
    },

    onRoleListPress: function () {
      this.getOwnerComponent().getRouter().navTo('role_list');
    }
  });
});
