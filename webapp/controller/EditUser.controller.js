// filepath: webapp/controller/EditUser.controller.js
sap.ui.define(
  [
    './BaseController',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageBox',
    'sap/m/MessageToast',
    'sap/ui/core/ValueState',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/ui/core/Fragment',
    '../mixin/UserRolesMixin',
    '../mixin/CsrfMixin'
  ],
  function (BaseController, JSONModel, MessageBox, MessageToast, ValueState, Filter, FilterOperator, Fragment, UserRolesMixin, CsrfMixin) {
    'use strict';

    return BaseController.extend('com.internal.oof.controller.EditUser', {

      onInit: function () {
        // Initialize form data model
        this._initializeModel();

        // Get the usersOData model
        const oUsersModel = this.getOwnerComponent().getModel('usersOData');
        this.getView().setModel(oUsersModel, 'usersOData');

        // Get the salesAreaOData model
        const oSalesAreaModel = this.getOwnerComponent().getModel('salesAreaOData');
        this.getView().setModel(oSalesAreaModel, 'salesAreaOData');

        // Initialize roles model
        const oRolesModel = new JSONModel({
          userRoles: []
        });
        this.getView().setModel(oRolesModel, 'rolesModel');

        // Attach route matched event
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.getRoute('edit_user').attachPatternMatched(this._onRouteMatched, this);
      },

      _initializeModel: function () {
        const oModel = new JSONModel({
          ID: '',
          email: '',
          firstName: '',
          lastName: '',
          emailState: ValueState.None,
          emailStateText: '',
          firstNameState: ValueState.None,
          firstNameStateText: '',
          lastNameState: ValueState.None,
          lastNameStateText: ''
        });
        this.getView().setModel(oModel);
      },

      _onRouteMatched: function (oEvent) {
        const sUserId = oEvent.getParameter('arguments').userId;
        this._sCurrentUserId = sUserId;
        this._loadUserData(sUserId);
      },

      /**
       * Load user data from OData service
       * @private
       * @param {string} sUserId - User ID
       */
      _loadUserData: function (sUserId) {
        const that = this;
        const oUsersModel = this.getView().getModel('usersOData');
        const oModel = this.getView().getModel();
        const oRolesModel = this.getView().getModel('rolesModel');

        this.getView().setBusy(true);

        // Bind to the specific user
        const oContext = oUsersModel.bindContext(`/Users(${sUserId})`);

        oContext.requestObject().then(function (oUserData) {
          that.getView().setBusy(false);

          // Set user data to form model
          oModel.setProperty('/ID', oUserData.ID);
          oModel.setProperty('/email', oUserData.email);
          oModel.setProperty('/firstName', oUserData.firstName);
          oModel.setProperty('/lastName', oUserData.lastName);
          oModel.setProperty('/isActive', oUserData.isActive);

          // Reset validation states
          oModel.setProperty('/emailState', ValueState.None);
          oModel.setProperty('/emailStateText', '');
          oModel.setProperty('/firstNameState', ValueState.None);
          oModel.setProperty('/firstNameStateText', '');
          oModel.setProperty('/lastNameState', ValueState.None);
          oModel.setProperty('/lastNameStateText', '');

          // Sort and set roles
          let aUserRoles = oUserData.userRoles || [];
          aUserRoles = UserRolesMixin.sortUserRoles(aUserRoles);

          // Initialize selectedKeys for each role
          aUserRoles.forEach((oRole) => {
            // Initialize edit enabled flag (default disabled)
            oRole.isEditEnabled = false;

            // Initialize validation state
            oRole.salesAreaValueState = ValueState.None;
            oRole.salesAreaValueStateText = '';
            oRole.soldToPartyValueState = ValueState.None;
            oRole.soldToPartyValueStateText = '';
            oRole.customerValueState = ValueState.None;
            oRole.customerValueStateText = '';

            // Initialize selected sales area IDs
            oRole.selectedSalesAreaIds = [];
            if (oRole.userSalesAreas && oRole.userSalesAreas.length > 0) {
              oRole.selectedSalesAreaIds = oRole.userSalesAreas.map((item) => item.salesArea.ID);
            }

            // Initialize selected dealer IDs
            oRole.selectedDealerIds = [];
            if (oRole.dealerIds && oRole.dealerIds.length > 0) {
              oRole.selectedDealerIds = oRole.dealerIds.map((dealer) => dealer.ID);
            }

            // Initialize selected customer IDs
            oRole.selectedCustomerIds = [];
            if (oRole.customerIds && oRole.customerIds.length > 0) {
              oRole.selectedCustomerIds = oRole.customerIds.map((customer) => customer.ID);
            }
          });

          oRolesModel.setProperty('/userRoles', aUserRoles);
        }).catch(function () {
          that.getView().setBusy(false);
          MessageBox.error(that._getText('userLoadError'));
          that.onNavBack();
        });
      },

      onNavBack: function () {
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('user_list');
      },

      onCancel: function () {
        const that = this;
        MessageBox.confirm(
          this._getText('confirmCancelMessage'),
          {
            onClose: function (oAction) {
              if (oAction === MessageBox.Action.OK) {
                that.onNavBack();
              }
            }
          }
        );
      },

      /**
       * Validate email field on change
       */
      onEmailChange: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        this._validateEmail(sValue);
      },

      /**
       * Validate first name field on change
       */
      onFirstNameChange: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        this._validateFirstName(sValue);
      },

      /**
       * Validate last name field on change
       */
      onLastNameChange: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        this._validateLastName(sValue);
      },

      onRoleEditToggle: function (oEvent) {
        const oSource = oEvent.getSource();
        const oBindingContext = oSource.getBindingContext('rolesModel');
        const sPath = oBindingContext.getPath();
        const oRolesModel = this.getView().getModel('rolesModel');
        const bSelected = oEvent.getParameter('selected');

        // Set edit mode based on checkbox selection
        oRolesModel.setProperty(`${sPath}/isEditEnabled`, bSelected);

        // Reset validation state when toggling
        oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`, '');
        oRolesModel.setProperty(`${sPath}/soldToPartyValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/soldToPartyValueStateText`, '');
        oRolesModel.setProperty(`${sPath}/customerValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/customerValueStateText`, '');
      },

      /**
       * Add a new role
       */
      onAddRole: async function () {
        const that = this;

        // Load available roles if not already loaded
        if (!this._oRoleSelectDialog) {
          this._oRoleSelectDialog = await Fragment.load({
            id: this.getView().getId(),
            name: 'com.internal.oof.fragment.RoleSelectDialog',
            controller: this
          });
          this.getView().addDependent(this._oRoleSelectDialog);
        }

        // Clear any previous selections
        this._oRoleSelectDialog.getItems().forEach(function(oItem) {
          oItem.setSelected(false);
        });

        // Get all roles from backend
        this._loadAvailableRoles().then(() => {
          that._oRoleSelectDialog.open();
        });
      },

      /**
       * Load available roles from backend
       * @private
       */
      _loadAvailableRoles: function () {
        const that = this;
        const oRolesODataModel = this.getOwnerComponent().getModel('rolesOData');
        const oRolesModel = this.getView().getModel('rolesModel');
        const aCurrentUserRoles = oRolesModel.getProperty('/userRoles') || [];
        const aCurrentRoleNames = aCurrentUserRoles.map(r => r.role && r.role.name).filter(Boolean);

        return new Promise((resolve, reject) => {
          const oBinding = oRolesODataModel.bindList('/Roles', null, null, null, {
            $filter: 'isActive eq true'
          });

          oBinding.requestContexts().then((aContexts) => {
            const aAllRoles = aContexts.map(oContext => oContext.getObject());

            // Mark roles that are already assigned to user
            const aAvailableRoles = aAllRoles.map(role => {
              return {
                ...role,
                isAlreadyAssigned: aCurrentRoleNames.includes(role.name)
              };
            });

            oRolesModel.setProperty('/availableRoles', aAvailableRoles);
            resolve();
          }).catch((oError) => {
            MessageBox.error(that._getText('loadRolesError'));
            reject(oError);
          });
        });
      },

      /**
       * Handle role selection from dialog
       */
      onRoleSelect: function (oEvent) {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        const oRolesModel = this.getView().getModel('rolesModel');
        const aCurrentUserRoles = oRolesModel.getProperty('/userRoles') || [];

        // Get current role names to prevent duplicates
        const aCurrentRoleNames = aCurrentUserRoles.map(r => r.role && r.role.name).filter(Boolean);

        aSelectedItems.forEach((oItem) => {
          const oContext = oItem.getBindingContext('rolesModel');
          const oSelectedRole = oContext.getObject();

          // Check if role already exists in current user roles
          if (aCurrentRoleNames.includes(oSelectedRole.name)) {
            return; // Skip if already exists
          }

          // Create new role entry with edit mode enabled
          const oNewRoleEntry = {
            role: {
              ID: oSelectedRole.ID,
              name: oSelectedRole.name,
              description: oSelectedRole.description
            },
            isEditEnabled: true,
            isNew: true,
            userSalesAreas: [],
            dealerIds: [],
            customerIds: [],
            soldToPartyId: null,
            selectedSalesAreaIds: [],
            selectedDealerIds: [],
            selectedCustomerIds: [],
            salesAreaValueState: ValueState.None,
            salesAreaValueStateText: '',
            soldToPartyValueState: ValueState.None,
            soldToPartyValueStateText: '',
            customerValueState: ValueState.None,
            customerValueStateText: ''
          };

          aCurrentUserRoles.push(oNewRoleEntry);
          aCurrentRoleNames.push(oSelectedRole.name);
        });

        oRolesModel.setProperty('/userRoles', aCurrentUserRoles);
      },

      /**
       * Handle role select dialog cancel
       */
      onRoleSelectCancel: function () {
        // Dialog auto-closes on cancel
      },

      /**
       * Delete a role
       */
      onDeleteRole: function (oEvent) {
        const that = this;
        const oSource = oEvent.getSource();
        const oBindingContext = oSource.getBindingContext('rolesModel');
        const oRole = oBindingContext.getObject();
        const sRoleName = oRole.role.name;

        MessageBox.confirm(
          this._getText('confirmDeleteRole', [sRoleName]),
          {
            title: this._getText('confirmDeleteTitle'),
            onClose: function (oAction) {
              if (oAction === MessageBox.Action.OK) {
                that._markRoleForDeletion(oBindingContext);
              }
            }
          }
        );
      },

      /**
       * Mark role for deletion (will be removed when Save Roles is clicked)
       * @private
       */
      _markRoleForDeletion: function (oBindingContext) {
        const oRolesModel = this.getView().getModel('rolesModel');
        const aUserRoles = oRolesModel.getProperty('/userRoles');
        const oRole = oBindingContext.getObject();

        // Find and remove role from array
        const iIndex = aUserRoles.indexOf(oRole);
        if (iIndex > -1) {
          aUserRoles.splice(iIndex, 1);
          oRolesModel.setProperty('/userRoles', aUserRoles);
          MessageToast.show(this._getText('roleMarkedForDeletion'));
        }
      },

      /**
       * Generic field validation
       * @private
       * @param {string} fieldName - Field name (email, firstName, lastName)
       * @param {string} sValue - Optional value to validate (from event), if not provided uses model property
       * @param {Array} validationRules - Array of validation rules to apply
       * @returns {boolean} true if valid
       */
      _validateField: function (fieldName, sValue, validationRules) {
        const oModel = this.getView().getModel();
        const sFieldValue = sValue !== undefined ? sValue : oModel.getProperty(`/${fieldName}`);

        // Check each validation rule
        for (const rule of validationRules) {
          const result = rule.validate(sFieldValue);
          if (!result.isValid) {
            oModel.setProperty(`/${fieldName}State`, ValueState.Error);
            oModel.setProperty(`/${fieldName}StateText`, this._getText(rule.errorKey));

            return false;
          }
        }

        // All validations passed
        oModel.setProperty(`/${fieldName}State`, ValueState.Success);
        oModel.setProperty(`/${fieldName}StateText`, '');

        return true;
      },

      /**
       * Validate email format
       * @private
       * @param {string} sValue - Optional value to validate (from event), if not provided uses model property
       * @returns {boolean} true if valid
       */
      _validateEmail: function (sValue) {
        return this._validateField('email', sValue, [
          {
            validate: (value) => ({ isValid: value && value.trim() !== '' }),
            errorKey: 'emailRequiredError'
          },
          {
            validate: (value) => ({ isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) }),
            errorKey: 'emailFormatError'
          }
        ]);
      },

      /**
       * Validate first name
       * @private
       * @param {string} sValue - Optional value to validate (from event), if not provided uses model property
       * @returns {boolean} true if valid
       */
      _validateFirstName: function (sValue) {
        return this._validateField('firstName', sValue, [
          {
            validate: (value) => ({ isValid: value && value.trim() !== '' }),
            errorKey: 'firstNameRequiredError'
          },
          {
            validate: (value) => ({ isValid: value.trim().length >= 2 }),
            errorKey: 'firstNameMinLengthError'
          }
        ]);
      },

      /**
       * Validate last name
       * @private
       * @param {string} sValue - Optional value to validate (from event), if not provided uses model property
       * @returns {boolean} true if valid
       */
      _validateLastName: function (sValue) {
        return this._validateField('lastName', sValue, [
          {
            validate: (value) => ({ isValid: value && value.trim() !== '' }),
            errorKey: 'lastNameRequiredError'
          },
          {
            validate: (value) => ({ isValid: value.trim().length >= 2 }),
            errorKey: 'lastNameMinLengthError'
          }
        ]);
      },

      /**
       * Validate all form fields
       * @private
       * @returns {boolean} true if all fields are valid
       */
      _validateForm: function () {
        const bEmailValid = this._validateEmail();
        const bFirstNameValid = this._validateFirstName();
        const bLastNameValid = this._validateLastName();

        return bEmailValid && bFirstNameValid && bLastNameValid;
      },

      /**
       * Save user changes
       */
      onSaveBasicInfo: function () {
        const that = this;

        // Validate form
        if (!this._validateForm()) {
          MessageToast.show(this._getText('formValidationError'));

          return;
        }

        const oModel = this.getView().getModel();
        const oUsersModel = this.getView().getModel('usersOData');
        const sUserId = oModel.getProperty('/ID');

        // Prepare updated user data
        const oUserData = {
          firstName: oModel.getProperty('/firstName').trim(),
          lastName: oModel.getProperty('/lastName').trim(),
          isActive: oModel.getProperty('/isActive')
        };

        // Show busy indicator
        this.getView().setBusy(true);

        // Bind to the context and update properties
        const oBindingContext = oUsersModel.bindContext(`/Users(${sUserId})`);

        oBindingContext.getBoundContext().requestObject()
          .then(function () {
            const oBoundContext = oBindingContext.getBoundContext();

            // Set properties on the bound context
            oBoundContext.setProperty('firstName', oUserData.firstName);
            oBoundContext.setProperty('lastName', oUserData.lastName);
            oBoundContext.setProperty('isActive', oUserData.isActive);

            // Submit batch
            return oUsersModel.submitBatch(oUsersModel.getUpdateGroupId());
          })
          .then(function () {
            that.getView().setBusy(false);
            MessageToast.show(that._getText('userUpdatedSuccess'));
          })
          .catch(function (oError) {
            that.getView().setBusy(false);

            let sErrorMessage = that._getText('userUpdatedError');
            if (oError && oError.message) {
              sErrorMessage = oError.message;
            }

            MessageBox.error(sErrorMessage);
          });
      },

      /**
       * Handle sales area selection change
       * @param {sap.ui.base.Event} oEvent - Selection change event
       */
      onSalesAreaSelectionChange: function (oEvent) {
        const oMultiComboBox = oEvent.getSource();
        const aSelectedKeys = oMultiComboBox.getSelectedKeys();
        const oContext = oMultiComboBox.getBindingContext('rolesModel');
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = oContext.getPath();

        oRolesModel.setProperty(`${sPath}/selectedSalesAreaIds`, aSelectedKeys);
      },

      /**
       * Handle sales area value help request
       * @param {sap.ui.base.Event} oEvent - Value help event
       */
      onSalesAreaValueHelp: function (oEvent) {
        const oInput = oEvent.getSource();
        this._currentRoleContext = oInput.getBindingContext('rolesModel');
        this._openSalesAreaSelectionDialog();
      },

      /**
       * Handle sold to party value help request
       * @param {sap.ui.base.Event} oEvent - Value help event
       */
      onSoldToPartyValueHelp: function (oEvent) {
        const oInput = oEvent.getSource();
        this._currentRoleContext = oInput.getBindingContext('rolesModel');
        this._openSoldToPartyDialog();
      },

      /**
       * Open sold to party dialog from fragment
       * @private
       */
      _openSoldToPartyDialog: function () {
        const that = this;

        // Initialize pagination state
        this._soldToPartyCurrentPage = 0;
        this._soldToPartyPageSize = 15;
        this._soldToPartyHasMore = true;

        if (!this._soldToPartyDialog) {
          Fragment.load({
            id: this.getView().getId(),
            name: 'com.internal.oof.fragment.SoldToPartyValueHelp',
            controller: this
          }).then(function (oDialog) {
            that._soldToPartyDialog = oDialog;
            that.getView().addDependent(oDialog);

            // Set single selection mode for Edit User
            that._soldToPartyDialog.setMultiSelect(false);

            // Initialize soldToParty model if not exists
            if (!that.getView().getModel('soldToParty')) {
              const oSoldToPartyModel = new JSONModel([]);
              that.getView().setModel(oSoldToPartyModel, 'soldToParty');
            }

            // Load sold to party data
            that._loadSoldToPartyData();
            that._soldToPartyDialog.open();
          });

          return;
        }

        // Set single selection mode for Edit User
        this._soldToPartyDialog.setMultiSelect(false);

        this._loadSoldToPartyData();
        this._soldToPartyDialog.open();
      },

      /**
       * Load sold to party data from OData service
       * @private
       * @param {string} sSearchTerm - Optional search term to filter results
       */
      _loadSoldToPartyData: function (sSearchTerm) {
        const that = this;
        const oSoldToPartyModel = this.getView().getModel('soldToParty');

        // Get soldToOData model
        const oSoldToODataModel = this.getOwnerComponent().getModel('soldToOData');
        if (!oSoldToODataModel) {
          console.error('soldToOData model not found');
          MessageToast.show(this._getText('failedToLoadSoldToParty'));

          return;
        }

        // Show busy indicator
        if (this._soldToPartyDialog) {
          this._soldToPartyDialog.setBusy(true);
        }

        // Reset pagination and load first page
        this._soldToPartyCurrentPage = 1;

        // Bind to OData function for loading sold to party
        const oOperation = oSoldToODataModel.bindContext('/loadSoldToParty(...)');
        oOperation.setParameter('CurrentPage', this._soldToPartyCurrentPage);
        oOperation.setParameter('PageSize', this._soldToPartyPageSize);

        // Add search parameter if provided
        if (sSearchTerm) {
          oOperation.setParameter('SoldTo', sSearchTerm);
        }

        oOperation.execute()
          .then(function () {
            const oResult = oOperation.getBoundContext().getObject();
            const aSoldToPartyData = oResult.soldToParty || [];

            // Set initial data
            oSoldToPartyModel.setData(aSoldToPartyData);

            // Check if there are more items
            that._soldToPartyHasMore = aSoldToPartyData.length === that._soldToPartyPageSize;

            // Set selected item after data is loaded
            that._setSelectedSoldToParty();
          })
          .catch(function (oError) {
            MessageToast.show(that._getText('failedToLoadSoldToParty'));
          })
          .finally(function () {
            if (that._soldToPartyDialog) {
              that._soldToPartyDialog.setBusy(false);
            }
          });
      },

      /**
       * Load more sold to party data (pagination)
       * @private
       */
      _loadMoreSoldToPartyData: function () {
        // Don't load if there's no more data or already loading
        if (!this._soldToPartyHasMore || (this._soldToPartyDialog && this._soldToPartyDialog.getBusy())) {
          return;
        }

        const that = this;
        const oSoldToPartyModel = this.getView().getModel('soldToParty');
        const aCurrentData = oSoldToPartyModel.getData() || [];

        // Get soldToOData model
        const oSoldToODataModel = this.getOwnerComponent().getModel('soldToOData');
        if (!oSoldToODataModel) {
          return;
        }

        // Show busy indicator
        if (this._soldToPartyDialog) {
          this._soldToPartyDialog.setBusy(true);
        }

        // Load next page
        this._soldToPartyCurrentPage++;

        // Bind to OData function for loading sold to party
        const oOperation = oSoldToODataModel.bindContext('/loadSoldToParty(...)');
        oOperation.setParameter('CurrentPage', this._soldToPartyCurrentPage);
        oOperation.setParameter('PageSize', this._soldToPartyPageSize);

        // Add search parameter if exists
        if (this._soldToPartySearchTerm) {
          oOperation.setParameter('SoldTo', this._soldToPartySearchTerm);
        }

        oOperation.execute()
          .then(function () {
            const oResult = oOperation.getBoundContext().getObject();
            const aNewData = oResult.soldToParty || [];

            // Append new data to existing data
            const aCombinedData = aCurrentData.concat(aNewData);
            oSoldToPartyModel.setData(aCombinedData);

            // Check if there are more items
            that._soldToPartyHasMore = aNewData.length === that._soldToPartyPageSize;

            // Re-apply selection after loading more
            that._setSelectedSoldToParty();
          })
          .catch(function (oError) {
            console.error('Error loading more sold to party data:', oError);
            // Revert page counter on error
            that._soldToPartyCurrentPage--;
          })
          .finally(function () {
            if (that._soldToPartyDialog) {
              that._soldToPartyDialog.setBusy(false);
            }
          });
      },

      /**
       * Set selected sold to party in dialog
       * @private
       */
      _setSelectedSoldToParty: function () {
        if (!this._soldToPartyDialog || !this._currentRoleContext) {
          return;
        }

        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();
        const sSoldToPartyId = oRolesModel.getProperty(`${sPath}/soldToPartyId`);

        if (!sSoldToPartyId) {
          return;
        }

        // Wait for items to be loaded
        setTimeout(function () {
          const aItems = this._soldToPartyDialog.getItems();
          aItems.forEach(function (oItem) {
            const oContext = oItem.getBindingContext('soldToParty');
            if (oContext) {
              const sItemId = oContext.getProperty('name');
              if (sItemId === sSoldToPartyId) {
                oItem.setSelected(true);
              }
            }
          });
        }.bind(this), 100);
      },

      /**
       * Handle sold to party dialog update finished
       * @param {sap.ui.base.Event} oEvent - Update finished event
       */
      onSoldToDialogUpdateFinished: function (oEvent) {
        // Check if this is a growing event (user scrolled to load more)
        const sReason = oEvent.getParameter('reason');
        if (sReason === 'Growing') {
          this._loadMoreSoldToPartyData();

          return;
        }
        // Set selected sold to party after initial load
        this._setSelectedSoldToParty();
      },

      /**
       * Handle search in sold to party dialog
       * @param {sap.ui.base.Event} oEvent - Search event
       */
      onSoldToPartySearch: function (oEvent) {
        const sValue = oEvent.getParameter('value');

        // Store search term for pagination
        this._soldToPartySearchTerm = sValue || null;

        // Load data from API with search term
        this._loadSoldToPartyData(sValue || null);
      },

      /**
       * Handle value help OK press (for sold to party)
       * @param {sap.ui.base.Event} oEvent - Confirm event
       */
      onValueHelpOkPress: function (oEvent) {
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();

        // Check if dialog is in single select mode
        const bMultiSelect = this._soldToPartyDialog.getMultiSelect();
        let oSelectedItem;

        if (bMultiSelect) {
          // Multi-select mode: get first item from selectedItems
          const aSelectedItems = oEvent.getParameter('selectedItems');
          if (aSelectedItems && aSelectedItems.length > 0) {
            oSelectedItem = aSelectedItems[0];
          }
        } else {
          // Single select mode: get selectedItem
          oSelectedItem = oEvent.getParameter('selectedItem');
        }

        if (oSelectedItem) {
          const oContext = oSelectedItem.getBindingContext('soldToParty');
          const sSoldToPartyId = oContext.getProperty('name');

          // Update the role model with selected sold to party ID
          oRolesModel.setProperty(`${sPath}/soldToPartyId`, sSoldToPartyId);

          // Clear error state when value is selected
          oRolesModel.setProperty(`${sPath}/soldToPartyValueState`, ValueState.None);
          oRolesModel.setProperty(`${sPath}/soldToPartyValueStateText`, '');
        }

        // Clear search term
        this._soldToPartySearchTerm = null;
      },

      /**
       * Handle value help cancel press (for sold to party)
       */
      onValueHelpCancelPress: function () {
        // Clear search term
        this._soldToPartySearchTerm = null;
      },

      /**
       * Open sales area selection dialog from fragment
       * @private
       */
      _openSalesAreaSelectionDialog: function () {
        const that = this;

        if (!this._salesAreaDialog) {
          Fragment.load({
            id: this.getView().getId(),
            name: 'com.internal.oof.fragment.SalesAreaSelectionDialog',
            controller: this
          }).then(function (oDialog) {
            that._salesAreaDialog = oDialog;
            that.getView().addDependent(oDialog);
            that._setSelectedSalesAreasInDialog();
            that._salesAreaDialog.open();
          });

          return;
        }

        this._setSelectedSalesAreasInDialog();
        this._salesAreaDialog.open();
      },

      /**
       * Set selected sales areas in dialog based on current role data
       * @private
       */
      _setSelectedSalesAreasInDialog: function () {
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();
        const aSelectedSalesAreaIds = oRolesModel.getProperty(`${sPath}/selectedSalesAreaIds`) || [];

        // Store selected sales area IDs for later use
        this._selectedSalesAreaIds = aSelectedSalesAreaIds;

        // Detach previous handler if exists
        if (this._salesAreaUpdateFinishedHandler) {
          this._salesAreaDialog.detachUpdateFinished(this._salesAreaUpdateFinishedHandler);
        }

        // Attach handler to SelectDialog's updateFinished event
        const that = this;
        this._salesAreaUpdateFinishedHandler = function () {
          that._applySelectionToSalesAreaItems();
        };
        this._salesAreaDialog.attachUpdateFinished(this._salesAreaUpdateFinishedHandler);

        // Apply selection immediately for already loaded items
        this._applySelectionToSalesAreaItems();
      },

      /**
       * Apply selection to sales area items based on stored selected IDs
       * @private
       */
      _applySelectionToSalesAreaItems: function () {
        if (!this._selectedSalesAreaIds || this._selectedSalesAreaIds.length === 0) {
          return;
        }

        const aItems = this._salesAreaDialog.getItems();

        // Set selected property for each matching item
        aItems.forEach(function (oItem) {
          const oContext = oItem.getBindingContext('salesAreaOData');
          if (oContext) {
            const sSalesAreaId = oContext.getProperty('ID');
            if (this._selectedSalesAreaIds.indexOf(sSalesAreaId) !== -1) {
              oItem.setSelected(true);
            }
          }
        }.bind(this));
      },

      /**
       * Handle search in sales area selection dialog
       * @param {sap.ui.base.Event} oEvent - Search event
       */
      onSalesAreaDialogSearch: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        const oFilter = new Filter({
          filters: [
            new Filter('ID', FilterOperator.Contains, sValue),
            new Filter('description', FilterOperator.Contains, sValue)
          ],
          and: false
        });

        oEvent.getSource().getBinding('items').filter([oFilter]);
      },

      /**
       * Handle confirm in sales area selection dialog
       * @param {sap.ui.base.Event} oEvent - Confirm event
       */
      onSalesAreaDialogConfirm: function (oEvent) {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();

        if (aSelectedItems && aSelectedItems.length > 0) {
          const aSelectedSalesAreas = aSelectedItems.map(function (oItem) {
            const oContext = oItem.getBindingContext('salesAreaOData');

            return oContext.getObject();
          });

          // Extract sales area IDs
          const aSelectedSalesAreaIds = aSelectedSalesAreas.map(function (oSalesArea) {
            return oSalesArea.ID;
          });

          // Update the role model with selected sales areas and their IDs
          oRolesModel.setProperty(`${sPath}/userSalesAreas`, aSelectedSalesAreas.map(function (oSalesArea) {
            return { salesArea: oSalesArea };
          }));
          oRolesModel.setProperty(`${sPath}/selectedSalesAreaIds`, aSelectedSalesAreaIds);

          // Clear error state when value is selected
          oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.None);
          oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`, '');
        }
      },

      /**
       * Handle cancel in sales area selection dialog
       */
      onSalesAreaDialogCancel: function () {
        // Just close the dialog
      },

      /**
       * Handle dealer value help request
       * @param {sap.ui.base.Event} oEvent - Value help event
       */
      onDealerValueHelp: function (oEvent) {
        const oInput = oEvent.getSource();
        this._currentRoleContext = oInput.getBindingContext('rolesModel');
        this._currentUserType = 'dealer';
        this._openUserSelectionDialog();
      },

      /**
       * Handle customer value help request
       * @param {sap.ui.base.Event} oEvent - Value help event
       */
      onCustomerValueHelp: function (oEvent) {
        const oInput = oEvent.getSource();
        this._currentRoleContext = oInput.getBindingContext('rolesModel');
        this._currentUserType = 'customer';
        this._openUserSelectionDialog();
      },

      /**
       * Open user selection dialog from fragment
       * @private
       */
      _openUserSelectionDialog: function () {
        const that = this;

        if (!this._userSelectionDialog) {
          Fragment.load({
            id: this.getView().getId(),
            name: 'com.internal.oof.fragment.UserSelectionDialog',
            controller: this
          }).then(function (oDialog) {
            that._userSelectionDialog = oDialog;
            that.getView().addDependent(oDialog);
            that._setSelectedItemsInDialog();
            that._userSelectionDialog.open();
          });

          return;
        }

        this._setSelectedItemsInDialog();
        this._userSelectionDialog.open();
      },

      /**
       * Set selected items in dialog based on current role data
       * @private
       */
      _setSelectedItemsInDialog: function () {
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();
        const sPropertyName = this._currentUserType === 'dealer' ? 'dealerIds' : 'customerIds';
        const aSelectedUsers = oRolesModel.getProperty(`${sPath}/${sPropertyName}`) || [];

        // Store selected user IDs for later use
        this._selectedUserIds = aSelectedUsers.map(function (oUser) {
          return oUser.ID;
        });

        // Detach previous handler if exists
        if (this._updateFinishedHandler) {
          this._userSelectionDialog.detachUpdateFinished(this._updateFinishedHandler);
        }

        // Attach handler to SelectDialog's updateFinished event - fires on initial load, growing, and search
        const that = this;
        this._updateFinishedHandler = function () {
          that._applySelectionToItems();
        };
        this._userSelectionDialog.attachUpdateFinished(this._updateFinishedHandler);

        // Apply selection immediately for already loaded items
        this._applySelectionToItems();
      },

      /**
       * Apply selection to items based on stored selected IDs
       * @private
       */
      _applySelectionToItems: function () {
        if (!this._selectedUserIds || this._selectedUserIds.length === 0) {
          return;
        }

        const aItems = this._userSelectionDialog.getItems();

        // Set selected property for each matching item
        aItems.forEach(function (oItem) {
          const oContext = oItem.getBindingContext('usersOData');
          if (oContext) {
            const sUserId = oContext.getProperty('ID');
            if (this._selectedUserIds.indexOf(sUserId) !== -1) {
              oItem.setSelected(true);
            }
          }
        }.bind(this));
      },

      /**
       * Handle search in user selection dialog
       * @param {sap.ui.base.Event} oEvent - Search event
       */
      onUserDialogSearch: function (oEvent) {
        const sValue = oEvent.getParameter('value');
        const oFilter = new Filter({
          filters: [
            new Filter('firstName', FilterOperator.Contains, sValue),
            new Filter('lastName', FilterOperator.Contains, sValue),
            new Filter('email', FilterOperator.Contains, sValue)
          ],
          and: false
        });

        oEvent.getSource().getBinding('items').filter([oFilter]);
      },

      /**
       * Formatter to display user names
       * @param {Array} aUsers - Array of user objects
       * @returns {string} Formatted user names
       */
      formatUserNames: function (aUsers) {
        if (!aUsers || aUsers.length === 0) {
          return '';
        }

        return aUsers.map(function (oUser) {
          return `${oUser.firstName } ${ oUser.lastName}`;
        }).join(', ');
      },

      /**
       * Formatter to display sales area names
       * @param {Array} aUserSalesAreas - Array of user sales area objects
       * @returns {string} Formatted sales area names
       */
      formatSalesAreaNames: function (aUserSalesAreas) {
        if (!aUserSalesAreas || aUserSalesAreas.length === 0) {
          return '';
        }

        return aUserSalesAreas.map(function (oUserSalesArea) {
          return oUserSalesArea.salesArea.ID;
        }).join(', ');
      },

      /**
       * Handle confirm in user selection dialog
       * @param {sap.ui.base.Event} oEvent - Confirm event
       */
      onUserDialogConfirm: function (oEvent) {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        const oRolesModel = this.getView().getModel('rolesModel');
        const sPath = this._currentRoleContext.getPath();

        if (!aSelectedItems || !aSelectedItems.length) {
          return;
        }

        const aSelectedUsers = aSelectedItems.map(function (oItem) {
          const oContext = oItem.getBindingContext('usersOData');

          return oContext.getObject();
        });

        // Extract user IDs
        const aSelectedUserIds = aSelectedUsers.map(function (oUser) {
          return oUser.ID;
        });

        // Update the role model with selected users and their IDs
        if (this._currentUserType === 'dealer') {
          oRolesModel.setProperty(`${sPath}/dealerIds`, aSelectedUsers);
          oRolesModel.setProperty(`${sPath}/selectedDealerIds`, aSelectedUserIds);

          return;
        }

        oRolesModel.setProperty(`${sPath}/customerIds`, aSelectedUsers);
        oRolesModel.setProperty(`${sPath}/selectedCustomerIds`, aSelectedUserIds);
        // Clear error state when customer value is selected
        oRolesModel.setProperty(`${sPath}/customerValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/customerValueStateText`, '');
      },

      /**
       * Handle cancel in user selection dialog
       */
      onUserDialogCancel: function () {
        // Just close the dialog
      },

      /**
       * Save all roles at once
       */
      onSaveRoles: async function () {
        const oRolesModel = this.getView().getModel('rolesModel');
        const aUserRoles = oRolesModel.getProperty('/userRoles') || [];

        // Filter out roles that don't have valid data (must have role name)
        const aValidRoles = aUserRoles.filter(role => role.role && role.role.name);

        // Allow saving even if no roles (this means user wants to remove all roles)
        // Only validate if there are roles to validate
        if (aValidRoles.length > 0) {
          const sValidationError = this._validateAllRoles(aValidRoles);
          if (sValidationError) {
            MessageBox.error(sValidationError);

            return;
          }
        }

        // Prepare roles data for API
        const aRolesPayload = this._prepareRolesPayload(aValidRoles);

        // Prepare full payload with userID
        const oPayload = {
          userID: this._sCurrentUserId,
          roles: aRolesPayload
        };

        // Show busy indicator
        this.getView().setBusy(true);

        try {
          // Get base URL from OData model
          const oUsersModel = this.getView().getModel('usersOData');
          const sServiceUrl = oUsersModel.getServiceUrl();

          // Remove trailing slash and '/users-management' to get base URL
          const sBaseUrl = sServiceUrl.replace(/\/+$/, '').replace('/users-management', '');

          // Construct URL with proper path
          const sUrl = `${sBaseUrl}/user-roles-management/assignRolesToUser`;

          // Make authenticated request with CSRF token
          await CsrfMixin.makeAuthenticatedRequest(sUrl, 'POST', sServiceUrl, oPayload);

          this.getView().setBusy(false);
          MessageToast.show(this._getText('rolesUpdatedSuccess'));

          // Reload user data to refresh roles display
          this._loadUserData(this._sCurrentUserId);

        } catch (oError) {
          this.getView().setBusy(false);

          let sErrorMessage = this._getText('rolesUpdatedError');
          if (oError && oError.message) {
            sErrorMessage = oError.message;
          }

          MessageBox.error(sErrorMessage);
        }
      },

      /**
       * Validate all roles for required fields
       * @private
       * @param {Array} aUserRoles - User roles array
       * @returns {string|null} Error message or null if valid
       */
      _validateAllRoles: function (aUserRoles) {
        const oRolesModel = this.getView().getModel('rolesModel');
        let bHasError = false;

        // Reset all validation states first
        this._resetValidationStates(aUserRoles, oRolesModel);

        // Get fresh array from model to ensure we're working with the bound data
        const aRolesFromModel = oRolesModel.getProperty('/userRoles');

        for (let i = 0; i < aRolesFromModel.length; i++) {
          const oRole = aRolesFromModel[i];
          const sRoleName = oRole.role.name;
          const sPath = `/userRoles/${i}`;

          if (sRoleName === 'Customer') {
            const bError = this._validateCustomerRole(oRole, sPath, oRolesModel);
            bHasError = bHasError || bError;
          }
          if (sRoleName === 'Dealer') {
            const bError = this._validateDealerRole(oRole, sPath, oRolesModel);
            bHasError = bHasError || bError;
          }
          if (['SalesManager', 'SalesRep', 'FinanceOfficer', 'CreditOfficer'].includes(sRoleName)) {
            const bError = this._validateSalesAreaRole(oRole, sPath, oRolesModel, sRoleName);
            bHasError = bHasError || bError;
          }
        }

        return bHasError ? this._getText('roleValidationError') : null;
      },

      /**
       * Validate enabled roles for required fields
       * @private
       * @param {Array} aUserRoles - User roles array
       * @returns {string|null} Error message or null if valid
       */
      _validateEnabledRoles: function (aUserRoles) {
        const oRolesModel = this.getView().getModel('rolesModel');
        const aEnabledRoles = aUserRoles.filter(role => role.isEditEnabled);
        let bHasError = false;

        // Reset all validation states first
        this._resetValidationStates(aUserRoles, oRolesModel);

        for (const oRole of aEnabledRoles) {
          const sRoleName = oRole.role.name;
          const iRoleIndex = aUserRoles.indexOf(oRole);
          const sPath = `/userRoles/${iRoleIndex}`;

          if (sRoleName === 'Customer') {
            bHasError = this._validateCustomerRole(oRole, sPath, oRolesModel) || bHasError;
          }
          if (sRoleName === 'Dealer') {
            bHasError = this._validateDealerRole(oRole, sPath, oRolesModel) || bHasError;
          }
          if (['SalesManager', 'SalesRep', 'FinanceOfficer', 'CreditOfficer'].includes(sRoleName)) {
            bHasError = this._validateSalesAreaRole(oRole, sPath, oRolesModel, sRoleName) || bHasError;
          }
        }

        return bHasError ? this._getText('roleValidationError') : null;
      },

      _resetValidationStates: function (aUserRoles, oRolesModel) {
        aUserRoles.forEach((_oRole, index) => {
          const sPath = `/userRoles/${index}`;
          oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.None);
          oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`, '');
          oRolesModel.setProperty(`${sPath}/soldToPartyValueState`, ValueState.None);
          oRolesModel.setProperty(`${sPath}/soldToPartyValueStateText`, '');
          oRolesModel.setProperty(`${sPath}/customerValueState`, ValueState.None);
          oRolesModel.setProperty(`${sPath}/customerValueStateText`, '');
        });
      },

      /**
       * Validate a single role
       * @private
       * @param {object} oRole - Role object
       * @param {string} sPath - Path in model
       * @param {sap.ui.model.json.JSONModel} oRolesModel - Roles model
       * @returns {string|null} Error message or null if valid
       */
      _validateSingleRole: function (oRole, sPath, oRolesModel) {
        const sRoleName = oRole.role.name;
        let bHasError = false;

        // Reset validation state first
        oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`, '');
        oRolesModel.setProperty(`${sPath}/soldToPartyValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/soldToPartyValueStateText`, '');
        oRolesModel.setProperty(`${sPath}/customerValueState`, ValueState.None);
        oRolesModel.setProperty(`${sPath}/customerValueStateText`, '');

        if (sRoleName === 'Customer') {
          bHasError = this._validateCustomerRole(oRole, sPath, oRolesModel);
        }
        if (sRoleName === 'Dealer') {
          bHasError = this._validateDealerRole(oRole, sPath, oRolesModel);
        }
        if (['SalesManager', 'SalesRep', 'FinanceOfficer', 'CreditOfficer'].includes(sRoleName)) {
          bHasError = this._validateSalesAreaRole(oRole, sPath, oRolesModel, sRoleName);
        }

        return bHasError ? this._getText('roleValidationError') : null;
      },

      /**
       * Prepare payload for a single role
       * @private
       * @param {object} oRole - Role object
       * @returns {object} Prepared role payload
       */
      _prepareSingleRolePayload: function (oRole) {
        return this._prepareRolePayload(oRole);
      },

      _validateCustomerRole: function (oRole, sPath, oRolesModel) {
        let bHasError = false;

        // Validate Sold To Party (required)
        if (!oRole.soldToPartyId) {
          oRolesModel.setProperty(`${sPath}/soldToPartyValueState`, ValueState.Error);
          oRolesModel.setProperty(`${sPath}/soldToPartyValueStateText`,
            this._getText('soldToPartyRequired'));
          bHasError = true;
        }

        // Validate Sales Area (required for Customer role)
        if (!oRole.selectedSalesAreaIds || oRole.selectedSalesAreaIds.length === 0) {
          oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.Error);
          oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`,
            this._getText('salesAreasRequired', ['Customer']));
          bHasError = true;
        }

        return bHasError;
      },

      _validateDealerRole: function (oRole, sPath, oRolesModel) {
        if (!oRole.selectedCustomerIds || oRole.selectedCustomerIds.length === 0) {
          oRolesModel.setProperty(`${sPath}/customerValueState`, ValueState.Error);
          oRolesModel.setProperty(`${sPath}/customerValueStateText`,
            this._getText('customerIdsRequired'));

          return true;
        }

        return false;
      },

      _validateSalesAreaRole: function (oRole, sPath, oRolesModel, sRoleName) {
        if (!oRole.selectedSalesAreaIds || oRole.selectedSalesAreaIds.length === 0) {
          oRolesModel.setProperty(`${sPath}/salesAreaValueState`, ValueState.Error);
          oRolesModel.setProperty(`${sPath}/salesAreaValueStateText`,
            this._getText('salesAreasRequired', [sRoleName]));

          return true;
        }

        return false;
      },

      /**
       * Prepare roles payload for API
       * @private
       * @param {Array} aUserRoles - User roles array
       * @returns {Array} Prepared roles payload
       */
      _prepareRolesPayload: function (aUserRoles) {
        const aRolesPayload = [];

        aUserRoles.forEach((oRole) => {
          const oRolePayload = this._prepareRolePayload(oRole);
          aRolesPayload.push(oRolePayload);
        });

        return aRolesPayload;
      },

      /**
       * Prepare single role payload
       * @private
       * @param {object} oRole - Role object
       * @returns {object} Prepared role payload
       */
      _prepareRolePayload: function (oRole) {
        const sRoleName = oRole.role.name;
        const oRolePayload = {
          roleName: sRoleName
        };

        // Handle Customer role
        if (sRoleName === 'Customer') {
          this._addCustomerRoleData(oRolePayload, oRole);
          this._addSalesAreaRoleData(oRolePayload, oRole);
        }
        // Handle Dealer role
        if (sRoleName === 'Dealer') {
          this._addDealerRoleData(oRolePayload, oRole);
        }
        // Handle roles with sales areas
        if (['SalesManager', 'SalesRep', 'FinanceOfficer', 'CreditOfficer'].includes(sRoleName)) {
          this._addSalesAreaRoleData(oRolePayload, oRole);
        }

        return oRolePayload;
      },

      _addCustomerRoleData: function (oRolePayload, oRole) {
        // Always include soldToPartyId
        if (oRole.soldToPartyId) {
          oRolePayload.soldToPartyId = oRole.soldToPartyId;
        }

        // Use selectedDealerIds if available (edited), otherwise use existing dealerIds
        if (oRole.selectedDealerIds && oRole.selectedDealerIds.length > 0) {
          oRolePayload.dealerIds = oRole.selectedDealerIds;

          return;
        }

        if (oRole.dealerIds && oRole.dealerIds.length > 0) {
          // Extract IDs from existing dealer objects
          oRolePayload.dealerIds = oRole.dealerIds.map(dealer => dealer.ID || dealer);
        }
      },

      _addDealerRoleData: function (oRolePayload, oRole) {
        oRolePayload.customerIds = [];

        // Use selectedCustomerIds if available (edited), otherwise use existing customerIds
        if (oRole.selectedCustomerIds && oRole.selectedCustomerIds.length > 0) {
          oRolePayload.customerIds = oRole.selectedCustomerIds;

          return;
        }

        if (oRole.customerIds && oRole.customerIds.length > 0) {
          // Extract IDs from existing customer objects
          oRolePayload.customerIds = oRole.customerIds.map(customer => customer.ID || customer);
        }
      },

      _addSalesAreaRoleData: function (oRolePayload, oRole) {
        oRolePayload.salesAreas = [];

        // Use selectedSalesAreaIds if available (edited), otherwise use existing userSalesAreas
        if (oRole.selectedSalesAreaIds && oRole.selectedSalesAreaIds.length > 0) {
          oRolePayload.salesAreas = oRole.selectedSalesAreaIds;

          return;
        }

        if (oRole.userSalesAreas && oRole.userSalesAreas.length > 0) {
          // Extract IDs from existing sales area objects
          oRolePayload.salesAreas = oRole.userSalesAreas.map(usa => usa.salesArea ? usa.salesArea.ID : usa);
        }
      }
    });
  }
);
