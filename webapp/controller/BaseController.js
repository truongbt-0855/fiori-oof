sap.ui.define([
  'sap/ui/core/mvc/Controller'
], function (Controller) {
  'use strict';

  return Controller.extend('com.internal.oof.controller.BaseController', {

    /**
     * Get i18n text by key
     * @param {string} sKey - i18n key
     * @param {array} aParams - parameters for placeholders
     * @returns {string} translated text
     */
    _getText: function(sKey, aParams) {
      return this.getView().getModel('i18n').getResourceBundle().getText(sKey, aParams);
    },

    /**
     * Get the router instance
     * @returns {sap.ui.core.routing.Router} the router instance
     */
    getRouter: function() {
      return this.getOwnerComponent().getRouter();
    },

    /**
     * Get a model by name
     * @param {string} sName - model name
     * @returns {sap.ui.model.Model} the model instance
     */
    getModel: function(sName) {
      return this.getView().getModel(sName);
    },

    /**
     * Set a model to the view
     * @param {sap.ui.model.Model} oModel - the model instance
     * @param {string} sName - model name
     * @returns {sap.ui.mvc.View} the view instance
     */
    setModel: function(oModel, sName) {
      return this.getView().setModel(oModel, sName);
    },

    /**
     * Get the resource bundle
     * @returns {sap.base.i18n.ResourceBundle} the resource bundle
     */
    getResourceBundle: function() {
      return this.getOwnerComponent().getModel('i18n').getResourceBundle();
    },

    /**
     * Check if current user has a specific role
     * @param {string} sRole - Role name to check
     * @returns {boolean} true if user has the role
     */
    hasRole: function(sRole) {
      const userInfoModel = this.getOwnerComponent().getModel('userInfo');
      const roles = userInfoModel.getProperty('/roles') || [];

      return roles.includes(sRole);
    },

    /**
     * Check if current user has any of the specified roles
     * @param {array} aRoles - Array of role names to check
     * @returns {boolean} true if user has any of the roles
     */
    hasAnyRole: function(aRoles) {
      const userInfoModel = this.getOwnerComponent().getModel('userInfo');
      const userRoles = userInfoModel.getProperty('/roles') || [];

      return aRoles.some(role => userRoles.includes(role));
    },

    /**
     * Check if current user has all specified roles
     * @param {array} aRoles - Array of role names to check
     * @returns {boolean} true if user has all the roles
     */
    hasAllRoles: function(aRoles) {
      const userInfoModel = this.getOwnerComponent().getModel('userInfo');
      const userRoles = userInfoModel.getProperty('/roles') || [];

      return aRoles.every(role => userRoles.includes(role));
    },

    /**
     * Get current user's roles
     * @returns {array} Array of role names
     */
    getUserRoles: function() {
      const userInfoModel = this.getOwnerComponent().getModel('userInfo');

      return userInfoModel.getProperty('/roles') || [];
    },

    /**
     * Check if user is Admin
     * @returns {boolean} true if user is Admin
     */
    isAdmin: function() {
      return this.hasRole('Admin');
    },

    /**
     * Navigate to route if user has permission
     * @param {string} sRouteName - Route name
     * @param {array} aRequiredRoles - Required roles for the route
     * @param {object} oParameters - Route parameters
     */
    navToWithPermission: function(sRouteName, aRequiredRoles, oParameters) {
      if (this.hasAnyRole(aRequiredRoles)) {
        this.getRouter().navTo(sRouteName, oParameters);

        return;
      }

      sap.m.MessageBox.error(this._getText('noPermissionMessage'));
    },

    /**
     * Resize splitter panels
     * @param {string} sLeftSize - Left panel size (e.g., '60%')
     * @param {string} sRightSize - Right panel size (e.g., '40%')
     */
    _resizePanels: function (sLeftSize, sRightSize) {
      const oLeftLayoutData = this.byId('leftPanelLayoutData');
      const oRightLayoutData = this.byId('rightPanelLayoutData');

      if (oLeftLayoutData) {
        oLeftLayoutData.setSize(sLeftSize);
      }
      if (oRightLayoutData) {
        oRightLayoutData.setSize(sRightSize);
      }
    }

  });
});
