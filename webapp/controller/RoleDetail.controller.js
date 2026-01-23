// filepath: webapp/controller/RoleDetail.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageBox'
  ],
  function (BaseController, JSONModel, MessageBox) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.RoleDetail', {

      onInit: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('role_detail').attachPatternMatched(this._onRouteMatched, this);

        // Initialize role model
        const oRoleModel = new JSONModel({
          name: '',
          description: '',
          isActive: false,
          users: []
        });
        this.getView().setModel(oRoleModel, 'roleModel');
      },

      _onRouteMatched: function (oEvent) {
        const sRoleId = decodeURIComponent(oEvent.getParameter('arguments').roleId);
        this._loadRoleDetail(sRoleId);
      },

      _loadRoleDetail: function (sRoleId) {
        const oView = this.getView();
        const oRolesModel = this.getOwnerComponent().getModel('rolesOData');
        const oRoleModel = oView.getModel('roleModel');

        oView.setBusy(true);

        // Build the path to get role by ID with expanded users and sales areas
        const sPath = `/Roles('${sRoleId}')`;

        const oContextBinding = oRolesModel.bindContext(sPath);
        oContextBinding.requestObject().then((oData) => {
          // Set the data to the role model
          oRoleModel.setData(oData);
          oView.setBusy(false);
        }).catch((oError) => {
          oView.setBusy(false);

          let sErrorMessage = this._getText('loadDetailErrorMessage');
          try {
            if (oError.error && oError.error.message) {
              sErrorMessage = oError.error.message;
            } else if (oError.message) {
              sErrorMessage = oError.message;
            }
          } catch {
            // Use default error message
          }

          MessageBox.error(sErrorMessage, {
            onClose: () => {
              // Navigate back to role list on error
              this.onNavBack();
            }
          });
        });
      },

      onNavBack: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('role_list');
      }
    });
  }
);
