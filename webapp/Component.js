sap.ui.define([
  'sap/ui/core/UIComponent',
  'sap/ui/model/json/JSONModel',
  'sap/ui/model/resource/ResourceModel',
  'sap/ui/Device',
  'sap/m/MessageBox',
  'com/internal/oof/utils/Permissions'
], (UIComponent, JSONModel, ResourceModel, Device, MessageBox, Permissions) => {
  'use strict';

  return UIComponent.extend('com.internal.oof.Component', {
    metadata: {
      interfaces: ['sap.ui.core.IAsyncContentCreation'],
      manifest: 'json'
    },

    init() {
      // call the init function of the parent
      UIComponent.prototype.init.apply(this, arguments);

      // set i18n model
      const i18nModel = new ResourceModel({
        bundleName: 'com.internal.oof.i18n.i18n'
      });

      this.setModel(i18nModel, 'i18n');

      // Initialize user info model
      const userInfoModel = new JSONModel({
        roles: [],
        isLoading: true,
        isLoaded: false
      });
      this.setModel(userInfoModel, 'userInfo');

      // Load user information before initializing router
      this._loadUserInfo().then(() => {
        // Attach route matched handler for permission checking
        this.getRouter().attachRouteMatched(this._onRouteMatched, this);

        // create the views based on the url/hash
        this.getRouter().initialize();
      }).catch((error) => {
        MessageBox.error('Failed to load user information. Please try again later.');
        console.error('Error loading user info:', error);
      });
    },

    /**
     * Load user information from backend API
     * @private
     * @returns {Promise} Promise that resolves when user info is loaded
     */
    _loadUserInfo() {
      return new Promise((resolve, reject) => {
        const userInfoModel = this.getModel('userInfo');

        // Get the usersService model to get the correct service URL
        const oUsersModel = this.getModel('usersOData');
        const sServiceUrl = oUsersModel.getServiceUrl();
        const sUrl = `${sServiceUrl}/getUserInfo`;

        fetch(sUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        })
          .then(response => {
            if (!response.ok) {
              throw new Error('Failed to load user information');
            }

            return response.json();
          })
          .then(data => {
            // Parse roles from userRoles array: [{role: {name: "Admin"}}]
            const roles = (data.userRoles || []).map(ur => ur.role.name);

            // Find Customer role to get soldToPartyId
            const customerRole = (data.userRoles || []).find(ur => ur.role.name === 'Customer');
            const soldToPartyId = customerRole ? customerRole.soldToPartyId : null;

            // Set all user information including full userRoles array
            userInfoModel.setProperty('/roles', roles);
            userInfoModel.setProperty('/soldToPartyId', soldToPartyId);
            userInfoModel.setProperty('/userRoles', data.userRoles || []);
            userInfoModel.setProperty('/isLoading', false);
            userInfoModel.setProperty('/isLoaded', true);
            userInfoModel.setProperty('/userId', data.ID);
            userInfoModel.setProperty('/email', data.email);
            userInfoModel.setProperty('/firstName', data.firstName);
            userInfoModel.setProperty('/lastName', data.lastName);
            userInfoModel.setProperty('/isActive', data.isActive);
            userInfoModel.setProperty('/userName', `${data.firstName} ${data.lastName}`);

            resolve(data);
          })
          .catch(error => {
            console.error('Error fetching user info:', error);
            userInfoModel.setProperty('/isLoading', false);
            userInfoModel.setProperty('/isLoaded', false);
            reject(error);
          });
      });
    },

    /**
     * Check if user has required role for the route
     * @private
     * @param {sap.ui.core.routing.Route} oEvent - Route matched event
     */
    _onRouteMatched(oEvent) {
      const routeName = oEvent.getParameter('name');
      const userInfoModel = this.getModel('userInfo');
      const roles = userInfoModel.getProperty('/roles') || [];

      // Check if route requires permission using Permissions constants
      const hasPermission = Permissions.hasRoutePermission(routeName, roles);

      if (Permissions.ROUTE_PERMISSIONS[routeName] && !hasPermission) {
        MessageBox.error(this.getModel('i18n').getProperty('noPermissionMessage'), {
          onClose: () => {
            // Navigate back to overview
            this.getRouter().navTo('overview');
          }
        });
      }
    },

    getContentDensityClass() {
      return Device.support.touch ? 'sapUiSizeCozy' : 'sapUiSizeCompact';
    }
  });
});
