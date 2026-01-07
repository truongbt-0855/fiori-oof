// filepath: webapp/controller/EditUser.controller.js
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

    return BaseController.extend('com.internal.oof.controller.EditUser', {

      onInit: function () {
        // Initialize form data model
        this._initializeModel();

        // Get the usersOData model
        const oUsersModel = this.getOwnerComponent().getModel('usersOData');
        this.getView().setModel(oUsersModel, 'usersOData');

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

          // Reset validation states
          oModel.setProperty('/emailState', ValueState.None);
          oModel.setProperty('/emailStateText', '');
          oModel.setProperty('/firstNameState', ValueState.None);
          oModel.setProperty('/firstNameStateText', '');
          oModel.setProperty('/lastNameState', ValueState.None);
          oModel.setProperty('/lastNameStateText', '');
        }).catch(function (oError) {
          that.getView().setBusy(false);
          MessageBox.error(that.getView().getModel('i18n').getResourceBundle().getText('userLoadError'));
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
          this.getView().getModel('i18n').getResourceBundle().getText('confirmCancelMessage'),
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
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        // Check each validation rule
        for (const rule of validationRules) {
          const result = rule.validate(sFieldValue);
          if (!result.isValid) {
            oModel.setProperty(`/${fieldName}State`, ValueState.Error);
            oModel.setProperty(`/${fieldName}StateText`, oBundle.getText(rule.errorKey));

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
      onSave: function () {
        const that = this;
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        // Validate form
        if (!this._validateForm()) {
          MessageToast.show(oBundle.getText('formValidationError'));

          return;
        }

        const oModel = this.getView().getModel();
        const oUsersModel = this.getView().getModel('usersOData');
        const sUserId = oModel.getProperty('/ID');

        // Prepare updated user data
        const oUserData = {
          email: oModel.getProperty('/email').trim(),
          firstName: oModel.getProperty('/firstName').trim(),
          lastName: oModel.getProperty('/lastName').trim()
        };

        // Show busy indicator
        this.getView().setBusy(true);

        // Bind to the context and update properties
        const oBindingContext = oUsersModel.bindContext(`/Users(${sUserId})`);

        oBindingContext.getBoundContext().requestObject()
          .then(function () {
            const oBoundContext = oBindingContext.getBoundContext();

            // Set properties on the bound context
            oBoundContext.setProperty('email', oUserData.email);
            oBoundContext.setProperty('firstName', oUserData.firstName);
            oBoundContext.setProperty('lastName', oUserData.lastName);

            // Submit batch
            return oUsersModel.submitBatch(oUsersModel.getUpdateGroupId());
          })
          .then(function () {
            that.getView().setBusy(false);
            MessageToast.show(oBundle.getText('userUpdatedSuccess'));
            that.onNavBack();
          })
          .catch(function (oError) {
            console.error(oError);
            that.getView().setBusy(false);

            let sErrorMessage = oBundle.getText('userUpdatedError');
            if (oError && oError.message) {
              sErrorMessage = oError.message;
            }

            MessageBox.error(sErrorMessage);
          });
      }
    });
  }
);
