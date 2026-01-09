// filepath: webapp/controller/EditSalesArea.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageBox',
    'sap/m/MessageToast',
    'sap/ui/core/ValueState'
  ],
  function (BaseController, JSONModel, MessageBox, MessageToast, ValueState) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.EditSalesArea', {

      onInit: function () {
        // Initialize form data model
        this._initializeModel();

        // Get the salesAreaOData model
        const oSalesAreaModel = this.getOwnerComponent().getModel('salesAreaOData');
        this.getView().setModel(oSalesAreaModel, 'salesAreaOData');

        // Get the usersOData model for user selection
        const oUsersModel = this.getOwnerComponent().getModel('usersOData');
        this.getView().setModel(oUsersModel, 'usersOData');

        // Attach route matched event
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('edit_sales_area').attachPatternMatched(this._onRouteMatched, this);
      },

      _initializeModel: function () {
        const oModel = new JSONModel({
          ID: '',
          description: '',
          salesOrganization: '',
          distributionChannel: '',
          division: '',
          sales_rep: [],
          sales_manager: [],
          finance_officer: [],
          credit_officer: [],
          descriptionState: ValueState.None,
          descriptionStateText: ''
        });
        this.getView().setModel(oModel, 'editModel');
      },

      _onRouteMatched: function (oEvent) {
        const sSalesAreaId = oEvent.getParameter('arguments').salesAreaId;
        this._loadSalesAreaData(sSalesAreaId);
      },

      _loadSalesAreaData: function (sSalesAreaId) {
        const oView = this.getView();
        const oSalesAreaModel = oView.getModel('salesAreaOData');
        const oEditModel = oView.getModel('editModel');

        oView.setBusy(true);

        // Get the service URL and make direct HTTP request
        const sServiceUrl = oSalesAreaModel.getServiceUrl();
        const sUrl = `${sServiceUrl}/SalesAreas/${sSalesAreaId}`;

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
              throw new Error('Failed to load sales area');
            }

            return response.json();
          })
          .then(oData => {
          // Set data to edit model
            oEditModel.setData({
              ID: oData.ID,
              description: oData.description || '',
              salesOrganization: oData.salesOrganization,
              distributionChannel: oData.distributionChannel,
              division: oData.division,
              sales_rep: oData.sales_rep || [],
              sales_manager: oData.sales_manager || [],
              finance_officer: oData.finance_officer || [],
              credit_officer: oData.credit_officer || [],
              descriptionState: ValueState.None,
              descriptionStateText: ''
            });

            oView.setBusy(false);
          })
          .catch(oError => {
            oView.setBusy(false);
            MessageBox.error(`${this._getText('loadSalesAreaError')}: ${oError.message}`);
            this.onNavBack();
          });
      },

      onNavBack: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('sales_area_list');
      },

      onCancel: function () {
        MessageBox.confirm(
          this._getText('confirmCancelMessage'),
          {
            onClose: (oAction) => {
              if (oAction === MessageBox.Action.OK) {
                this.onNavBack();
              }
            }
          }
        );
      },

      onSave: function () {
        if (!this._validateForm()) {
          MessageBox.error(this._getText('pleaseFillRequiredFields'));

          return;
        }

        const oEditModel = this.getView().getModel('editModel');
        const oData = oEditModel.getData();

        // Prepare data for update
        const oUpdateData = {
          description: oData.description,
          sales_rep: oData.sales_rep.map(user => user.ID),
          sales_manager: oData.sales_manager.map(user => user.ID),
          finance_officer: oData.finance_officer.map(user => user.ID),
          credit_officer: oData.credit_officer.map(user => user.ID)
        };

        this._updateSalesArea(oData.ID, oUpdateData);
      },

      _validateForm: function () {
        const oEditModel = this.getView().getModel('editModel');
        const sDescription = oEditModel.getProperty('/description');
        let bValid = true;

        // Validate description
        if (!sDescription || sDescription.trim() === '') {
          oEditModel.setProperty('/descriptionState', ValueState.Error);
          oEditModel.setProperty('/descriptionStateText', this._getText('descriptionRequired'));
          bValid = false;
        } else {
          oEditModel.setProperty('/descriptionState', ValueState.None);
          oEditModel.setProperty('/descriptionStateText', '');
        }

        return bValid;
      },

      _updateSalesArea: async function (sSalesAreaId, oUpdateData) {
        const oView = this.getView();
        const oSalesAreaModel = oView.getModel('salesAreaOData');

        oView.setBusy(true);

        try {
          // Get the service URL and make direct HTTP request
          const sServiceUrl = oSalesAreaModel.getServiceUrl();
          const sUrl = `${sServiceUrl}/SalesAreas/${sSalesAreaId}`;

          // Fetch CSRF token first (required for BTP deployment)
          const tokenResponse = await fetch(sServiceUrl, {
            method: 'HEAD',
            headers: {
              'X-CSRF-Token': 'Fetch'
            },
            credentials: 'include'
          });

          const sCsrfToken = tokenResponse.headers.get('X-CSRF-Token');

          const oHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          };

          // Add CSRF token if available
          if (sCsrfToken) {
            oHeaders['X-CSRF-Token'] = sCsrfToken;
          }

          const response = await fetch(sUrl, {
            method: 'PATCH',
            headers: oHeaders,
            credentials: 'include',
            body: JSON.stringify(oUpdateData)
          });

          if (!response.ok) {
            throw new Error(this._getText('updateSalesAreaError'));
          }

          MessageToast.show(this._getText('salesAreaUpdated'));
          this.onNavBack();

          return await response.json();

        } catch (error) {
          MessageBox.error(`${this._getText('updateSalesAreaError')}: ${error.message}`);
        } finally {
          oView.setBusy(false);
        }
      },

      onDeleteUser: function (oEvent) {
        const oItem = oEvent.getParameter('listItem');
        const sPath = oItem.getBindingContext('editModel').getPath();
        const aPathParts = sPath.split('/');
        const sRole = aPathParts[1]; // sales_rep, sales_manager, etc.
        const iIndex = parseInt(aPathParts[2]);

        const oEditModel = this.getView().getModel('editModel');
        const aUsers = oEditModel.getProperty(`/${ sRole}`);

        aUsers.splice(iIndex, 1);
        oEditModel.setProperty(`/${ sRole}`, aUsers);
      },

      onAddUser: function (oEvent) {
        const sRole = oEvent.getSource().data('role');
        this._showUserSelectionDialog(sRole);
      },

      _showUserSelectionDialog: function (sRole) {
        const oView = this.getView();

        if (!this._oUserDialog) {
          this._oUserDialog = sap.ui.xmlfragment(oView.getId(), 'com.internal.oof.fragment.UserSelectionDialog', this);
          oView.addDependent(this._oUserDialog);
        }

        this._currentRole = sRole;
        this._oUserDialog.open();
      },

      onUserDialogSearch: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        const oFilter = new sap.ui.model.Filter({
          filters: [
            new sap.ui.model.Filter('firstName', sap.ui.model.FilterOperator.Contains, sValue),
            new sap.ui.model.Filter('lastName', sap.ui.model.FilterOperator.Contains, sValue),
            new sap.ui.model.Filter('email', sap.ui.model.FilterOperator.Contains, sValue)
          ],
          and: false
        });

        const oBinding = oEvent.getSource().getBinding('items');
        oBinding.filter([oFilter]);
      },

      onUserDialogConfirm: function (oEvent) {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        const oEditModel = this.getView().getModel('editModel');
        const sRole = this._currentRole;
        const aCurrentUsers = oEditModel.getProperty(`/${ sRole}`);

        aSelectedItems.forEach(oItem => {
          const oContext = oItem.getBindingContext('usersOData');
          const oUser = oContext.getObject();

          // Check if user already exists
          const bExists = aCurrentUsers.some(user => user.ID === oUser.ID);
          if (!bExists) {
            aCurrentUsers.push({
              ID: oUser.ID,
              firstName: oUser.firstName,
              lastName: oUser.lastName,
              email: oUser.email
            });
          }
        });

        oEditModel.setProperty(`/${ sRole}`, aCurrentUsers);
      },

      onUserDialogCancel: function () {
        this._oUserDialog.close();
      }
    });
  }
);
