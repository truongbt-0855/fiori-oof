// filepath: webapp/controller/CreateUser.controller.js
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

    return BaseController.extend('com.internal.oof.controller.CreateUser', {

      onInit: function () {
        // Initialize form data model
        this._initializeModel();

        // Get the usersOData model
        const oUsersModel = this.getOwnerComponent().getModel('usersOData');
        this.getView().setModel(oUsersModel, 'usersOData');
      },

      _initializeModel: function () {
        const oModel = new JSONModel({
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
       * Create new user
       */
      onCreate: function () {
        const that = this;
        const oBundle = this.getView().getModel('i18n').getResourceBundle();

        // Validate form
        if (!this._validateForm()) {
          MessageToast.show(oBundle.getText('formValidationError'));

          return;
        }

        const oModel = this.getView().getModel();
        const oUsersModel = this.getView().getModel('usersOData');

        // Prepare user data
        const oUserData = {
          email: oModel.getProperty('/email').trim(),
          firstName: oModel.getProperty('/firstName').trim(),
          lastName: oModel.getProperty('/lastName').trim()
        };

        // Show busy indicator
        this.getView().setBusy(true);

        // Create user via OData
        const oBinding = oUsersModel.bindList('/Users');
        const oContext = oBinding.create(oUserData);

        oContext.created()
          .then(function () {
            that.getView().setBusy(false);
            MessageToast.show(oBundle.getText('userCreatedSuccess'));
            that.onNavBack();
          })
          .catch(function (oError) {
            that.getView().setBusy(false);

            let sErrorMessage = oBundle.getText('userCreatedError');
            if (oError && oError.message) {
              sErrorMessage = oError.message;
            }

            MessageBox.error(sErrorMessage);

            // Delete the failed context
            if (oContext) {
              oContext.delete();
            }
          });
      }
    });
  }
);
