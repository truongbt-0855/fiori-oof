sap.ui.define([
  'com/internal/oof/controller/base/SalesOrderBase.controller',
  'sap/m/MessageToast',
  'sap/m/MessageBox',
  'sap/ui/core/ValueState',
  'sap/ui/model/json/JSONModel',
  'sap/ui/core/Fragment',
  'sap/ui/core/format/DateFormat',
  'sap/ui/model/Filter',
  'sap/ui/model/FilterOperator',
  '../utils/Config',
  '../mixin/ValueHelpMixin',
  '../mixin/FileUploadMixin',
  '../mixin/CsrfMixin'
], (SalesOrderBase, MessageToast, MessageBox, ValueState, JSONModel, Fragment, DateFormat, Filter, FilterOperator, Config, ValueHelpMixin, FileUploadMixin, CsrfMixin) => {
  'use strict';

  return SalesOrderBase.extend('com.internal.oof.controller.SOEditPage', {
    onInit() {
      this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

      // Initialize edit model
      this._initializeModel();

      // Initialize value help config from mixin
      ValueHelpMixin.initValueHelpConfig.call(this);

      // Route pattern matched handler
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute('so_edit').attachPatternMatched(this._onRouteMatched, this);

      // Initialize master data lists
      this._loadSalesAreas();
    },

    _initializeModel: function() {
      const oModel = new JSONModel({
        // Sales Order Data
        ID: '',
        SalesOrder: '',
        Status: '',
        Title: '',
        Description: '',
        soldToParty: '',
        SoldToParty: '',
        SoldToPartyText: '',
        shipToParty: '',
        PurchaseOrderByShipToParty: '',
        ShipToPartyText: '',
        PurchaseOrderByCustomer: '',
        RequestedDeliveryDate: '',
        incoterms: '',
        IncotermsClassification: '',
        PaymentMethod: '',
        PaymentTerm: '',
        PaymentTermText: '',
        TransactionCurrency: '',
        TotalNetAmount: 0,

        // Line Items
        _Items: [],
        selectedLineItem: null,
        hasSelectedLineItem: false,

        // Calculated Values
        totalItems: 0,

        // Master Data Lists
        soldToPartyList: [],
        shipToPartyList: [],
        incotermsList: [],
        paymentMethodList: [],
        paymentTermList: [],

        // Pagination for Sold-to Party
        soldToCurrentPage: 1,
        soldToPageSize: 15,
        soldToHasMore: true,
        soldToLoading: false,

        // Pagination for Ship-to Party
        shipToCurrentPage: 1,
        shipToPageSize: 15,
        shipToHasMore: true,
        shipToLoading: false,

        // Pagination for Incoterms
        incotermsCurrentPage: 1,
        incotermsPageSize: 15,
        incotermsHasMore: true,
        incotermsLoading: false,

        // Pagination for Payment Method
        paymentMethodCurrentPage: 1,
        paymentMethodPageSize: 15,
        paymentMethodHasMore: true,
        paymentMethodLoading: false,

        // Pagination for Payment Term
        paymentTermCurrentPage: 1,
        paymentTermPageSize: 15,
        paymentTermHasMore: true,
        paymentTermLoading: false,
        paymentTermList: [],

        // Pagination for Material
        materialCurrentPage: 1,
        materialPageSize: 15,
        materialHasMore: true,
        materialLoading: false,
        materialList: [],

        // Pagination for UoM
        uomCurrentPage: 1,
        uomPageSize: 15,
        uomHasMore: true,
        uomLoading: false,
        uomList: [],

        // Pagination for Plant
        plantCurrentPage: 1,
        plantPageSize: 15,
        plantHasMore: true,
        plantLoading: false,
        plantList: [],

        // Pagination for Storage Location
        storageLocationCurrentPage: 1,
        storageLocationPageSize: 15,
        storageLocationHasMore: true,
        storageLocationLoading: false,
        storageLocationList: [],

        // Form Validation
        formValid: true,
        minDeliveryDate: new Date(),

        // Customer/Dealer role restrictions
        isSoldToPartyDisabled: false,
        allowedSoldToPartyIds: null,

        // Value states for validation
        titleState: ValueState.None,
        titleStateText: '',
        descriptionState: ValueState.None,
        descriptionStateText: '',
        SoldToPartyState: ValueState.None,
        SoldToPartyStateText: '',
        PurchaseOrderByShipToPartyState: ValueState.None,
        PurchaseOrderByShipToPartyStateText: '',
        poNumberState: ValueState.None,
        poNumberStateText: '',
        requestDeliveryDateState: ValueState.None,
        requestDeliveryDateStateText: '',
        IncotermsClassificationState: ValueState.None,
        IncotermsClassificationStateText: ''
      });

      this.getView().setModel(oModel, 'editModel');
    },

    _onRouteMatched: function(oEvent) {
      const sSalesOrderId = oEvent.getParameter('arguments').salesOrderId;
      this._loadSalesOrderData(sSalesOrderId);
    },

    _loadSalesOrderData: function(sSalesOrderId) {
      // Try to get detailModel from Component first (shared model)
      const oDetailModel = this.getOwnerComponent().getModel('detailModel');

      const oEditModel = this.getView().getModel('editModel');

      // Check if model exists and has data with matching ID
      if (oDetailModel && oDetailModel.getData() && oDetailModel.getData().ID === sSalesOrderId) {
        // Copy data from detail model to edit model
        const oData = oDetailModel.getData();
        oEditModel.setData({
          ...oEditModel.getData(),
          ...oData,
          // Sync API properties (uppercase) to UI properties (lowercase)
          // According to API schema (db/schema.cds):
          soldToParty: oData.SoldToParty || '',
          shipToParty: oData.PurchaseOrderByShipToParty || '',
          incoterms: oData.IncotermsClassification || '',
          totalItems: oData._Items ? oData._Items.length : 0
        });

        // Copy oEditModel to _oOriginalData for tracking changes
        this._oOriginalData = JSON.parse(JSON.stringify(oEditModel.getData()));

        // Load master data after successful data load
        this._loadAllMasterData();

        // Check and set Customer/Dealer role restrictions
        this._setAllowedSoldToPartyByRole();

        return;
      }

      // Fetch from backend if data doesn't exist
      this._fetchFromBackend(sSalesOrderId);
    },

    _fetchFromBackend: async function (sSalesOrderId) {
      this.getView().setBusy(true);
      const oODataModel = this.getOwnerComponent().getModel();

      try {
        const sPath = `/SalesOrders(${sSalesOrderId})`;
        const oContext = oODataModel.bindContext(sPath);
        const oData = await oContext.requestObject();

        // Set data to edit model
        const oEditModel = this.getView().getModel('editModel');
        oEditModel.setData({
          ...oEditModel.getData(),
          ...oData,
          // Sync API properties (uppercase) to UI properties (lowercase)
          // According to API schema (db/schema.cds):
          soldToParty: oData.SoldToParty || '',
          shipToParty: oData.PurchaseOrderByShipToParty || '',
          incoterms: oData.IncotermsClassification || '',
          totalItems: oData._Items ? oData._Items.length : 0
        });

        // Copy oEditModel to oCurrentEditModel for tracking changes
        this._oOriginalData = JSON.parse(JSON.stringify(oEditModel.getData()));

        // Load master data after successful data load
        this._loadAllMasterData();

        // Check and set Customer/Dealer role restrictions
        this._setAllowedSoldToPartyByRole();

        this.getView().setBusy(false);
      } catch (oError) {
        this.getView().setBusy(false);
        MessageBox.error(this._getText('failedToLoadSalesOrder', [oError.message]));
        this.onNavBack();
      }
    },

    _loadSalesAreas: async function() {
      const oODataModel = this.getOwnerComponent().getModel('salesAreaOData');
      try {
        const oSalesAreaContext = oODataModel.bindList('/SalesAreas');
        await oSalesAreaContext.requestContexts();
        const aContexts = oSalesAreaContext.getContexts();
        const aSalesAreas = aContexts.map(oContext => oContext.getObject());
        const oEditModel = this.getView().getModel('editModel');
        oEditModel.setProperty('/salesAreaList', aSalesAreas || []);
      } catch (oError) {
        console.error('Error loading sales areas:', oError);
        MessageToast.show(this._getText('failedToLoadSalesAreasMsg'));
      }
    },

    _setAllowedSoldToPartyByRole: async function() {
      const oUserInfoModel = this.getOwnerComponent().getModel('userInfo');
      const oEditModel = this.getView().getModel('editModel');

      // Disable Sold to party input while checking role restrictions
      oEditModel.setProperty('/isSoldToPartyDisabled', true);

      try {
        await this.checkAndSetCustomerRestrictions(oUserInfoModel, oEditModel);

        // Handle restricted access for edit mode
        const aAllowedSoldToPartyIds = oEditModel.getProperty('/allowedSoldToPartyIds');
        if (aAllowedSoldToPartyIds && aAllowedSoldToPartyIds.length > 0) {
          await this._handleRestrictedAccess(oEditModel, aAllowedSoldToPartyIds);

          return;
        }

        // No restrictions, enable the field
        oEditModel.setProperty('/isSoldToPartyDisabled', false);
      } catch (error) {
        console.error('Error checking role restrictions:', error);
        // Enable the field in case of error
        oEditModel.setProperty('/isSoldToPartyDisabled', false);
      }
    },

    _handleRestrictedAccess: async function(oEditModel, aAllowedSoldToPartyIds) {
      oEditModel.setProperty('/allowedSoldToPartyIds', aAllowedSoldToPartyIds);

      // Check if current sold to party is in allowed list
      const sCurrentSoldToParty = oEditModel.getProperty('/SoldToParty');

      if (sCurrentSoldToParty && !aAllowedSoldToPartyIds.includes(sCurrentSoldToParty)) {
        // Current sold to party is not allowed - show warning
        MessageBox.warning(this._getText('currentSoldToPartyNotAllowed'));
        oEditModel.setProperty('/isSoldToPartyDisabled', false);

        return;
      }

      if (aAllowedSoldToPartyIds.length === 1) {
        // Single allowed sold to party - disable field
        oEditModel.setProperty('/isSoldToPartyDisabled', true);

        return;
      }

      // Multiple allowed sold to parties - enable field
      oEditModel.setProperty('/isSoldToPartyDisabled', false);
    },

    onNavBack: function() {
      const oRouter = this.getOwnerComponent().getRouter();
      const oEditModel = this.getView().getModel('editModel');
      const sSalesOrderId = oEditModel.getProperty('/ID');

      // Navigate back to detail page
      if (sSalesOrderId) {
        oRouter.navTo('so_detail', {
          salesOrderId: sSalesOrderId
        });

        return;
      }

      oRouter.navTo('list_so');
    },

    // Validation handlers
    onTitleInputChange: function(oEvent) {
      this._handleHeaderFieldChange(oEvent, '/titleState', '/titleStateText', 'Title is required');
    },

    onSalesAreaChange: function(oEvent) {
      this._handleHeaderFieldChange(oEvent, '/salesAreaState', '/salesAreaStateText', 'Sales Area is required');
    },

    onPONumberInputChange: function(oEvent) {
      this._handleHeaderFieldChange(oEvent, '/poNumberState', '/poNumberStateText', 'PO Number is required');
    },

    onRequestDeliveryDatePickerChange: function(oEvent) {
      const bValid = oEvent.getParameter('valid');
      const oEditModel = this.getView().getModel('editModel');

      if (!bValid) {
        oEditModel.setProperty('/requestDeliveryDateState', ValueState.Error);
        oEditModel.setProperty('/requestDeliveryDateStateText', 'Invalid date');
      } else {
        oEditModel.setProperty('/requestDeliveryDateState', ValueState.None);
        oEditModel.setProperty('/requestDeliveryDateStateText', '');
      }

      this._validateForm();
    },

    onSoldToInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty('/SoldToParty', '');
        oEditModel.setProperty('/SoldToPartyText', '');
      }

      this._handleHeaderFieldChange(oEvent, '/SoldToPartyState', '/SoldToPartyStateText', 'Sold-to Party is required');
    },

    onSoldToValueHelpRequest: function() {
      const bIsAdmin = this.hasRole('Admin');

      // Admin can see all sold-to parties without restriction
      if (bIsAdmin) {
        ValueHelpMixin.handleValueHelpRequest.call(this, 'soldToParty');

        return;
      }

      const oEditModel = this.getView().getModel('editModel');
      const aAllowedSoldToPartyIds = oEditModel.getProperty('/allowedSoldToPartyIds');

      // For Customer/Dealer role, show only allowed sold to parties
      if (aAllowedSoldToPartyIds && aAllowedSoldToPartyIds.length > 0) {
        ValueHelpMixin.handleValueHelpRequestWithFilteredList.call(this, 'soldToParty', aAllowedSoldToPartyIds);

        return;
      }

      // Normal flow: load all sold to parties with pagination
      ValueHelpMixin.handleValueHelpRequest.call(this, 'soldToParty');
    },

    onSoldToDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'soldToParty');
    },

    onSoldToPartySearch: function(oEvent) {
      const oEditModel = this.getView().getModel('editModel');
      this.handleSoldToPartySearch(oEvent, oEditModel, this._valueHelpConfig, ValueHelpMixin);
    },

    onShipToInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty('/PurchaseOrderByShipToParty', '');
        oEditModel.setProperty('/ShipToPartyText', '');
      }

      this._handleHeaderFieldChange(oEvent, '/PurchaseOrderByShipToPartyState', '/PurchaseOrderByShipToPartyStateText', 'Ship-to Party is required');
    },

    onShipToValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'shipToParty');
    },

    onShipToDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'shipToParty');
    },

    onShipToPartySearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'shipToParty');
    },

    onValueHelpOkPress: function(oEvent) {
      const oDialog = oEvent.getSource();
      const sConfigKey = oDialog.data('configKey');

      if (['material', 'uom', 'plant', 'storageLocation'].includes(sConfigKey)) {
        // Handle line item selections
        const oSelectedItem = oEvent.getParameter('selectedItems')?.[0];
        if (oSelectedItem && this._currentLineItemContext) {
          const oConfig = this._valueHelpConfig[sConfigKey];
          const oContext = oSelectedItem.getBindingContext(oConfig.modelName);
          const oData = oContext.getObject();
          const oEditModel = this.getView().getModel('editModel');
          const sPath = this._currentLineItemContext.getPath();

          // Set value and text
          oEditModel.setProperty(`${sPath}/${oConfig.valueProperty}`, oData.name);
          oEditModel.setProperty(`${sPath}/${oConfig.textProperty}`, `${oData.name} - ${oData.description}`);
          oEditModel.setProperty(`${sPath}/${oConfig.stateProperty}`, ValueState.None);
          oEditModel.setProperty(`${sPath}/${oConfig.stateTextProperty}`, '');

          // If Material is selected, automatically load UoM and Plant
          if (sConfigKey === 'material') {
            this._loadUomForMaterial(sPath, oData.name);
            this._loadPlantForMaterial(sPath, oData.name);
          }

          // If Plant is selected, automatically load Storage Locations
          if (sConfigKey === 'plant') {
            this._loadStorageLocationForPlant(sPath, oData.name);
          }

          // Clear the stored context
          this._currentLineItemContext = null;

          // Validate form after selection
          this._validateForm();
        }

        // Clear search keyword
        this[this._valueHelpConfig[sConfigKey].searchKeywordRef] = null;
      } else if (sConfigKey) {
        // Handle other value help dialogs (header-level fields)
        ValueHelpMixin.handleValueHelpConfirm.call(this, oEvent, sConfigKey, false);
      }
    },

    onValueHelpCancelPress: function(oEvent) {
      const oDialog = oEvent.getSource();
      const sConfigKey = oDialog.data('configKey');

      if (sConfigKey) {
        ValueHelpMixin.handleValueHelpCancel.call(this, sConfigKey);
      }
    },

    _loadSoldToParties: async function(sSearchTerm, bLoadMore) {
      return ValueHelpMixin.loadDataWithPagination.call(this, 'soldToParty', sSearchTerm, bLoadMore);
    },

    _loadShipToParties: async function(sSearchTerm, bLoadMore) {
      return ValueHelpMixin.loadDataWithPagination.call(this, 'shipToParty', sSearchTerm, bLoadMore);
    },

    onIncotermsInputChange: function(oEvent) {
      this._handleHeaderFieldChange(oEvent, '/IncotermsClassificationState', '/IncotermsClassificationStateText', 'Incoterms is required');
    },

    onIncotermsValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'incoterms');
    },

    onIncotermsSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'incoterms');
    },

    onIncotermsDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'incoterms');
    },

    onPaymentMethodInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty('/PaymentMethod', '');
      }

      this._validateForm();
    },

    onPaymentMethodValueHelpRequest: function() {
      const oModel = this.getView().getModel('editModel');
      const sSoldToParty = oModel.getProperty('/SoldToParty');

      // Pass SoldToParty as additional parameter
      const oAdditionalParams = sSoldToParty ? { SoldTo: sSoldToParty } : {};

      ValueHelpMixin.handleValueHelpRequest.call(this, 'paymentMethod', oAdditionalParams);
    },

    onPaymentMethodSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'paymentMethod');
    },

    onPaymentMethodDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'paymentMethod');
    },

    onPaymentTermInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty('/PaymentTerm', '');
      }

      this._validateForm();
    },

    onPaymentTermValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'paymentTerm');
    },

    onPaymentTermSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'paymentTerm');
    },

    onPaymentTermDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'paymentTerm');
    },

    // Load master data
    _loadAllMasterData: function() {
      const oEditModel = this.getView().getModel('editModel');
      const sSoldToParty = oEditModel.getProperty('/SoldToParty');
      const sShipToParty = oEditModel.getProperty('/PurchaseOrderByShipToParty');
      const sIncoterms = oEditModel.getProperty('/IncotermsClassification');
      const sPaymentMethod = oEditModel.getProperty('/PaymentMethod');
      const sPaymentTerm = oEditModel.getProperty('/PaymentTerm');

      // Load selected items if they exist (for edit mode)
      if (sSoldToParty) {
        ValueHelpMixin.loadSelectedItems.call(this, 'soldToParty', [sSoldToParty]);
      }

      if (sShipToParty) {
        ValueHelpMixin.loadSelectedItems.call(this, 'shipToParty', [sShipToParty]);
      }

      if (sIncoterms) {
        ValueHelpMixin.loadSelectedItems.call(this, 'incoterms', [sIncoterms]);
      }

      if (sPaymentMethod) {
        ValueHelpMixin.loadSelectedItems.call(this, 'paymentMethod', [sPaymentMethod], { SoldTo: sSoldToParty });
      }

      if (sPaymentTerm) {
        ValueHelpMixin.loadSelectedItems.call(this, 'paymentTerm', [sPaymentTerm]);
      }

      // Initial load of master data lists for item fields
      const aLineItems = oEditModel.getProperty('/_Items') || [];
      const aMaterialValues = [];
      const aUoMValues = [];
      const aPlantValues = [];
      const aStorageLocationValues = [];

      aLineItems.forEach((oItem) => {
        const sMaterial = oItem.Product;
        if (sMaterial) {
          aMaterialValues.push(sMaterial);
        }

        const sUoM = oItem.RequestedQuantityUnit;
        if (sUoM) {
          aUoMValues.push(sUoM);
        }

        const sPlant = oItem.Plant;
        if (sPlant) {
          aPlantValues.push(sPlant);
        }

        const sStorageLocation = oItem.StorageLocation;
        if (sStorageLocation) {
          aStorageLocationValues.push(sStorageLocation);
        }
      });

      ValueHelpMixin.loadSelectedItems.call(this, 'material', aMaterialValues, { Language: 'EN' });
      ValueHelpMixin.loadSelectedItems.call(this, 'uom', aUoMValues, { Language: 'EN' });
      ValueHelpMixin.loadSelectedItems.call(this, 'plant', aPlantValues);
      ValueHelpMixin.loadSelectedItems.call(this, 'storageLocation', aStorageLocationValues);
    },

    // Line item handlers
    onLineItemSelectionChange: function(oEvent) {
      const oEditModel = this.getView().getModel('editModel');
      const oSelectedItem = oEvent.getParameter('listItem');

      if (oSelectedItem) {
        oEditModel.setProperty('/selectedLineItem', oSelectedItem.getBindingContext('editModel').getPath());
        oEditModel.setProperty('/hasSelectedLineItem', true);

        return;
      }

      oEditModel.setProperty('/selectedLineItem', null);
      oEditModel.setProperty('/hasSelectedLineItem', false);
    },

    onButtonAddLineItemPress: function() {
      const oModel = this.getView().getModel('editModel');
      const aLineItems = oModel.getProperty('/_Items') || [];

      const oNewLineItem = {
        itemNumber: (aLineItems.length + 1) * 10,
        materialID: '',
        ProductText: '',
        quantity: '',
        uom: '',
        RequestedQuantityUnitText: '',
        uomList: [],
        uomLoading: false,
        unitPrice: 0,
        totalPrice: 0,
        plant: '',
        PlantText: '',
        storageLocation: '',
        StorageLocationText: '',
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
      oModel.setProperty('/_Items', aLineItems);
      this._calculateTotals();
    },

    onButtonDeleteLineItemPress: function() {
      const oEditModel = this.getView().getModel('editModel');
      const sSelectedPath = oEditModel.getProperty('/selectedLineItem');

      if (!sSelectedPath) {
        MessageToast.show(this._getText('pleaseSelectLineItemToDeleteMsg'));

        return;
      }

      MessageBox.confirm(this._getText('confirmDeleteLineItemMsg'), {
        onClose: (oAction) => {
          if (oAction === MessageBox.Action.OK) {
            const aItems = oEditModel.getProperty('/_Items');
            const iIndex = parseInt(sSelectedPath.split('/').pop());

            aItems.splice(iIndex, 1);
            oEditModel.setProperty('/_Items', aItems);
            oEditModel.setProperty('/totalItems', aItems.length);
            oEditModel.setProperty('/selectedLineItem', null);
            oEditModel.setProperty('/hasSelectedLineItem', false);

            this._calculateTotals();
            MessageToast.show(this._getText('lineItemDeletedMsg'));
          }
        }
      });
    },

    onMaterialInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (!oContext) {
        return;
      }

      const oEditModel = this.getView().getModel('editModel');
      const sPath = oContext.getPath();

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty(`${sPath}/materialID`, '');
        oEditModel.setProperty(`${sPath}/materialIDState`, ValueState.Error);
        oEditModel.setProperty(`${sPath}/materialIDStateText`, 'Material is required');

        // Clear dependent fields
        oEditModel.setProperty(`${sPath}/requestedQuantityUnit`, '');
        oEditModel.setProperty(`${sPath}/plant`, '');
        oEditModel.setProperty(`${sPath}/storageLocation`, '');
      }

      this._validateForm();
    },

    onMaterialValueHelpRequest: function(oEvent) {
      // Store the binding context of the line item that triggered the value help
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext('editModel');

      ValueHelpMixin.handleValueHelpRequest.call(this, 'material');
    },

    onMaterialSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'material');
    },

    onMaterialDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'material');
    },

    onLineItemUomInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (oContext) {
        const oEditModel = this.getView().getModel('editModel');
        const sPath = oContext.getPath();

        if (!sValue || sValue.trim() === '') {
          oEditModel.setProperty(`${sPath}/uom`, '');
          oEditModel.setProperty(`${sPath}/uomText`, '');
          oEditModel.setProperty(`${sPath}/uomState`, ValueState.Error);
          oEditModel.setProperty(`${sPath}/uomStateText`, 'UoM is required');
        }
      }

      this._validateForm();
    },

    onUomValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext('editModel');

      // Get Material from current line item
      const oEditModel = this.getView().getModel('editModel');
      const sPath = this._currentLineItemContext.getPath();
      const sMaterial = oEditModel.getProperty(`${sPath}/Product`);

      // Pass Material as additional parameter
      const oAdditionalParams = sMaterial ? { Material: sMaterial } : {};

      ValueHelpMixin.handleValueHelpRequest.call(this, 'uom', oAdditionalParams);
    },

    onUomSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'uom');
    },

    onUomDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'uom');
    },

    onPlantValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext('editModel');

      // Get Material from current line item
      const oEditModel = this.getView().getModel('editModel');
      const sPath = this._currentLineItemContext.getPath();
      const sMaterial = oEditModel.getProperty(`${sPath}/Product`);

      // Pass Material as additional parameter
      const oAdditionalParams = sMaterial ? { Material: sMaterial } : {};

      ValueHelpMixin.handleValueHelpRequest.call(this, 'plant', oAdditionalParams);
    },

    onPlantSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'plant');
    },

    onPlantDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'plant');
    },

    onLineItemPlantInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (oContext) {
        const oEditModel = this.getView().getModel('editModel');
        const sPath = oContext.getPath();

        if (!sValue || sValue.trim() === '') {
          oEditModel.setProperty(`${sPath}/plant`, '');
          oEditModel.setProperty(`${sPath}/plantText`, '');
          oEditModel.setProperty(`${sPath}/plantState`, ValueState.Error);
          oEditModel.setProperty(`${sPath}/plantStateText`, 'Plant is required');

          // Clear dependent field
          oEditModel.setProperty(`${sPath}/storageLocation`, '');
          oEditModel.setProperty(`${sPath}/storageLocationText`, '');
        }
      }

      this._validateForm();
    },

    onStorageLocationValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext('editModel');

      // Get Plant from current line item
      const oEditModel = this.getView().getModel('editModel');
      const sPath = this._currentLineItemContext.getPath();
      const sPlant = oEditModel.getProperty(`${sPath}/Plant`);

      // Pass Plant as additional parameters
      const oAdditionalParams = {};
      if (sPlant) {
        oAdditionalParams.Plant = sPlant;
      }

      ValueHelpMixin.handleValueHelpRequest.call(this, 'storageLocation', oAdditionalParams);
    },

    onStorageLocationSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'storageLocation');
    },

    onStorageLocationDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'storageLocation');
    },

    onLineItemStorageLocationInputChange: function(oEvent) {
      const sValue = oEvent.getParameter('value');
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (oContext) {
        const oEditModel = this.getView().getModel('editModel');
        const sPath = oContext.getPath();

        if (!sValue || sValue.trim() === '') {
          oEditModel.setProperty(`${sPath}/storageLocation`, '');
          oEditModel.setProperty(`${sPath}/storageLocationText`, '');
          oEditModel.setProperty(`${sPath}/storageLocationState`, ValueState.Error);
          oEditModel.setProperty(`${sPath}/storageLocationStateText`, 'Storage Location is required');
        }
      }

      this._validateForm();
    },

    onLineItemQuantityChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (oContext) {
        const oEditModel = this.getView().getModel('editModel');
        const sPath = oContext.getPath();
        const sValue = oEvent.getParameter('value');
        const fQuantity = parseFloat(sValue);

        if (!sValue || isNaN(fQuantity) || fQuantity <= 0) {
          oEditModel.setProperty(`${sPath}/quantityState`, ValueState.Error);
          oEditModel.setProperty(`${sPath}/quantityStateText`, 'Valid quantity is required');
        } else {
          oEditModel.setProperty(`${sPath}/quantityState`, ValueState.None);
          oEditModel.setProperty(`${sPath}/quantityStateText`, '');
        }
      }

      this._calculateTotals();
      this._validateForm();
    },

    onLineItemPriceChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext('editModel');

      if (oContext) {
        const oEditModel = this.getView().getModel('editModel');
        const sPath = oContext.getPath();
        const sValue = oEvent.getParameter('value');
        const fPrice = parseFloat(sValue);

        if (!sValue || isNaN(fPrice) || fPrice < 0) {
          oEditModel.setProperty(`${sPath}/priceState`, ValueState.Error);
          oEditModel.setProperty(`${sPath}/priceStateText`, 'Valid price is required');
        } else {
          oEditModel.setProperty(`${sPath}/priceState`, ValueState.None);
          oEditModel.setProperty(`${sPath}/priceStateText`, '');
        }
      }

      this._calculateTotals();
      this._validateForm();
    },

    _calculateTotals: function() {
      const oEditModel = this.getView().getModel('editModel');
      const aItems = oEditModel.getProperty('/_Items');

      let fTotalAmount = 0;

      aItems.forEach((item, index) => {
        const fQuantity = parseFloat(item.RequestedQuantity) || 0;
        const fPrice = parseFloat(item.UnitPrice) || 0;
        const fNetAmount = fQuantity * fPrice;

        // Update NetAmount for the line item
        oEditModel.setProperty(`/_Items/${index}/NetAmount`, fNetAmount);

        fTotalAmount += fNetAmount;
      });

      oEditModel.setProperty('/TotalNetAmount', fTotalAmount);
    },

    _validateForm: function() {
      const oEditModel = this.getView().getModel('editModel');

      this._validateField(oEditModel, '/Title', '/titleState', '/titleStateText', 'Title is required');
      this._validateField(oEditModel, '/salesArea_ID', '/salesAreaState', '/salesAreaStateText', 'Sales Area is required');
      this._validateField(oEditModel, '/PurchaseOrderByCustomer', '/poNumberState', '/poNumberStateText', 'PO Number is required');
      this._validateField(oEditModel, '/SoldToParty', '/SoldToPartyState', '/SoldToPartyStateText', 'Sold-to Party is required');
      this._validateField(oEditModel, '/PurchaseOrderByShipToParty', '/PurchaseOrderByShipToPartyState', '/PurchaseOrderByShipToPartyStateText', 'Ship-to Party is required');
      this._validateField(oEditModel, '/RequestedDeliveryDate', '/requestDeliveryDateState', '/requestDeliveryDateStateText', 'Delivery date is required');
      this._validateField(oEditModel, '/IncotermsClassification', '/IncotermsClassificationState', '/IncotermsClassificationStateText', 'Incoterms is required');

      let bFormValid = [
        '/titleState',
        '/salesAreaState',
        '/poNumberState',
        '/SoldToPartyState',
        '/PurchaseOrderByShipToPartyState',
        '/requestDeliveryDateState',
        '/IncotermsClassificationState'
      ]
        .every(statePath => oEditModel.getProperty(statePath) !== ValueState.Error);
      // Validate all line items
      if (bFormValid) {
        bFormValid = this._validateAllLineItems();
      }

      oEditModel.setProperty('/formValid', bFormValid);

      return bFormValid;
    },

    _validateField: function(oModel, sFieldPath, sStatePath, sStateTextPath, sErrorMessage) {
      const sValue = oModel.getProperty(sFieldPath);
      if (!sValue || sValue.trim() === '') {
        oModel.setProperty(sStatePath, ValueState.Error);
        oModel.setProperty(sStateTextPath, sErrorMessage);

        return;
      }

      oModel.setProperty(sStatePath, ValueState.None);
      oModel.setProperty(sStateTextPath, '');
    },

    _handleHeaderFieldChange: function(oEvent, sStatePath, sStateTextPath, sErrorMessage) {
      const sValue = oEvent.getParameter('value');
      const oEditModel = this.getView().getModel('editModel');

      if (!sValue || sValue.trim() === '') {
        oEditModel.setProperty(sStatePath, ValueState.Error);
        oEditModel.setProperty(sStateTextPath, sErrorMessage);
      } else {
        oEditModel.setProperty(sStatePath, ValueState.None);
        oEditModel.setProperty(sStateTextPath, '');
      }

      this._validateForm();
    },

    _validateAllLineItems: function() {
      const oEditModel = this.getView().getModel('editModel');
      const aLineItems = oEditModel.getProperty('/_Items') || [];

      if (!aLineItems.length) {
        MessageToast.show(this._getText('atLeastOneLineItemRequiredMsg'));

        return false;
      }

      let bAllValid = true;
      aLineItems.forEach((_oItem, index) => {
        const sPath = `/_Items/${index}`;
        const oContext = { getPath: () => sPath };
        if (!this._validateLineItem(oContext)) {
          bAllValid = false;
        }
      });

      return bAllValid;
    },

    _validateLineItem: function(oContext) {
      const oEditModel = this.getView().getModel('editModel');
      const sPath = oContext.getPath();

      const aValidations = [
        { field: 'Product', stateName: 'materialID', message: 'Material is required', check: (v) => !v },
        { field: 'RequestedQuantity', stateName: 'quantity', message: 'Valid quantity is required', check: (v) => !v || isNaN(parseFloat(v)) || parseFloat(v) <= 0 },
        { field: 'RequestedQuantityUnit', stateName: 'uom', message: 'Unit of measure is required', check: (v) => !v },
        { field: 'UnitPrice', stateName: 'price', message: 'Valid price is required', check: (v) => !v || isNaN(parseFloat(v)) || parseFloat(v) <= 0 },
        { field: 'Plant', stateName: 'plant', message: 'Plant is required', check: (v) => !v },
        { field: 'StorageLocation', stateName: 'storageLocation', message: 'Storage location is required', check: (v) => !v }
      ];

      let bValid = true;
      aValidations.forEach(oVal => {
        const sValue = oEditModel.getProperty(`${sPath}/${oVal.field}`);
        const bIsInvalid = oVal.check(sValue);

        oEditModel.setProperty(`${sPath}/${oVal.stateName}State`, bIsInvalid ? ValueState.Error : ValueState.None);
        oEditModel.setProperty(`${sPath}/${oVal.stateName}StateText`, bIsInvalid ? oVal.message : '');

        if (bIsInvalid) {
          bValid = false;
        }
      });

      return bValid;
    },

    // Footer button handlers
    onButtonCancelPress: function() {
      MessageBox.confirm(this._getText('confirmCancelUnsavedChanges'), {
        onClose: (oAction) => {
          if (oAction === MessageBox.Action.OK) {
            this.onNavBack();
          }
        }
      });
    },

    onButtonSavePress: async function() {
      const oEditModel = this.getView().getModel('editModel');

      // Validate form - run full validation
      const bValid = this._validateForm();

      if (!bValid) {
        MessageBox.error(this._getText('pleaseFillRequiredFieldsMsg'));

        return;
      }

      // Compare oEditModel with _oOriginalData to check for changes
      const oEditData = oEditModel.getData();
      if (JSON.stringify(oEditData) === JSON.stringify(this._oOriginalData)) {
        MessageToast.show(this._getText('noChangesDetectedMsg'));

        return;
      }

      // Get changed fields between current data and original data
      const oChangedFields = this._getChangedFields(oEditData, this._oOriginalData);

      // Check if there are any changes to save
      if (Object.keys(oChangedFields).length === 0) {
        MessageToast.show(this._getText('noChangesDetectedMsg'));

        return;
      }

      // Prepare payload from changed fields
      const oPayload = await this._prepareUpdatePayload(oChangedFields);

      const sSalesOrderId = oEditModel.getProperty('/ID');

      this.getView().setBusy(true);

      try {
        await this._updateSalesOrder(sSalesOrderId, oPayload);

        this.getView().setBusy(false);
        MessageToast.show(this._getText('salesOrderUpdatedSuccessfullyMsg'));

        // Clear detail model to force refresh
        this.getOwnerComponent().setModel(null, 'detailModel');

        // Refresh OData model to get latest data
        const oODataModel = this.getOwnerComponent().getModel();
        oODataModel.refresh();

        // Navigate back to detail page with refresh flag
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter.navTo('so_detail', {
          salesOrderId: sSalesOrderId
        }, true); // Replace history to force refresh
      } catch (error) {
        this.getView().setBusy(false);
        MessageBox.error(this._getText('failedToUpdateSalesOrder', [error.message]));
      }
    },

    /**
     * Prepare update payload from changed fields
     * @param {object} oChangedFields - Object containing changed fields
     * @returns {Promise<object>} Payload for update API
     * @private
     */
    _prepareUpdatePayload: async function(oChangedFields) {
      const oPayload = {};

      // Sync UI properties (lowercase) to API properties (uppercase)
      // According to API schema (db/schema.cds):
      if (oChangedFields.soldToParty !== undefined) {
        oPayload.SoldToParty = oChangedFields.soldToParty;
      }
      if (oChangedFields.shipToParty !== undefined) {
        oPayload.PurchaseOrderByShipToParty = oChangedFields.shipToParty;
      }
      if (oChangedFields.incoterms !== undefined) {
        oPayload.IncotermsClassification = oChangedFields.incoterms;
      }

      // Copy remaining API fields (uppercase only - lowercase already synced above)
      const aSimpleFields = [
        'Title',
        'Description',
        'salesArea_ID',
        'SoldToParty',
        'PurchaseOrderByShipToParty',
        'PurchaseOrderByCustomer',
        'RequestedDeliveryDate',
        'IncotermsClassification',
        'PaymentMethod',
        'PaymentTerm',
        'TransactionCurrency',
        'TotalNetAmount',
      ];

      aSimpleFields.forEach(sField => {
        if (oChangedFields[sField] !== undefined) {
          oPayload[sField] = oChangedFields[sField];
        }
      });

      // Handle line items if changed
      if (oChangedFields._Items) {
        oPayload._Items = oChangedFields._Items;
      }

      // Handle files if changed - convert to base64
      if (oChangedFields.updateFile) {
        oPayload.updateFile = {};
        // Convert new files to base64
        if (oChangedFields.updateFile.added && oChangedFields.updateFile.added.length > 0) {
          const aConvertedFiles = await FileUploadMixin.convertAttachmentsToFiles(
            oChangedFields.updateFile.added,
            true
          );
          oPayload.updateFile.added = aConvertedFiles;
        }

        // Handle deleted files - send as separate property or flag
        if (oChangedFields.updateFile.deleted && oChangedFields.updateFile.deleted.length > 0) {
          oPayload.updateFile.deleted = oChangedFields.updateFile.deleted;
        }
      }

      return oPayload;
    },

    /**
     * Update Sales Order using OData v4 with CSRF token
     * @param {string} sSalesOrderId - Sales Order ID
     * @param {object} oPayload - Data to update
     * @returns {Promise} Promise that resolves when update is complete
     * @private
     */
    _updateSalesOrder: async function(sSalesOrderId, oPayload) {
      const oODataModel = this.getOwnerComponent().getModel();

      try {
        // Get service URL from OData model
        const sServiceUrl = oODataModel.getServiceUrl();
        const sUrl = `${sServiceUrl}SalesOrders(${sSalesOrderId})`;

        // Make authenticated PATCH request with CSRF token
        return await CsrfMixin.makeAuthenticatedRequest(sUrl, 'PATCH', sServiceUrl, oPayload);

      } catch (oError) {
        console.error('Error updating sales order:', oError);
        throw oError;
      }
    },

    _loadUomForMaterial: async function(sPath, sMaterialId) {
      const oEditModel = this.getView().getModel('editModel');
      const oODataModel = this.getOwnerComponent().getModel('uomOData');

      // Set loading state
      oEditModel.setProperty(`${sPath}/inputUomLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadUom(...)');
        oOperation.setParameter('Material', sMaterialId);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.uom && oResult.uom.length > 0) {
          // Auto-select first UoM
          const oFirstUom = oResult.uom[0];
          oEditModel.setProperty(`${sPath}/RequestedQuantityUnit`, oFirstUom.name);
          oEditModel.setProperty(`${sPath}/RequestedQuantityUnitText`, `${oFirstUom.name} - ${oFirstUom.description}`);
          oEditModel.setProperty(`${sPath}/uomState`, ValueState.None);
          oEditModel.setProperty(`${sPath}/uomStateText`, '');
        }
      } catch (oError) {
        MessageToast.show(this._getText('failedToLoadUomForMaterial', [oError.message]));
      } finally {
        oEditModel.setProperty(`${sPath}/inputUomLoading`, false);
      }
    },

    _loadPlantForMaterial: async function(sPath, sMaterialId) {
      const oEditModel = this.getView().getModel('editModel');
      const oODataModel = this.getOwnerComponent().getModel('plantOData');

      // Set loading state
      oEditModel.setProperty(`${sPath}/inputPlantLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadPlant(...)');
        oOperation.setParameter('Material', sMaterialId);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.plants && oResult.plants.length > 0) {
          // Auto-select first plant
          const oFirstPlant = oResult.plants[0];
          oEditModel.setProperty(`${sPath}/Plant`, oFirstPlant.name);
          oEditModel.setProperty(`${sPath}/PlantText`, `${oFirstPlant.name} - ${oFirstPlant.description}`);
          oEditModel.setProperty(`${sPath}/plantState`, ValueState.None);
          oEditModel.setProperty(`${sPath}/plantStateText`, '');

          // Auto-load storage locations for the selected plant
          this._loadStorageLocationForPlant(sPath, oFirstPlant.name);
        }
      } catch (oError) {
        MessageToast.show(this._getText('failedToLoadPlantForMaterial', [oError.message]));
      } finally {
        oEditModel.setProperty(`${sPath}/inputPlantLoading`, false);
      }
    },

    _loadStorageLocationForPlant: async function(sPath, sPlantId) {
      const oEditModel = this.getView().getModel('editModel');
      const oODataModel = this.getOwnerComponent().getModel('storageLocationOData');

      // Set loading state
      oEditModel.setProperty(`${sPath}/inputStorageLocationLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadStorageLocations(...)');
        oOperation.setParameter('Plant', sPlantId);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.storageLocations && oResult.storageLocations.length > 0) {
          // Auto-select first storage location
          const oFirstLocation = oResult.storageLocations[0];
          oEditModel.setProperty(`${sPath}/StorageLocation`, oFirstLocation.name);
          oEditModel.setProperty(`${sPath}/StorageLocationText`, `${oFirstLocation.name} - ${oFirstLocation.description}`);
          oEditModel.setProperty(`${sPath}/storageLocationState`, ValueState.None);
          oEditModel.setProperty(`${sPath}/storageLocationStateText`, '');
        }
      } catch (oError) {
        MessageToast.show(this._getText('failedToLoadStorageLocationForPlant', [oError.message]));
      } finally {
        oEditModel.setProperty(`${sPath}/inputStorageLocationLoading`, false);
      }
    },

    /**
     * Filter items to only include specified fields
     * @param {Array} aItems - Array of items to filter
     * @param {Array} aFields - Array of field names to include
     * @returns {Array} Filtered array with only specified fields plus ID
     * @private
     */
    _filterItemsByFields: function(aItems, aFields) {
      return (aItems || []).map(item => {
        const oFilteredItem = {};
        aFields.forEach(sField => {
          if (item[sField] !== undefined) {
            oFilteredItem[sField] = item[sField];
          }
        });
        // Keep ID for comparison
        if (item.ID) {
          oFilteredItem.ID = item.ID;
        }

        return oFilteredItem;
      });
    },

    /**
     * Get changed fields between current data and original data
     * @param {object} oCurrentData - Current data from editModel
     * @param {object} oOriginalData - Original data from _oOriginalData
     * @returns {object} Object containing only changed fields
     * @private
     */
    _getChangedFields: function(oCurrentData, oOriginalData) {
      const oChanges = {};

      // Compare simple fields (header fields) - API properties only (uppercase)
      const aSimpleFields = [
        'Title',
        'Description',
        'salesArea_ID',
        'SoldToParty',
        'PurchaseOrderByShipToParty',
        'PurchaseOrderByCustomer',
        'RequestedDeliveryDate',
        'IncotermsClassification',
        'PaymentMethod',
        'PaymentTerm',
        'TransactionCurrency',
        'TotalNetAmount',
      ];

      aSimpleFields.forEach(sField => {
        const currentValue = oCurrentData[sField];
        const originalValue = oOriginalData[sField];

        if (currentValue !== originalValue) {
          // Only include changed fields
          oChanges[sField] = currentValue;
        }
      });

      // Compare line items (_Items)
      const aItemFields = [
        'Product',
        'RequestedQuantity',
        'RequestedQuantityUnit',
        'UnitPrice',
        'NetAmount',
        'Plant',
        'StorageLocation'
      ];

      const aCurrentItems = this._filterItemsByFields(oCurrentData._Items, aItemFields);
      const aOriginalItems = this._filterItemsByFields(oOriginalData._Items, aItemFields);

      if (JSON.stringify(aCurrentItems) !== JSON.stringify(aOriginalItems)) {
        oChanges._Items = [];

        // Find deleted items (exist in original but not in current)
        aOriginalItems.forEach(oOriginalItem => {
          const bExists = aCurrentItems.some(oCurrentItem =>
            oCurrentItem.ID === oOriginalItem.ID
          );

          if (!bExists && oOriginalItem.ID) {
            return;
          }
        });

        // Find new items (no ID) and modified items
        aCurrentItems.forEach((oCurrentItem) => {
          if (!oCurrentItem.ID) {
            // New item without ID - only include specified fields
            const oNewItem = {};
            aItemFields.forEach(sField => {
              if (oCurrentItem[sField] !== undefined) {
                oNewItem[sField] = oCurrentItem[sField];
              }
            });
            oChanges._Items.push(oNewItem);

            return;
          }

          // Find corresponding original item
          const oOriginalItem = aOriginalItems.find(item => item.ID === oCurrentItem.ID);
          if (oOriginalItem) {
            // Check if modified

            const oItemChanges = {};
            let bHasChanges = false;

            aItemFields.forEach(sField => {
              if (oCurrentItem[sField] !== oOriginalItem[sField]) {
                oItemChanges[sField] = oCurrentItem[sField];
                bHasChanges = true;
              }
            });

            if (bHasChanges) {
              oChanges._Items.push({
                ID: oCurrentItem.ID,
                ...oItemChanges
              });
            }
          }
        });
      }

      // Compare files (_Files)
      const aCurrentFiles = oCurrentData._Files || [];
      const aOriginalFiles = oOriginalData._Files || [];

      if (JSON.stringify(aCurrentFiles) !== JSON.stringify(aOriginalFiles)) {
        oChanges.updateFile = {
          added: [],
          deleted: []
        };

        // Find deleted files (exist in original but not in current)
        aOriginalFiles.forEach(oOriginalFile => {
          const bExists = aCurrentFiles.some(oCurrentFile =>
            oCurrentFile.ID === oOriginalFile.ID ||
            oCurrentFile.fileName === oOriginalFile.fileName
          );

          if (!bExists && oOriginalFile.ID) {
            oChanges.updateFile.deleted.push({
              ID: oOriginalFile.ID,
            });
          }
        });

        // Find new files (no ID)
        aCurrentFiles.forEach(oCurrentFile => {
          if (!oCurrentFile.ID) {
            oChanges.updateFile.added.push(oCurrentFile);
          }
        });
      }

      return oChanges;
    },

    // File Upload Handlers
    onFileUploaderChange: function(oEvent) {
      // Use mixin function for file upload handling
      FileUploadMixin.handleFileUploaderChange(oEvent, {
        model: this.getView().getModel('editModel'),
        propertyPath: '/_Files',
        maxFiles: 5,
        maxSize: 50 * 1024 * 1024, // 50MB
        useSimpleFormat: true // Use simple format {fileName, file} for Edit page
      });
    },

    onDeleteAttachmentPress: function(oEvent) {
      // Use mixin function for delete attachment handling
      FileUploadMixin.handleDeleteAttachment(oEvent, {
        model: this.getView().getModel('editModel'),
        propertyPath: '/_Files',
        fileNameProperty: 'fileName',
        idProperty: 'ID'
      });
    }
  });
});
