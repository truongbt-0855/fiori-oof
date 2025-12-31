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
    }

  });
});
