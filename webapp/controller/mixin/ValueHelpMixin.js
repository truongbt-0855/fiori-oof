sap.ui.define([
  'sap/ui/core/Fragment',
  'sap/ui/model/json/JSONModel',
  'sap/ui/core/ValueState',
  'sap/m/MessageToast'
], (Fragment, JSONModel, ValueState, MessageToast) => {
  'use strict';

  /**
   * Mixin for Value Help Dialog functionality
   * Provides reusable functions for handling SelectDialog with pagination, search, and lazy loading
   */
  const ValueHelpMixin = {
    /**
     * Initialize value help configuration
     * Call this in controller's onInit
     */
    initValueHelpConfig: function() {
      this._valueHelpConfig = {
        soldToParty: {
          fragmentName: 'com.internal.oof.fragment.SoldToPartyValueHelp',
          modelName: 'soldToParty',
          listProperty: 'soldToPartyList',
          currentPageProperty: 'soldToCurrentPage',
          pageSizeProperty: 'soldToPageSize',
          hasMoreProperty: 'soldToHasMore',
          loadingProperty: 'soldToLoading',
          valueProperty: 'SoldToParty',
          textProperty: 'SoldToPartyText',
          stateProperty: 'soldToState',
          stateTextProperty: 'soldToStateText',
          dialogRef: '_soldToDialog',
          searchKeywordRef: '_soldToSearchKeyword',
          multiSelect: false,
          odataModel: 'soldToOData',
          odataFunction: '/loadSoldToParty(...)',
          odataParamName: 'SoldTo',
          odataResultKey: 'soldToParty'
        },
        shipToParty: {
          fragmentName: 'com.internal.oof.fragment.ShipToPartyValueHelp',
          modelName: 'shipToParty',
          listProperty: 'shipToPartyList',
          currentPageProperty: 'shipToCurrentPage',
          pageSizeProperty: 'shipToPageSize',
          hasMoreProperty: 'shipToHasMore',
          loadingProperty: 'shipToLoading',
          valueProperty: 'PurchaseOrderByShipToParty',
          textProperty: 'ShipToPartyText',
          stateProperty: 'shipToState',
          stateTextProperty: 'shipToStateText',
          dialogRef: '_shipToDialog',
          searchKeywordRef: '_shipToSearchKeyword',
          multiSelect: false,
          odataModel: 'shipToOData',
          odataFunction: '/loadShipToParty(...)',
          odataParamName: 'ShipTo',
          odataResultKey: 'shipToParty'
        },
        incoterms: {
          fragmentName: 'com.internal.oof.fragment.IncotermsValueHelp',
          modelName: 'incoterms',
          listProperty: 'incotermsList',
          currentPageProperty: 'incotermsCurrentPage',
          pageSizeProperty: 'incotermsPageSize',
          hasMoreProperty: 'incotermsHasMore',
          loadingProperty: 'incotermsLoading',
          valueProperty: 'IncotermsClassification',
          textProperty: 'IncotermsText',
          stateProperty: 'incotermsState',
          stateTextProperty: 'incotermsStateText',
          dialogRef: '_incotermsDialog',
          searchKeywordRef: '_incotermsSearchKeyword',
          multiSelect: false,
          odataModel: 'incotermsOData',
          odataFunction: '/loadIncotermsClassification(...)',
          odataParamName: 'Incoterm',
          odataResultKey: 'incoterms'
        },
        paymentMethod: {
          fragmentName: 'com.internal.oof.fragment.PaymentMethodValueHelp',
          modelName: 'paymentMethod',
          listProperty: 'paymentMethodList',
          currentPageProperty: 'paymentMethodCurrentPage',
          pageSizeProperty: 'paymentMethodPageSize',
          hasMoreProperty: 'paymentMethodHasMore',
          loadingProperty: 'paymentMethodLoading',
          valueProperty: 'PaymentMethod',
          textProperty: 'PaymentMethodText',
          stateProperty: 'paymentMethodState',
          stateTextProperty: 'paymentMethodStateText',
          dialogRef: '_paymentMethodDialog',
          searchKeywordRef: '_paymentMethodSearchKeyword',
          multiSelect: false,
          odataModel: 'paymentMethodOData',
          odataFunction: '/loadPaymentMethod(...)',
          odataParamName: 'PaymentMethod',
          odataResultKey: 'paymentMethods'
        },
        material: {
          fragmentName: 'com.internal.oof.fragment.MaterialValueHelp',
          modelName: 'material',
          listProperty: 'materialList',
          currentPageProperty: 'materialCurrentPage',
          pageSizeProperty: 'materialPageSize',
          hasMoreProperty: 'materialHasMore',
          loadingProperty: 'materialLoading',
          valueProperty: 'Product',
          textProperty: 'ProductText',
          stateProperty: 'materialIDState',
          stateTextProperty: 'materialIDStateText',
          dialogRef: '_materialDialog',
          searchKeywordRef: '_materialSearchKeyword',
          multiSelect: false,
          odataModel: 'materialOData',
          odataFunction: '/loadMaterial(...)',
          odataParamName: 'Material',
          odataResultKey: 'products'
        },
        uom: {
          fragmentName: 'com.internal.oof.fragment.UomValueHelp',
          modelName: 'uom',
          listProperty: 'uomList',
          currentPageProperty: 'uomCurrentPage',
          pageSizeProperty: 'uomPageSize',
          hasMoreProperty: 'uomHasMore',
          loadingProperty: 'uomLoading',
          valueProperty: 'RequestedQuantityUnit',
          textProperty: 'RequestedQuantityUnitText',
          stateProperty: 'uomState',
          stateTextProperty: 'uomStateText',
          dialogRef: '_uomDialog',
          searchKeywordRef: '_uomSearchKeyword',
          multiSelect: false,
          odataModel: 'uomOData',
          odataFunction: '/loadUom(...)',
          odataParamName: 'Uom',
          odataResultKey: 'uom',
          supportsSearch: false
        },
        plant: {
          fragmentName: 'com.internal.oof.fragment.PlantValueHelp',
          modelName: 'plant',
          listProperty: 'plantList',
          currentPageProperty: 'plantCurrentPage',
          pageSizeProperty: 'plantPageSize',
          hasMoreProperty: 'plantHasMore',
          loadingProperty: 'plantLoading',
          valueProperty: 'Plant',
          textProperty: 'PlantText',
          stateProperty: 'plantState',
          stateTextProperty: 'plantStateText',
          dialogRef: '_plantDialog',
          searchKeywordRef: '_plantSearchKeyword',
          multiSelect: false,
          odataModel: 'plantOData',
          odataFunction: '/loadPlant(...)',
          odataParamName: 'Plant',
          odataResultKey: 'plants'
        },
        storageLocation: {
          fragmentName: 'com.internal.oof.fragment.StorageLocationValueHelp',
          modelName: 'storageLocation',
          listProperty: 'storageLocationList',
          currentPageProperty: 'storageLocationCurrentPage',
          pageSizeProperty: 'storageLocationPageSize',
          hasMoreProperty: 'storageLocationHasMore',
          loadingProperty: 'storageLocationLoading',
          valueProperty: 'StorageLocation',
          textProperty: 'StorageLocationText',
          stateProperty: 'storageLocationState',
          stateTextProperty: 'storageLocationStateText',
          dialogRef: '_storageLocationDialog',
          searchKeywordRef: '_storageLocationSearchKeyword',
          multiSelect: false,
          odataModel: 'storageLocationOData',
          odataFunction: '/loadStorageLocations(...)',
          odataParamName: 'StorageLocation',
          odataResultKey: 'storageLocations'
        }
      };
    },

    /**
     * Generic handler for value help request
     * @param {string} sConfigKey - Key from _valueHelpConfig
     * @param {object} oAdditionalParams - Additional parameters for OData call (optional)
     */
    handleValueHelpRequest: async function(sConfigKey, oAdditionalParams) {
      const oConfig = this._valueHelpConfig[sConfigKey];

      // Store additional params for later use
      this[`_${sConfigKey}AdditionalParams`] = oAdditionalParams;

      // Open dialog and wait for it to be ready
      await ValueHelpMixin.openValueHelpDialog.call(this, sConfigKey);

      // Set dialog busy while loading
      if (this[oConfig.dialogRef]) {
        this[oConfig.dialogRef].setBusy(true);
      }

      // Load data with pagination
      ValueHelpMixin.loadDataWithPagination.call(this, sConfigKey, null, false, oAdditionalParams).finally(() => {
        // Update model after data loaded
        if (this[oConfig.dialogRef]) {
          const oModel = new JSONModel(this.getView().getModel('editModel').getProperty(`/${oConfig.listProperty}`));
          this[oConfig.dialogRef].setModel(oModel, oConfig.modelName);
          this[oConfig.dialogRef].setBusy(false);
        }
      });
    },

    /**
     * Generic function to open value help dialog
     * @param {string} sConfigKey - Key from _valueHelpConfig
     * @returns {Promise} Promise that resolves when dialog is opened
     */
    openValueHelpDialog: function(sConfigKey) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const oView = this.getView();
      const sDialogRef = oConfig.dialogRef;

      if (!this[sDialogRef]) {
        return Fragment.load({
          id: oView.getId(),
          name: oConfig.fragmentName,
          controller: this
        }).then((oDialog) => {
          this[sDialogRef] = oDialog;
          oDialog.data('configKey', sConfigKey); // Store config key in dialog
          oView.addDependent(oDialog);

          oDialog.setMultiSelect(oConfig.multiSelect);

          const oModel = new JSONModel(this.getView().getModel('editModel').getProperty(`/${oConfig.listProperty}`));
          oDialog.setModel(oModel, oConfig.modelName);

          oDialog.open();
        });
      } else {
        this[sDialogRef].setMultiSelect(oConfig.multiSelect);

        const oModel = new JSONModel(this.getView().getModel('editModel').getProperty(`/${oConfig.listProperty}`));
        this[sDialogRef].setModel(oModel, oConfig.modelName);
        this[sDialogRef].open();

        return Promise.resolve();
      }
    },

    /**
     * Generic load function with pagination
     * @param {string} sConfigKey - Key from _valueHelpConfig
     * @param {string} sSearchTerm - Search keyword
     * @param {boolean} bLoadMore - Load more or fresh load
     * @param {object} oAdditionalParams - Additional parameters for OData call (optional)
     */
    loadDataWithPagination: async function(sConfigKey, sSearchTerm, bLoadMore, oAdditionalParams) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const oEditModel = this.getView().getModel('editModel');
      const oModel = this.getOwnerComponent().getModel(oConfig.odataModel);

      if (!bLoadMore) {
        oEditModel.setProperty(`/${oConfig.currentPageProperty}`, 1);
        oEditModel.setProperty(`/${oConfig.hasMoreProperty}`, true);
      }

      const iCurrentPage = oEditModel.getProperty(`/${oConfig.currentPageProperty}`);
      const iPageSize = oEditModel.getProperty(`/${oConfig.pageSizeProperty}`);
      const aCurrentList = bLoadMore ? oEditModel.getProperty(`/${oConfig.listProperty}`) : [];

      oEditModel.setProperty(`/${oConfig.loadingProperty}`, true);

      try {
        const oOperation = oModel.bindContext(oConfig.odataFunction);
        oOperation.setParameter('CurrentPage', iCurrentPage);
        oOperation.setParameter('PageSize', iPageSize);

        // Only set search parameter if field supports search
        if (sSearchTerm && oConfig.supportsSearch !== false) {
          oOperation.setParameter(oConfig.odataParamName, sSearchTerm);
        }

        // Set additional parameters if provided
        if (oAdditionalParams) {
          Object.keys(oAdditionalParams).forEach(sKey => {
            oOperation.setParameter(sKey, oAdditionalParams[sKey]);
          });
        }

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();
        const aNewData = oResult[oConfig.odataResultKey] || [];

        const aUpdatedList = bLoadMore ? aCurrentList.concat(aNewData) : aNewData;
        oEditModel.setProperty(`/${oConfig.listProperty}`, aUpdatedList);
        oEditModel.setProperty(`/${oConfig.hasMoreProperty}`, aNewData.length === iPageSize);
      } catch (error) {
        MessageToast.show(`Failed to load ${sConfigKey}`);
      } finally {
        oEditModel.setProperty(`/${oConfig.loadingProperty}`, false);
      }
    },

    /**
     * Generic handler for dialog update finished (lazy loading)
     * @param {object} oEvent - Event object
     * @param {string} sConfigKey - Key from _valueHelpConfig
     */
    handleDialogUpdateFinished: function(oEvent, sConfigKey) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const oList = oEvent.getSource();
      const oEditModel = this.getView().getModel('editModel');
      const iItemCount = oList.getItems().length;
      const iTotalCount = oEditModel.getProperty(`/${oConfig.listProperty}`).length;
      const bLoading = oEditModel.getProperty(`/${oConfig.loadingProperty}`);

      if (bLoading) {
        return;
      }

      if (iItemCount >= iTotalCount - 5 && oEditModel.getProperty(`/${oConfig.hasMoreProperty}`)) {
        const iCurrentPage = oEditModel.getProperty(`/${oConfig.currentPageProperty}`);
        oEditModel.setProperty(`/${oConfig.currentPageProperty}`, iCurrentPage + 1);

        if (this[oConfig.dialogRef]) {
          this[oConfig.dialogRef].setBusy(true);
        }

        // Get stored additional params
        const oAdditionalParams = this[`_${sConfigKey}AdditionalParams`];

        ValueHelpMixin.loadDataWithPagination.call(this, sConfigKey, this[oConfig.searchKeywordRef], true, oAdditionalParams).finally(() => {
          if (this[oConfig.dialogRef]) {
            // Update model with new data
            const oModel = new JSONModel(oEditModel.getProperty(`/${oConfig.listProperty}`));
            this[oConfig.dialogRef].setModel(oModel, oConfig.modelName);
            this[oConfig.dialogRef].setBusy(false);
          }
        });
      }
    },

    /**
     * Generic handler for search
     * @param {object} oEvent - Event object
     * @param {string} sConfigKey - Key from _valueHelpConfig
     */
    handleValueHelpSearch: function(oEvent, sConfigKey) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      oEditModel.setProperty(`/${oConfig.currentPageProperty}`, 1);
      oEditModel.setProperty(`/${oConfig.hasMoreProperty}`, true);

      this[oConfig.searchKeywordRef] = sValue;

      if (this[oConfig.dialogRef]) {
        this[oConfig.dialogRef].setBusy(true);
      }

      // Get stored additional params
      const oAdditionalParams = this[`_${sConfigKey}AdditionalParams`];

      ValueHelpMixin.loadDataWithPagination.call(this, sConfigKey, sValue || null, false, oAdditionalParams).finally(() => {
        if (this[oConfig.dialogRef]) {
          // Update model with search results
          const oModel = new JSONModel(oEditModel.getProperty(`/${oConfig.listProperty}`));
          this[oConfig.dialogRef].setModel(oModel, oConfig.modelName);
          this[oConfig.dialogRef].setBusy(false);
        }
      });
    },

    /**
     * Generic handler for confirm
     * @param {object} oEvent - Event object
     * @param {string} sConfigKey - Key from _valueHelpConfig
     * @param {boolean} bUseSingleSelect - Use selectedItem parameter (true) or selectedItems (false)
     */
    handleValueHelpConfirm: function(oEvent, sConfigKey, bUseSingleSelect) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const oEditModel = this.getView().getModel('editModel');
      let oSelectedItem;

      if (bUseSingleSelect) {
        oSelectedItem = oEvent.getParameter('selectedItem');
        if (oSelectedItem) {
          const oContext = oSelectedItem.getBindingContext(oConfig.modelName);
          const oData = oContext.getObject();

          oEditModel.setProperty(`/${oConfig.valueProperty}`, oData.name);
          oEditModel.setProperty(`/${oConfig.textProperty}`, `${oData.name} - ${oData.description}`);
          oEditModel.setProperty(`/${oConfig.stateProperty}`, ValueState.None);
          oEditModel.setProperty(`/${oConfig.stateTextProperty}`, '');
        }
      } else {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        if (aSelectedItems && aSelectedItems.length > 0) {
          oSelectedItem = aSelectedItems[0];
          const oContext = oSelectedItem.getBindingContext(oConfig.modelName);
          const oData = oContext.getObject();

          oEditModel.setProperty(`/${oConfig.valueProperty}`, oData.name);
          oEditModel.setProperty(`/${oConfig.textProperty}`, `${oData.name} - ${oData.description}`);
          oEditModel.setProperty(`/${oConfig.stateProperty}`, ValueState.None);
          oEditModel.setProperty(`/${oConfig.stateTextProperty}`, '');
        }
      }

      this[oConfig.searchKeywordRef] = null;

      if (this._validateForm) {
        this._validateForm();
      }
    },

    /**
     * Generic handler for cancel
     * @param {string} sConfigKey - Key from _valueHelpConfig
     */
    handleValueHelpCancel: function(sConfigKey) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      this[oConfig.searchKeywordRef] = null;
    },

    /**
     * Load selected item (for edit mode)
     * @param {string} sConfigKey - Key from _valueHelpConfig
     * @param {string} sItemValue - Value to search for
     */
    loadSelectedItem: async function(sConfigKey, sItemValue) {
      const oConfig = this._valueHelpConfig[sConfigKey];
      const oEditModel = this.getView().getModel('editModel');
      const oODataModel = this.getOwnerComponent().getModel(oConfig.odataModel);

      try {
        const oOperation = oODataModel.bindContext(oConfig.odataFunction);
        oOperation.setParameter(oConfig.odataParamName, sItemValue);
        oOperation.setParameter('CurrentPage', 1);
        oOperation.setParameter('PageSize', 1);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();
        const aData = oResult[oConfig.odataResultKey] || [];

        // Set item đã chọn vào list
        oEditModel.setProperty(`/${oConfig.listProperty}`, aData);

        // Set text cho Input
        if (aData.length > 0) {
          const oItem = aData[0];
          oEditModel.setProperty(`/${oConfig.textProperty}`, `${oItem.name} - ${oItem.description}`);
        }
      } catch (oError) {
        oEditModel.setProperty(`/${oConfig.listProperty}`, []);
      }
    }
  };

  return ValueHelpMixin;
});
