sap.ui.define([
  './BaseController',
  'com/internal/oof/utils/Permissions'
], function (BaseController, Permissions) {
  'use strict';

  return BaseController.extend('com.internal.oof.controller.Overview', {

    onInit: function() {
      // Set up visibility model for buttons based on roles
      this._updateButtonVisibility();

      // Listen for changes in user info model
      const userInfoModel = this.getOwnerComponent().getModel('userInfo');
      userInfoModel.attachPropertyChange(this._updateButtonVisibility, this);
    },

    /**
     * Update button visibility based on user roles
     * @private
     */
    _updateButtonVisibility: function() {
      const isAdmin = this.isAdmin();
      const hasSalesOrderAccess = this.hasAnyRole(Permissions.SALES_ORDER_ROLES);

      // Set visibility for buttons
      const view = this.getView();

      // SO List - visible for Admin and sales-related roles
      const soListButton = view.byId('soListButton');
      if (soListButton) {
        soListButton.setVisible(hasSalesOrderAccess);
      }

      // Sales Area - visible for Admin only
      const salesAreaButton = view.byId('salesAreaButton');
      if (salesAreaButton) {
        salesAreaButton.setVisible(isAdmin);
      }

      // User List - visible for Admin only
      const userListButton = view.byId('userListButton');
      if (userListButton) {
        userListButton.setVisible(isAdmin);
      }

      // Role List - visible for Admin only
      const roleListButton = view.byId('roleListButton');
      if (roleListButton) {
        roleListButton.setVisible(isAdmin);
      }
    },

    onSOListPress: function () {
      this.navToWithPermission('list_so', Permissions.SALES_ORDER_ROLES);
    },

    onSalesAreaListPress: function () {
      this.navToWithPermission('sales_area_list', Permissions.ADMIN_ONLY);
    },

    onUserListPress: function () {
      this.navToWithPermission('user_list', Permissions.ADMIN_ONLY);
    },

    onRoleListPress: function () {
      this.navToWithPermission('role_list', Permissions.ADMIN_ONLY);
    }
  });
});
