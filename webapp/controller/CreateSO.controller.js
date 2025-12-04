sap.ui.define([
  'sap/ui/core/mvc/Controller',
  'sap/m/MessageToast',
  'sap/m/MessageBox',
  'sap/ui/core/ValueState',
  'sap/ui/model/json/JSONModel',
  'sap/ui/core/Fragment',
  'sap/ui/core/format/DateFormat',
  'sap/ui/model/Filter',
  'sap/ui/model/FilterOperator',
  '../utils/Config'
], (Controller, MessageToast, MessageBox, ValueState, JSONModel, Fragment, DateFormat, Filter, FilterOperator, Config) => {
  'use strict';

  return Controller.extend('com.internal.oof.controller.CreateSO', {
    onInit() {
      // Get API URL from config
      this.MATERIAL_API_URL = Config.getMaterialApiUrl();
      this.UOM_API_URL = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/uom/loadUom';
      this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

      // Initialize form data model
      this._initializeModel();

      // Set minimum delivery date to today
      this._setMinimumDeliveryDate();
    },

    _initializeModel: function() {
      const oModel = new JSONModel({
        // Header Information
        title: '',
        description: '',
        soldToParty: '',
        shipToParty: '',
        soldToPartyList: [],
        poNumber: '',
        requestDeliveryDate: '',
        incoterms: '',

        // Line Items
        lineItems: [],
        selectedLineItemIndex: -1,

        // Calculated Values
        totalItems: 0,
        netAmount: 0,
        totalAmount: 0,
        currency: '',

        // Attachments
        attachedFiles: [],

        // Master Data
        customers: [],
        incotermsList: [],
        uomList: [],
        plantsList: [],

        // Form Validation
        formValid: false,
        minDeliveryDate: new Date(),

        // Value states for validation
        titleState: ValueState.None,
        titleStateText: '',
        descriptionState: ValueState.None,
        descriptionStateText: '',
        soldToState: ValueState.None,
        soldToStateText: '',
        shipToState: ValueState.None,
        shipToStateText: '',
        poNumberState: ValueState.None,
        poNumberStateText: '',
        requestDeliveryDateState: ValueState.None,
        requestDeliveryDateStateText: '',
        incotermsState: ValueState.None,
        incotermsStateText: ''
      });

      this.getView().setModel(oModel);
    },

    _setMinimumDeliveryDate: function() {
      const oToday = new Date();
      const oModel = this.getView().getModel();
      oModel.setProperty('/minDeliveryDate', oToday);
    },

    onPageCreateSONavButtonPress: function() {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('overview');
    },

    navigateToSalesOrderList: function() {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('list_so');
    },

    onCustomersComboBoxSelectionChange: function(oEvent) {
      // This method is kept for backward compatibility
      const sSelectedKey = oEvent.getParameter('selectedItem').getKey();
      const oModel = this.getView().getModel();

      oModel.setProperty('/soldToParty', sSelectedKey);
      oModel.setProperty('/soldToState', ValueState.None);
      oModel.setProperty('/soldToStateText', '');

      this._validateForm();
      MessageToast.show(`Customer selected: ${ sSelectedKey}`);
    },

    onSoldToComboBoxSelectionChange: async function(oEvent) {
      const sSelectedKey = oEvent.getParameter('selectedItem').getKey();
      const oModel = this.getView().getModel();

      oModel.setProperty('/soldToParty', sSelectedKey);
      oModel.setProperty('/soldToState', ValueState.None);
      oModel.setProperty('/soldToStateText', '');

      this._validateForm();
      MessageToast.show(`Sold-to customer selected: ${ sSelectedKey}`);

      // Set Currency based on Sold-to Party
      await this._setCurrencyBasedOnSoldTo(sSelectedKey);
    },

    _setCurrencyBasedOnSoldTo: async function(sSoldToParty) {
      try {
        const aCurrencies = await this._loadCurrenciesBasedOnSoldTo(sSoldToParty);

        const oModel = this.getView().getModel();

        // Set currency from API response
        if (aCurrencies && aCurrencies.length) {
          // Use first currency from the list
          const sCurrency = aCurrencies[0].name;
          oModel.setProperty('/currency', sCurrency);

          return;
        }

        // Fallback to empty currency
        oModel.setProperty('/currency', '');
      } catch (error) {
        // Fallback to empty currency on error
        const oModel = this.getView().getModel();
        oModel.setProperty('/currency', '');
      }
    },

    _loadCurrenciesBasedOnSoldTo: function(sSoldToParty) {
      const sUrl = `https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/transaction-currency/loadTransactionCurrency`;

      return new Promise((resolve, reject) => {
        jQuery.ajax({
          url: sUrl,
          type: 'GET',
          contentType: 'application/json',
          data: {
            SoldToParty: `'${sSoldToParty}'`
          },
          success: (oData) => {
            if (oData && oData.transCurrencies) {
              resolve(oData.transCurrencies);
            } else {
              resolve([]);
            }
          },
          error: (xhr, status, error) => {
            reject(error);
          }
        });
      });
    },

    onShipToComboBoxSelectionChange: function(oEvent) {
      const sSelectedKey = oEvent.getParameter('selectedItem').getKey();
      const oModel = this.getView().getModel();

      oModel.setProperty('/shipToParty', sSelectedKey);
      oModel.setProperty('/shipToState', ValueState.None);
      oModel.setProperty('/shipToStateText', '');

      this._validateForm();
      MessageToast.show(`Ship-to customer selected: ${ sSelectedKey}`);
    },

    onPONumberInputChange: function() {
      this._validatePONumber();
      this._validateForm();
    },

    onRequestDeliveryDatePickerChange: function() {
      this._validateRequestDeliveryDate();
      this._validateForm();
    },

    onIncotermsComboBoxSelectionChange: function(oEvent) {
      const sSelectedKey = oEvent.getParameter('selectedItem').getKey();
      const oModel = this.getView().getModel();

      oModel.setProperty('/incoterms', sSelectedKey);
      oModel.setProperty('/incotermsState', ValueState.None);
      oModel.setProperty('/incotermsStateText', '');

      this._validateForm();
      MessageToast.show(`Incoterms selected: ${ sSelectedKey}`);
    },

    // Line Items Management
    onButtonAddLineItemPress: function() {
      const oModel = this.getView().getModel();
      const aLineItems = oModel.getProperty('/lineItems') || [];

      const oNewLineItem = {
        itemNumber: (aLineItems.length + 1) * 10,
        materialID: '',
        materialDescription: '',
        quantity: '',
        uom: 'EA',
        uomDisplayValue: 'EA',
        uomBaseValue: 'EA',
        uomList: [],
        uomLoading: false,
        unitPrice: 0,
        totalPrice: 0,
        plant: '',
        storageLocation: '',
        currency: '',

        // Storage locations for selected plant
        storageLocations: [],

        // Validation states
        materialIDState: ValueState.None,
        materialIDStateText: '',
        quantityState: ValueState.None,
        quantityStateText: '',
        uomState: ValueState.None,
        uomStateText: '',
        priceState: ValueState.None,
        priceStateText: '',
        plantState: ValueState.None,
        plantStateText: '',
        storageLocationState: ValueState.None,
        storageLocationStateText: ''
      };

      aLineItems.push(oNewLineItem);
      oModel.setProperty('/lineItems', aLineItems);

      this._calculateTotals();
      MessageToast.show('New line item added');
    },

    onLineItemSelectionChange: function(oEvent) {
      const oTable = oEvent.getSource();
      const oSelectedItem = oEvent.getParameter('listItem');
      const bSelected = oEvent.getParameter('selected');
      const oModel = this.getView().getModel();

      if (bSelected && oSelectedItem) {
        // Get selected index
        const aItems = oTable.getItems();
        const iSelectedIndex = aItems.indexOf(oSelectedItem);

        // Set selected index to model
        oModel.setProperty('/selectedLineItemIndex', iSelectedIndex);
      } else {
        // No selection - QUAN TRỌNG
        oModel.setProperty('/selectedLineItemIndex', -1);
      }
    },

    onButtonDeleteLineItemPress: function() {
      const oModel = this.getView().getModel();
      const iSelectedIndex = oModel.getProperty('/selectedLineItemIndex');

      if (iSelectedIndex >= 0) {
        const aLineItems = oModel.getProperty('/lineItems');
        aLineItems.splice(iSelectedIndex, 1);

        // Renumber items
        aLineItems.forEach((oItem, index) => {
          oItem.itemNumber = (index + 1) * 10;
        });

        oModel.setProperty('/lineItems', aLineItems);
        oModel.setProperty('/selectedLineItemIndex', -1);

        // Clear table selection
        const oTable = this.byId('idLineItemsTable');
        oTable.removeSelections(true);

        this._calculateTotals();
        MessageToast.show('Line item deleted');
      }
    },

    onColumnListItemPress: function(oEvent) {
      const oModel = this.getView().getModel();
      const oSelectedItem = oEvent.getSource();
      const oContext = oSelectedItem.getBindingContext();
      const iIndex = parseInt(oContext.getPath().split('/')[2]);

      oModel.setProperty('/selectedLineItemIndex', iIndex);
    },

    // Line Item Field Changes
    onLineItemMaterialChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();
      const sMaterialID = oEvent.getParameter('value');

      if (sMaterialID) {
        this._lookupLineItemMaterial(oContext, sMaterialID);
      }

      this._validateForm();
    },

    onLineItemQuantityChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();

      this._calculateLineItemTotal(oContext);
      this._validateForm();
      this._calculateTotals();
    },

    onLineItemUoMChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();
      const sSelectedUom = oEvent.getParameter('selectedItem').getKey();
      const oModel = this.getView().getModel();

      // Get UoM list for this line item
      const aUomList = oModel.getProperty(`${oContext.getPath() }/uomList`) || [];

      // Find selected UoM data to get BaseISOUnit
      const oSelectedUomData = aUomList.find(uom => uom.AlternativeISOUnit === sSelectedUom);

      if (oSelectedUomData) {
        // Update base value for submit
        oModel.setProperty(`${oContext.getPath() }/uomBaseValue`, oSelectedUomData.BaseISOUnit);
        oModel.setProperty(`${oContext.getPath() }/uomDisplayValue`, oSelectedUomData.AlternativeISOUnit);
      }

      this._validateForm();
    },

    onLineItemPriceChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();

      this._calculateLineItemTotal(oContext);
      this._validateForm();
      this._calculateTotals();
    },

    onLineItemPlantChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();
      const sSelectedPlant = oEvent.getParameter('selectedItem').getKey();

      // Load storage locations for selected plant
      this._loadStorageLocationsForPlant(oContext, sSelectedPlant);

      this._validateForm();
    },

    onLineItemStorageLocationChange: function() {
      this._validateForm();
    },

    _lookupLineItemMaterial: function(oContext, sMaterialID) {
      // Mock material lookup - in real app, this would call S/4HANA
      const aMaterials = [
        {
          materialID: 'MAT001',
          materialDescription: 'Laptop Computer Dell XPS 13',
          unitPrice: 1299.99,
          baseUoM: 'EA'
        },
        {
          materialID: 'MAT002',
          materialDescription: 'Monitor 27 inch 4K',
          unitPrice: 599.99,
          baseUoM: 'EA'
        }
      ];

      const oFoundMaterial = aMaterials.find(m => m.materialID === sMaterialID);
      const oModel = this.getView().getModel();

      if (oFoundMaterial) {
        oModel.setProperty(`${oContext.getPath() }/materialDescription`, oFoundMaterial.materialDescription);
        oModel.setProperty(`${oContext.getPath() }/unitPrice`, oFoundMaterial.unitPrice);
        oModel.setProperty(`${oContext.getPath() }/uom`, oFoundMaterial.baseUoM);

        // Load UoM from API
        this._loadUoMForMaterial(oContext, sMaterialID);

        this._calculateLineItemTotal(oContext);
      }
    },

    _calculateLineItemTotal: function(oContext) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      const fQuantity = parseFloat(oModel.getProperty(`${sPath }/quantity`)) || 0;
      const fUnitPrice = parseFloat(oModel.getProperty(`${sPath }/unitPrice`)) || 0;
      const fTotal = fQuantity * fUnitPrice;

      oModel.setProperty(`${sPath }/totalPrice`, fTotal.toFixed(2));
    },

    _loadUoMForMaterial: function(oContext, sMaterialID) {
      const sUrl = `${this.UOM_API_URL}?Material='${sMaterialID}'`;
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      // Set loading state - disable UoM field
      oModel.setProperty(`${sPath }/uomLoading`, true);

      jQuery.ajax({
        url: sUrl,
        type: 'GET',
        contentType: 'application/json',
        success: (oData) => {
          if (oData && oData.uom && oData.uom.length > 0) {
            // Set entire UoM list to line item
            oModel.setProperty(`${sPath }/uomList`, oData.uom);

            // Auto-select first UoM
            const oUomData = oData.uom[0];

            // Set display value (AlternativeISOUnit) - shown in ComboBox
            oModel.setProperty(`${sPath }/uomDisplayValue`, oUomData.AlternativeISOUnit);

            // Set base value (BaseISOUnit) - used for submit
            oModel.setProperty(`${sPath }/uomBaseValue`, oUomData.BaseISOUnit);

            // Set selected UoM with AlternativeISOUnit
            oModel.setProperty(`${sPath }/uom`, oUomData.AlternativeISOUnit);
          } else {
            // Fallback to default
            const aDefaultUom = [{ AlternativeISOUnit: 'EA', BaseISOUnit: 'EA' }];
            oModel.setProperty(`${sPath }/uomList`, aDefaultUom);
            oModel.setProperty(`${sPath }/uom`, 'EA');
            oModel.setProperty(`${sPath }/uomDisplayValue`, 'EA');
            oModel.setProperty(`${sPath }/uomBaseValue`, 'EA');
          }

          // Clear loading state - enable UoM field
          oModel.setProperty(`${sPath }/uomLoading`, false);
        },
        error: (_xhr, _status, _error) => {
          // Fallback to default
          const aDefaultUom = [{ AlternativeISOUnit: 'EA', BaseISOUnit: 'EA' }];
          oModel.setProperty(`${sPath }/uomList`, aDefaultUom);
          oModel.setProperty(`${sPath }/uom`, 'EA');
          oModel.setProperty(`${sPath }/uomDisplayValue`, 'EA');
          oModel.setProperty(`${sPath }/uomBaseValue`, 'EA');

          // Clear loading state - enable UoM field
          oModel.setProperty(`${sPath }/uomLoading`, false);

          MessageToast.show('Failed to load UoM, using default value');
        }
      });
    },

    _loadPlantForMaterial: function(oContext, sMaterialID) {
      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/plant/loadPlant';
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      // Set loading state
      oModel.setProperty(`${sPath }/plantLoading`, true);

      jQuery.ajax({
        url: sUrl,
        type: 'GET',
        contentType: 'application/json',
        data: {
          Material: `'${sMaterialID}'`
        },
        success: (oData) => {
          if (oData && oData.plants && oData.plants.length > 0) {
            // Set plants list to line item
            oModel.setProperty(`${sPath }/plantsList`, oData.plants);

            // Auto-select first plant
            const oFirstPlant = oData.plants[0];
            oModel.setProperty(`${sPath }/plant`, oFirstPlant.name);

            // Clear validation state
            oModel.setProperty(`${sPath }/plantState`, ValueState.None);
            oModel.setProperty(`${sPath }/plantStateText`, '');

            // Load storage locations for the first plant
            this._loadStorageLocationsForPlant(oContext, oFirstPlant.name);

          } else {
            // Fallback to empty
            oModel.setProperty(`${sPath }/plantsList`, []);
            oModel.setProperty(`${sPath }/plant`, '');
          }

          // Clear loading state
          oModel.setProperty(`${sPath }/plantLoading`, false);
        },
        error: (_xhr, _status, _error) => {
          // Fallback to empty
          oModel.setProperty(`${sPath }/plantsList`, []);
          oModel.setProperty(`${sPath }/plant`, '');

          // Clear loading state
          oModel.setProperty(`${sPath }/plantLoading`, false);

          MessageToast.show('Failed to load plants');
        }
      });
    },

    _loadStorageLocationsForPlant: function(oContext, sPlantCode) {
      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/storage-locations/loadStorageLocations';
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      // Set loading state
      oModel.setProperty(`${sPath }/storageLocationLoading`, true);

      jQuery.ajax({
        url: sUrl,
        type: 'GET',
        contentType: 'application/json',
        data: {
          Plant: `'${sPlantCode}'`
        },
        success: (oData) => {
          if (oData && oData.storageLocations && oData.storageLocations.length) {
            // Set plants list to line item
            oModel.setProperty(`${sPath }/storageLocations`, oData.storageLocations);

            // Auto-select first plant
            const oFirstPlant = oData.storageLocations[0];
            oModel.setProperty(`${sPath }/storageLocation`, oFirstPlant.name);

            // Clear validation state
            oModel.setProperty(`${sPath }/storageLocationState`, ValueState.None);
            oModel.setProperty(`${sPath }/storageLocationStateText`, '');
          } else {
            // Fallback to empty
            oModel.setProperty(`${sPath }/storageLocations`, []);
            oModel.setProperty(`${sPath }/storageLocation`, '');
          }

          // Clear loading state
          oModel.setProperty(`${sPath }/storageLocationLoading`, false);
        },
        error: (_xhr, _status, _error) => {
          // Fallback to empty
          oModel.setProperty(`${sPath }/storageLocations`, []);
          oModel.setProperty(`${sPath }/storageLocation`, '');

          // Clear loading state
          oModel.setProperty(`${sPath }/storageLocationLoading`, false);

          MessageToast.show('Failed to load storage locations');
        }
      });
    },

    _calculateTotals: function() {
      const oModel = this.getView().getModel();
      const aLineItems = oModel.getProperty('/lineItems') || [];

      let fNetAmount = 0;
      const iTotalItems = aLineItems.length;

      aLineItems.forEach(oItem => {
        fNetAmount += parseFloat(oItem.totalPrice) || 0;
      });

      const fTotalAmount = fNetAmount;

      oModel.setProperty('/totalItems', iTotalItems);
      oModel.setProperty('/netAmount', fNetAmount.toFixed(2));
      oModel.setProperty('/totalAmount', fTotalAmount.toFixed(2));
    },

    onStandardListItemPress: function(oEvent) {
      const oItem = oEvent.getSource();
      const oContext = oItem.getBindingContext();
      const sFileName = oContext.getProperty('fileName');

      MessageToast.show(`File selected: ${ sFileName}`);
    },

    onMaterialValueHelpRequest: function(oEvent) {
      // Save reference to input field focus click
      this._oCurrentMaterialInput = oEvent.getSource();
      // Open material value help dialog
      this._openMaterialValueHelp();
    },

    _openMaterialValueHelp: function() {
      if (!this._oMaterialDialog) {
        Fragment.load({
          id: this.getView().getId(),
          name: 'com.internal.oof.fragment.MaterialValueHelp',
          controller: this
        }).then(function(oDialog) {
          this._oMaterialDialog = oDialog;
          this.getView().addDependent(this._oMaterialDialog);
          this._loadMaterialData();
          this._oMaterialDialog.open();
        }.bind(this));
      } else {
        // Check if dialog already has data
        const oMaterialModel = this._oMaterialDialog.getModel('materials');
        if (!oMaterialModel || !oMaterialModel.getData() || oMaterialModel.getData().length === 0) {
          // No data yet, load it
          this._loadMaterialData();
        }
        this._oMaterialDialog.open();
      }
    },

    _loadMaterialData: function() {
      if (!this._oMaterialDialog) {return;}

      this._oMaterialDialog.setBusy(true);

      this._callMaterialAPI()
        .then(this._processMaterialData.bind(this))
        .catch(this._handleMaterialError.bind(this))
        .finally(() => {
          if (this._oMaterialDialog) {
            this._oMaterialDialog.setBusy(false);
          }
        });
    },

    _processMaterialData: function(oData) {
      if (!oData || !oData.products) {
        throw new Error('Invalid API response');
      }

      // Transform API data to UI model format
      const aMaterials = oData.products.map(item => ({
        materialID: item.name,
        materialDescription: item.description,
        unitPrice: Math.floor(Math.random() * 1000) + 50, // Random price vì API không có
        availability: 'Available',
        availableQuantity: Math.floor(Math.random() * 200) + 10 // Random stock
      }));

      // Set model to dialog
      if (this._oMaterialDialog) {
        const oMaterialModel = new JSONModel(aMaterials);
        this._oMaterialDialog.setModel(oMaterialModel, 'materials');
      }
    },

    _handleMaterialError: function() {
      MessageToast.show('Failed to load materials from server');

      // Fallback to empty array
      if (this._oMaterialDialog) {
        const oMaterialModel = new JSONModel([]);
        this._oMaterialDialog.setModel(oMaterialModel, 'materials');
      }
    },

    _callMaterialAPI: function() {
      return new Promise((resolve, reject) => {
        jQuery.ajax({
          url: this.MATERIAL_API_URL,
          type: 'GET',
          contentType: 'application/json',
          success: function(data) {
            resolve(data);
          },
          error: function(_xhr, _status, error) {
            reject(error);
          }
        });
      });
    },

    onSelectDialogConfirm: function(oEvent) {
      const aSelectedItems = oEvent.getParameter('selectedItems');
      if (aSelectedItems && aSelectedItems.length > 0) {
        const oSelectedItem = aSelectedItems[0];
        const oContext = oSelectedItem.getBindingContext('materials');
        const oSelectedMaterial = oContext.getObject();

        // Set value directly into input field
        this._oCurrentMaterialInput.setValue(oSelectedMaterial.materialID);

        // Trigger change event to update model
        this._oCurrentMaterialInput.fireChange({
          value: oSelectedMaterial.materialID
        });

        // Load UoM and Plant for selected material
        const oInputContext = this._oCurrentMaterialInput.getBindingContext();
        if (oInputContext) {
          this._loadUoMForMaterial(oInputContext, oSelectedMaterial.materialID);
          this._loadPlantForMaterial(oInputContext, oSelectedMaterial.materialID);
        }

        // Recalculate price
        this._calculateTotalPrice();
        this._validateForm();

        MessageToast.show(`Material selected: ${ oSelectedMaterial.materialID}`);
      }
    },

    onSelectDialogCancel: function() {
      // Dialog closes automatically
    },

    onSelectDialogSearch: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      this._filterMaterials(sValue);
    },

    onSelectDialogLiveChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      this._filterMaterials(sValue);
    },

    _filterMaterials: function(sValue) {
      if (this._oMaterialDialog) {
        const oBinding = this._oMaterialDialog.getBinding('items');
        if (oBinding) {
          const aFilters = [];
          if (sValue) {
            aFilters.push(new Filter('materialID', FilterOperator.Contains, sValue));
            aFilters.push(new Filter('materialDescription', FilterOperator.Contains, sValue));
            const oOrFilter = new Filter({
              filters: aFilters,
              and: false
            });
            oBinding.filter([oOrFilter]);
          } else {
            oBinding.filter([]);
          }
        }
      }
    },

    onMaterialSelect: function(oEvent) {
      const oSelectedItem = oEvent.getParameter('listItem');
      const oContext = oSelectedItem.getBindingContext('materials');
      const oSelectedMaterial = oContext.getObject();

      const oModel = this.getView().getModel();
      oModel.setProperty('/materialID', oSelectedMaterial.materialID);
      oModel.setProperty('/materialDescription', oSelectedMaterial.materialDescription);
      oModel.setProperty('/unitPrice', oSelectedMaterial.unitPrice);

      // Set availability status
      this._setAvailabilityStatus(oSelectedMaterial);

      // Clear validation state
      oModel.setProperty('/materialIDState', ValueState.None);
      oModel.setProperty('/materialIDStateText', '');

      // Recalculate price
      this._calculateTotalPrice();

      this._oMaterialDialog.close();
      this._validateForm();

      MessageToast.show(`Material selected: ${ oSelectedMaterial.materialID}`);
    },

    onMaterialDialogCancel: function() {
      this._oMaterialDialog.close();
    },

    _setAvailabilityStatus: function(oMaterial) {
      const oModel = this.getView().getModel();

      let sState, sIcon;
      switch (oMaterial.availability) {
      case 'Available':
        sState = 'Success';
        sIcon = 'sap-icon://accept';
        break;
      case 'Limited':
        sState = 'Warning';
        sIcon = 'sap-icon://warning';
        break;
      case 'Out of Stock':
        sState = 'Error';
        sIcon = 'sap-icon://decline';
        break;
      default:
        sState = 'None';
        sIcon = '';
      }

      oModel.setProperty('/availabilityText', `${oMaterial.availability } (${ oMaterial.availableQuantity } units)`);
      oModel.setProperty('/availabilityState', sState);
      oModel.setProperty('/availabilityIcon', sIcon);
    },

    _clearAvailabilityStatus: function() {
      const oModel = this.getView().getModel();
      oModel.setProperty('/availabilityText', '');
      oModel.setProperty('/availabilityState', 'None');
      oModel.setProperty('/availabilityIcon', '');
    },

    onQuantityInputChange: function() {
      this._validateQuantity();
      this._calculateTotalPrice();
      this._validateForm();
    },

    onDeliveryDateDatePickerChange: function() {
      this._validateDeliveryDate();
      this._validateForm();
    },

    _calculateTotalPrice: function() {
      const oModel = this.getView().getModel();
      const fUnitPrice = parseFloat(oModel.getProperty('/unitPrice')) || 0;
      const fQuantity = parseFloat(oModel.getProperty('/quantity')) || 0;
      const fTotalPrice = fUnitPrice * fQuantity;

      oModel.setProperty('/totalPrice', fTotalPrice.toFixed(2));
    },

    _validateForm: function() {
      const bTitleValid = this._validateTitle();
      const bSoldToValid = this._validateSoldTo();
      const bShipToValid = this._validateShipTo();
      const bPONumberValid = this._validatePONumber();
      const bRequestDeliveryDateValid = this._validateRequestDeliveryDate();
      const bIncotermsValid = this._validateIncoterms();
      const bLineItemsValid = this._validateAllLineItems();

      const bFormValid = bTitleValid
        && bSoldToValid
        && bShipToValid
        && bPONumberValid
        && bRequestDeliveryDateValid
        && bIncotermsValid
        && bLineItemsValid;

      const oModel = this.getView().getModel();
      oModel.setProperty('/formValid', bFormValid);

      return bFormValid;
    },

    _validateTitle: function() {
      const oModel = this.getView().getModel();
      const sTitle = oModel.getProperty('/title');
      if (!sTitle) {
        oModel.setProperty('/titleState', ValueState.Error);
        oModel.setProperty('/titleStateText', 'Title is required');

        return false;
      }
      oModel.setProperty('/titleState', ValueState.None);
      oModel.setProperty('/titleStateText', '');

      return true;
    },

    _validateSoldTo: function() {
      const oModel = this.getView().getModel();
      const sSoldTo = oModel.getProperty('/soldToParty');

      if (!sSoldTo) {
        oModel.setProperty('/soldToState', ValueState.Error);
        oModel.setProperty('/soldToStateText', 'Sold-to customer is required');

        return false;
      }

      oModel.setProperty('/soldToState', ValueState.None);
      oModel.setProperty('/soldToStateText', '');

      return true;
    },

    _validateShipTo: function() {
      const oModel = this.getView().getModel();
      const sShipTo = oModel.getProperty('/shipToParty');

      if (!sShipTo) {
        oModel.setProperty('/shipToState', ValueState.Error);
        oModel.setProperty('/shipToStateText', 'Ship-to customer is required');

        return false;
      }

      oModel.setProperty('/shipToState', ValueState.None);
      oModel.setProperty('/shipToStateText', '');

      return true;
    },

    _validatePONumber: function() {
      const oModel = this.getView().getModel();
      const sPONumber = oModel.getProperty('/poNumber');

      if (!sPONumber) {
        oModel.setProperty('/poNumberState', ValueState.Error);
        oModel.setProperty('/poNumberStateText', 'PO Number is required');

        return false;
      }

      if (sPONumber.length < 3) {
        oModel.setProperty('/poNumberState', ValueState.Error);
        oModel.setProperty('/poNumberStateText', 'PO Number must be at least 3 characters');

        return false;
      }

      oModel.setProperty('/poNumberState', ValueState.None);
      oModel.setProperty('/poNumberStateText', '');

      return true;
    },

    _validateRequestDeliveryDate: function() {
      const oModel = this.getView().getModel();
      const sDeliveryDate = oModel.getProperty('/requestDeliveryDate');

      if (!sDeliveryDate) {
        oModel.setProperty('/requestDeliveryDateState', ValueState.Error);
        oModel.setProperty('/requestDeliveryDateStateText', 'Request delivery date is required');

        return false;
      }

      const oDeliveryDate = new Date(sDeliveryDate);
      const oToday = new Date();
      oToday.setHours(0, 0, 0, 0);

      if (oDeliveryDate < oToday) {
        oModel.setProperty('/requestDeliveryDateState', ValueState.Error);
        oModel.setProperty('/requestDeliveryDateStateText', 'Delivery date cannot be in the past');

        return false;
      }

      oModel.setProperty('/requestDeliveryDateState', ValueState.None);
      oModel.setProperty('/requestDeliveryDateStateText', '');

      return true;
    },

    _validateIncoterms: function() {
      const oModel = this.getView().getModel();
      const sIncoterms = oModel.getProperty('/incoterms');

      if (!sIncoterms) {
        oModel.setProperty('/incotermsState', ValueState.Error);
        oModel.setProperty('/incotermsStateText', 'Incoterms is required');

        return false;
      }

      oModel.setProperty('/incotermsState', ValueState.None);
      oModel.setProperty('/incotermsStateText', '');

      return true;
    },

    _validateAllLineItems: function() {
      const oModel = this.getView().getModel();
      const aLineItems = oModel.getProperty('/lineItems') || [];

      if (aLineItems.length === 0) {
        MessageToast.show('At least one line item is required');

        return false;
      }

      let bAllValid = true;
      aLineItems.forEach((oItem, index) => {
        const sPath = `/lineItems/${ index}`;
        const oContext = { getPath: () => sPath };
        if (!this._validateLineItem(oContext)) {
          bAllValid = false;
        }
      });

      return bAllValid;
    },

    _validateLineItem: function(oContext) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      let bValid = true;

      // Validate Material ID
      const sMaterialID = oModel.getProperty(`${sPath }/materialID`);
      if (!sMaterialID) {
        oModel.setProperty(`${sPath }/materialIDState`, ValueState.Error);
        oModel.setProperty(`${sPath }/materialIDStateText`, 'Material is required');
        bValid = false;
      } else {
        oModel.setProperty(`${sPath }/materialIDState`, ValueState.None);
        oModel.setProperty(`${sPath }/materialIDStateText`, '');
      }

      // Validate Quantity
      const sQuantity = oModel.getProperty(`${sPath }/quantity`);
      const fQuantity = parseFloat(sQuantity);
      if (!sQuantity || isNaN(fQuantity) || fQuantity <= 0) {
        oModel.setProperty(`${sPath }/quantityState`, ValueState.Error);
        oModel.setProperty(`${sPath }/quantityStateText`, 'Valid quantity is required');
        bValid = false;
      } else {
        oModel.setProperty(`${sPath }/quantityState`, ValueState.None);
        oModel.setProperty(`${sPath }/quantityStateText`, '');
      }

      // Validate UoM
      const sUoM = oModel.getProperty(`${sPath }/uom`);
      if (!sUoM) {
        oModel.setProperty(`${sPath }/uomState`, ValueState.Error);
        oModel.setProperty(`${sPath }/uomStateText`, 'Unit of measure is required');
        bValid = false;
      } else {
        oModel.setProperty(`${sPath }/uomState`, ValueState.None);
        oModel.setProperty(`${sPath }/uomStateText`, '');
      }

      // Validate Plant
      const sPlant = oModel.getProperty(`${sPath }/plant`);
      if (!sPlant) {
        oModel.setProperty(`${sPath }/plantState`, ValueState.Error);
        oModel.setProperty(`${sPath }/plantStateText`, 'Plant is required');
        bValid = false;
      } else {
        oModel.setProperty(`${sPath }/plantState`, ValueState.None);
        oModel.setProperty(`${sPath }/plantStateText`, '');
      }

      // Validate Storage Location
      const sStorageLocation = oModel.getProperty(`${sPath }/storageLocation`);
      if (!sStorageLocation) {
        oModel.setProperty(`${sPath }/storageLocationState`, ValueState.Error);
        oModel.setProperty(`${sPath }/storageLocationStateText`, 'Storage location is required');
        bValid = false;
      } else {
        oModel.setProperty(`${sPath }/storageLocationState`, ValueState.None);
        oModel.setProperty(`${sPath }/storageLocationStateText`, '');
      }

      return bValid;
    },

    _validateCustomerID: function() {
      // Keep for backward compatibility
      return this._validateSoldTo();
    },

    _validateMaterialID: function() {
      // Keep for backward compatibility
      return true;
    },

    _validateQuantity: function() {
      // Keep for backward compatibility
      return true;
    },

    _validateDeliveryDate: function() {
      // Keep for backward compatibility
      return this._validateRequestDeliveryDate();
    },

    onButtonCancelPress: function() {
      MessageBox.confirm('Are you sure you want to cancel? All changes will be lost.', {
        onClose: function(sAction) {
          if (sAction === MessageBox.Action.OK) {
            this.onPageCreateSONavButtonPress();
          }
        }.bind(this)
      });
    },

    onButtonSavePress: function() {
      if (this._validateForm()) {
        this._saveSalesOrder();

        return;
      }

      MessageToast.show('Please correct all validation errors before saving');
    },

    _saveSalesOrder: async function(bSubmit = false) {
      const oModel = this.getView().getModel();
      const oData = oModel.getData();

      // Convert attachments to _Files format with base64
      const aFiles = await this._convertAttachmentsToFiles(oData.attachedFiles);

      // Prepare sales order data for S/4HANA
      const oSalesOrderData = {
        // Header Data
        Title: oData.title,
        Description: oData.description,
        SoldToParty: oData.soldToParty,
        PurchaseOrderByShipToParty: oData.shipToParty,
        PurchaseOrderByCustomer: oData.poNumber,
        RequestedDeliveryDate: oData.requestDeliveryDate,
        IncotermsClassification: oData.incoterms,
        TransactionCurrency: oData.currency,
        TotalNetAmount: oData.netAmount,
        // Line Items
        _Items: oData.lineItems.map(item => ({
          Product: item.materialID,
          RequestedQuantity: item.quantity,
          RequestedQuantityUnit: item.uomBaseValue || item.uom,
          UnitPrice: item.unitPrice,
          Plant: item.plant,
          StorageLocation: item.storageLocation,
          NetAmount: item.totalPrice,
        })),
        // Files
        _Files: aFiles
      };

      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/SalesOrders';

      // Show loading
      MessageToast.show('Creating Sales Order...');

      try {
        const response = await fetch(sUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(oSalesOrderData)
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // If not submitting (Save only), show success and navigate
        if (!bSubmit) {
          MessageBox.success('Sales Order created successfully!');
          // Reset form
          this._resetForm();
          // Navigate back to Sales Order list
          this.navigateToSalesOrderList();
        }

        return data;
      } catch (error) {
        throw new Error(`Failed to create Sales Order: ${error.message}`);
      }
    },

    onButtonSubmitPress: async function() {
      if (!this._validateForm()) {
        MessageToast.show('Please correct all validation errors before saving');

        return;
      }

      try {
        // Show loading
        this.getView().setBusyIndicatorDelay(0);
        this.getView().setBusy(true);

        // Step 1: Save sales order first
        const oSavedSalesOrder = await this._saveSalesOrder(true);

        if (!oSavedSalesOrder || !oSavedSalesOrder.ID) {
          throw new Error('Failed to create sales order');
        }

        // Step 2: Submit sales order after save successful
        await this._submitSalesOrder(oSavedSalesOrder);

        // Hide loading
        this.getView().setBusy(false);

        // Navigate back to list
        this.navigateToSalesOrderList();

      } catch (error) {
        // Hide loading
        this.getView().setBusy(false);
        MessageBox.error(`Failed to submit sales order: ${error.message}`);
      }
    },

    _submitSalesOrder: async function(oSalesOrder) {
      const oPayload = {
        order_ids: [oSalesOrder.ID]
      };

      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/sendToApproval';

      try {
        const response = await fetch(sUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(oPayload)
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const data = await response.json();

        // Handle success response
        if (data.success) {
          MessageBox.success('Successfully submitted sales order for approval');
          // Reset form and navigate
          this._resetForm();
          this.navigateToSalesOrderList();

          return data;
        }

        // Unexpected response format
        MessageBox.warning(`Unexpected response from server: ${JSON.stringify(data)}`);

        return data;

      } catch (error) {
        // Parse error response
        let sErrorMessage = 'Failed to submit sales order';
        let aErrorDetails = [];

        try {
          const oErrorResponse = JSON.parse(error.message);

          if (oErrorResponse.error) {
            const oError = oErrorResponse.error;

            // Check for multiple errors
            if (oError.details && Array.isArray(oError.details)) {
              sErrorMessage = 'Multiple errors occurred while submitting sales order:';
              aErrorDetails = oError.details.map(detail => detail.message);
              this._showMultipleErrorsDialog(sErrorMessage, aErrorDetails);
              throw error;
            }

            // Single error scenario
            sErrorMessage = oError.message || 'Failed to submit sales order';
            MessageBox.error(`Failed to submit sales order: ${sErrorMessage}`);
            throw error;
          }

          // Generic error
          MessageBox.error(`Failed to submit sales order: ${error.message}`);
          throw error;
        } catch (e) {
          // JSON parsing failed or rethrow
          if (e === error) {
            throw e;
          }
          MessageBox.error(`Failed to submit sales order: ${error.message}`);
          throw error;
        }
      }
    },

    _showMultipleErrorsDialog: function(sMainMessage, aErrorDetails) {
      // Create detailed error message
      let sDetailedMessage = `${sMainMessage }\n\n`;
      aErrorDetails.forEach((sError, index) => {
        sDetailedMessage += `${index + 1}. ${sError}\n`;
      });

      // Show error dialog with details
      MessageBox.error(sDetailedMessage, {
        title: 'Submission Errors',
        // details: aErrorDetails.join("\n"),
        styleClass: 'sapUiSizeCompact'
      });
    },

    _resetForm: function() {
      const oModel = this.getView().getModel();
      oModel.setData({
        title: '',
        description: '',
        soldToParty: '',
        shipToParty: '',
        poNumber: '',
        requestDeliveryDate: '',
        incoterms: '',
        currency: '',
        netAmount: 0,
        lineItems: [],
        attachedFiles: [],
        selectedLineItemIndex: -1,
        attachedFiles: []
      });
    },

    _convertAttachmentsToFiles: async function(attachments) {
      const aFiles = [];

      if (!attachments || attachments.length === 0) {
        return aFiles;
      }

      for (const attachment of attachments) {
        const base64Content = await this._convertFileToBase64(attachment.file);
        aFiles.push({
          fileName: attachment.fileName,
          file: base64Content
        });
      }

      return aFiles;
    },

    _convertFileToBase64: function(fileObject) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function() {
          // Remove data:*/*;base64, prefix to get only base64 string
          const base64Data = reader.result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = function(error) {
          reject(error);
        };
        reader.readAsDataURL(fileObject);
      });
    },

    onTitleInputChange: function() {
      this._validateForm();
    },

    onSoldToComboBoxOpen: function() {
      const oModel = this.getView().getModel();
      const aSoldToPartyList = oModel.getProperty('/soldToPartyList') || [];

      // Only load data if list is empty (not loaded yet)
      if (aSoldToPartyList.length === 0) {
        const oComboBox = this.byId('idSoldToComboBox');
        oComboBox.close();

        // Show loading after a short delay to ensure ComboBox closes
        setTimeout(() => {
          this.getView().setBusyIndicatorDelay(0);
          this.getView().setBusy(true);
          this._loadSoldToPartyData();
        }, 50);
      }
    },

    _loadSoldToPartyData: function() {
      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/sold-to-party/loadSoldToParty';
      const oModel = this.getView().getModel();

      fetch(sUrl)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          return response.json();
        })
        .then(data => {
          // Set sold-to party data to model
          if (data && data.soldToParty) {
            oModel.setProperty('/soldToPartyList', data.soldToParty);
          } else {
            oModel.setProperty('/soldToPartyList', []);
          }

          // Hide loading
          this.getView().setBusy(false);
          MessageToast.show('Sold-to Party data loaded successfully');

          // Open ComboBox again after loading
          const oComboBox = this.byId('idSoldToComboBox');
          oComboBox.open();
        })
        .catch(error => {
          // Hide loading
          this.getView().setBusy(false);
          MessageBox.error(`Failed to load Sold-to Party data: ${ error.message}`);

          // Set empty array as fallback
          oModel.setProperty('/soldToPartyList', []);
        });
    },

    onShipToComboBoxOpen: function() {
      const oModel = this.getView().getModel();
      const aShipToPartyList = oModel.getProperty('/shipToPartyList') || [];

      // Only load data if list is empty (not loaded yet)
      if (aShipToPartyList.length === 0) {
        const oComboBox = this.byId('idShipToComboBox');
        oComboBox.close();

        // Show loading after a short delay to ensure ComboBox closes
        setTimeout(() => {
          this.getView().setBusyIndicatorDelay(0);
          this.getView().setBusy(true);
          this._loadShipToPartyData();
        }, 50);
      }
    },

    _loadShipToPartyData: function() {
      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/ship-to-party/loadShipToParty';
      const oModel = this.getView().getModel();

      fetch(sUrl)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          return response.json();
        })
        .then(data => {
          // Set ship-to party data to model
          if (data && data.shipToParty) {
            oModel.setProperty('/shipToPartyList', data.shipToParty);
          } else {
            oModel.setProperty('/shipToPartyList', []);
          }

          // Hide loading
          this.getView().setBusy(false);
          MessageToast.show('Ship-to Party data loaded successfully');

          // Open ComboBox again after loading
          const oComboBox = this.byId('idShipToComboBox');
          oComboBox.open();
        })
        .catch(error => {
          // Hide loading
          this.getView().setBusy(false);
          MessageBox.error(`Failed to load Ship-to Party data: ${ error.message}`);

          // Set empty array as fallback
          oModel.setProperty('/shipToPartyList', []);
        });
    },

    onIncotermsComboBoxOpen: function() {
      const oModel = this.getView().getModel();
      const aIncotermsList = oModel.getProperty('/incotermsList') || [];

      // Only load data if list is empty (not loaded yet)
      if (aIncotermsList.length === 0) {
        const oComboBox = this.byId('idIncotermsComboBox');
        oComboBox.close();
        // Show loading after a short delay to ensure ComboBox closes
        setTimeout(() => {
          this.getView().setBusyIndicatorDelay(0);
          this.getView().setBusy(true);
          this._loadIncotermsData();
        }, 50);
      }
    },

    _loadIncotermsData: function() {
      const sUrl = 'https://803f6caftrial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/incoterms-classification/loadIncotermsClassification';
      const oModel = this.getView().getModel();

      fetch(sUrl)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          return response.json();
        })
        .then(data => {
          // Set incoterms data to model
          if (data && data.incoterms) {
            oModel.setProperty('/incotermsList', data.incoterms);
          } else {
            oModel.setProperty('/incotermsList', []);
          }

          // Hide loading
          this.getView().setBusy(false);
          MessageToast.show('Incoterms data loaded successfully');

          // Open ComboBox again after loading
          const oComboBox = this.byId('idIncotermsComboBox');
          oComboBox.open();
        })
        .catch(error => {
          // Hide loading
          this.getView().setBusy(false);
          MessageBox.error(`Failed to load Incoterms data: ${ error.message}`);

          // Set empty array as fallback
          oModel.setProperty('/incotermsList', []);
        });
    },

    onFileUploaderChange: function(oEvent) {
      const oFileUploader = oEvent.getSource();
      const oModel = this.getView().getModel();
      let aAttachedFiles = oModel.getProperty('/attachedFiles') || []; // Existing attached files

      const oFiles = oEvent.getParameter('files'); // All selected files
      const MAX_FILES = 5;

      if (!oFiles) {
        return;
      }

      // Check maximum files limit
      if (oFiles.length + (this.getView().getModel().getProperty('/attachedFiles') || []).length > MAX_FILES) {
        MessageBox.warning(`"Maximum ${MAX_FILES} files allowed. Please remove some files first."`);
        oFileUploader.clear();

        return;
      }

      // Check file size (50MB = 50 * 1024 * 1024 bytes)
      const MAX_SIZE = 50 * 1024 * 1024; // 50MB
      for (let i = 0; i < oFiles.length; i++) {
        if (oFiles[i].size > MAX_SIZE) {
          MessageBox.error(`File "${oFiles[i].name}" exceeds the 50MB size limit. Please choose a smaller file.`);
          oFileUploader.clear();

          return;
        }
      }

      // Check duplicate file names with existing attachments
      const aFiles = Array.from(oFiles);
      const hasDuplicate = aFiles.some(file => {
        return aAttachedFiles.some(attachedFile => attachedFile.fileName === file.name);
      });

      if (hasDuplicate) {
        MessageBox.warning('A file with this name already exists. Please choose a different file.');
        oFileUploader.clear();

        return;
      }

      const formattedFiles = this._formatFiles(aFiles);

      aAttachedFiles = aAttachedFiles.concat(formattedFiles);
      oModel.setProperty('/attachedFiles', aAttachedFiles);

      // Clear file uploader for next selection
      oFileUploader.clear();

      const fileNames = this._joinFileNames(aAttachedFiles);
      MessageToast.show(`Files "${fileNames}" added successfully`);
    },

    onDeleteAttachmentPress: function(oEvent) {
      const oItem = oEvent.getSource().getParent().getParent();
      const oContext = oItem.getBindingContext();
      const oFileData = oContext.getObject();
      const oModel = this.getView().getModel();
      const aAttachedFiles = oModel.getProperty('/attachedFiles');

      MessageBox.confirm(`Are you sure you want to remove "${oFileData.fileName}"?`, {
        onClose: function(oAction) {
          if (oAction === MessageBox.Action.OK) {
            // Find and remove file
            const iIndex = aAttachedFiles.findIndex(file => file.id === oFileData.id);

            if (iIndex >= 0) {
              aAttachedFiles.splice(iIndex, 1);
              oModel.setProperty('/attachedFiles', aAttachedFiles);
              MessageToast.show('File removed successfully');
            }
          }
        }
      });
    },

    _formatFileSize: function(bytes) {
      if (bytes === 0) {return '0 Bytes';}

      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));

      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2)) } ${ sizes[i]}`;
    },

    _formatFiles: function(aFiles) {
      return aFiles.map(file => {
        const fileSize = this._formatFileSize(file.size);
        const fileType = file.name.split('.').pop().toUpperCase();

        return {
          id: Date.now() + Math.random(),
          fileName: file.name,
          fileSize: fileSize,
          fileType: fileType,
          file: file,
          uploadDate: new Date().toLocaleDateString()
        };
      });
    },

    _joinFileNames: function(aAttachedFiles) {
      if (!aAttachedFiles || !aAttachedFiles) {
        return '';
      }

      return aAttachedFiles.map(file => file.fileName).join(', ');
    },

    // Thêm validation cho form
    _validateAttachments: function() {
      const oModel = this.getView().getModel();
      const aAttachedFiles = oModel.getProperty('/attachedFiles') || [];

      // Optional: có thể bắt buộc phải có ít nhất 1 file
      if (aAttachedFiles.length === 0) {
        MessageToast.show('Please attach at least one file');

        return false;
      }

      return true;
    },

    formatAttachmentListVisible: function(aAttachedFiles) {
      return aAttachedFiles && aAttachedFiles.length > 0;
    },

  });
});
