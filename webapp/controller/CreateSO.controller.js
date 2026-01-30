sap.ui.define([
  'com/internal/oof/controller/base/SalesOrderBase.controller',
  'sap/m/MessageToast',
  'sap/m/MessageBox',
  'sap/ui/core/ValueState',
  'sap/ui/model/json/JSONModel',
  '../mixin/ValueHelpMixin',
  '../mixin/FileUploadMixin',
  '../mixin/CsrfMixin'
], (SalesOrderBase, MessageToast, MessageBox, ValueState, JSONModel, ValueHelpMixin, FileUploadMixin, CsrfMixin) => {
  'use strict';

  return SalesOrderBase.extend('com.internal.oof.controller.CreateSO', {

    onInit() {
      this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

      // Initialize form data model
      this._initializeModel();

      // Initialize value help config from mixin
      ValueHelpMixin.initValueHelpConfig.call(this);

      // Set minimum delivery date to today
      this._setMinimumDeliveryDate();

      // Initialize master data
      this._loadSalesAreas();

      // Attach route matched event to reset form when navigating back
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute('create_so').attachPatternMatched(this._onRouteMatched, this);
    },

    _onRouteMatched: function() {
      // Re-initialize value help config to ensure it's available after navigation
      ValueHelpMixin.initValueHelpConfig.call(this);

      // Reset form to initial state when navigating to this page
      this._resetFormToInitialState();

      // Set minimum delivery date to today
      this._setMinimumDeliveryDate();

      // Reload sales areas
      this._loadSalesAreas();

      // Check and set Customer role restrictions
      this._setAllowedSoldToPartyByRole();
    },

    _initializeModel: function() {
      const oInitialData = {
        // Header Information
        title: '',
        description: '',
        salesArea_ID: '',
        SoldToParty: '',
        SoldToPartyText: '',
        PurchaseOrderByShipToParty: '',
        ShipToPartyText: '',
        poNumber: '',
        requestDeliveryDate: '',
        IncotermsClassification: '',
        IncotermsText: '',
        PaymentMethod: '',
        PaymentMethodText: '',
        PaymentTerm: '',
        PaymentTermText: '',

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

        // Value Help Lists with Pagination
        soldToPartyList: [],
        soldToCurrentPage: 1,
        soldToPageSize: 20,
        soldToHasMore: true,
        soldToLoading: false,

        shipToPartyList: [],
        shipToCurrentPage: 1,
        shipToPageSize: 20,
        shipToHasMore: true,
        shipToLoading: false,

        incotermsList: [],
        incotermsCurrentPage: 1,
        incotermsPageSize: 20,
        incotermsHasMore: true,
        incotermsLoading: false,

        paymentMethodList: [],
        paymentMethodCurrentPage: 1,
        paymentMethodPageSize: 20,
        paymentMethodHasMore: true,
        paymentMethodLoading: false,

        paymentTermList: [],
        paymentTermCurrentPage: 1,
        paymentTermPageSize: 20,
        paymentTermHasMore: true,
        paymentTermLoading: false,

        materialList: [],
        materialCurrentPage: 1,
        materialPageSize: 20,
        materialHasMore: true,
        materialLoading: false,

        uomList: [],
        uomCurrentPage: 1,
        uomPageSize: 20,
        uomHasMore: true,
        uomLoading: false,

        plantList: [],
        plantCurrentPage: 1,
        plantPageSize: 20,
        plantHasMore: true,
        plantLoading: false,

        storageLocationList: [],
        storageLocationCurrentPage: 1,
        storageLocationPageSize: 20,
        storageLocationHasMore: true,
        storageLocationLoading: false,

        // Form Validation
        formValid: false,
        minDeliveryDate: new Date(),

        // Customer role restrictions
        isSoldToPartyDisabled: false,

        // Value states for validation
        titleState: ValueState.None,
        titleStateText: '',
        descriptionState: ValueState.None,
        descriptionStateText: '',
        salesAreaState: ValueState.None,
        salesAreaStateText: '',
        SoldToPartyState: ValueState.None,
        SoldToPartyStateText: '',
        PurchaseOrderByShipToPartyState: ValueState.None,
        PurchaseOrderByShipToPartyStateText: '',
        poNumberState: ValueState.None,
        poNumberStateText: '',
        requestDeliveryDateState: ValueState.None,
        requestDeliveryDateStateText: '',
        IncotermsClassificationState: ValueState.None,
        IncotermsClassificationStateText: '',
        paymentMethodState: ValueState.None,
        paymentMethodStateText: '',
        paymentTermsState: ValueState.None,
        paymentTermsStateText: ''
      };

      // Store initial data for reset functionality
      this._initialModelData = JSON.parse(JSON.stringify(oInitialData));

      const oModel = new JSONModel(oInitialData);
      this.getView().setModel(oModel, 'editModel');
      this.getView().setModel(oModel);
    },

    _setMinimumDeliveryDate: function() {
      const oToday = new Date();
      const oModel = this.getView().getModel();
      oModel.setProperty('/minDeliveryDate', oToday);
    },

    _loadSalesAreas: async function() {
      const oODataModel = this.getOwnerComponent().getModel('salesAreaOData');
      try {
        const oSalesAreaContext = oODataModel.bindList('/SalesAreas');
        await oSalesAreaContext.requestContexts();
        const aContexts = oSalesAreaContext.getContexts();
        const aSalesAreas = aContexts.map(oContext => oContext.getObject());
        const oModel = this.getView().getModel();
        oModel.setProperty('/salesAreaList', aSalesAreas || []);
      } catch (oError) {
        console.error('Error loading sales areas:', oError);
        MessageToast.show(this._getText('failedToLoadSalesAreasMsg'));
      }
    },

    _setAllowedSoldToPartyByRole: async function() {
      const oUserInfoModel = this.getOwnerComponent().getModel('userInfo');
      const oModel = this.getView().getModel();

      // Disable Sold to party input while checking role restrictions
      oModel.setProperty('/isSoldToPartyDisabled', true);

      try {
        await this.checkAndSetCustomerRestrictions(oUserInfoModel, oModel);

        // Handle single soldToPartyId case
        const aAllowedSoldToPartyIds = oModel.getProperty('/allowedSoldToPartyIds');
        if (aAllowedSoldToPartyIds && aAllowedSoldToPartyIds.length > 0) {
          await this._handleRestrictedAccess(oModel, aAllowedSoldToPartyIds);

          return;
        }

        // No restrictions, enable the field
        oModel.setProperty('/isSoldToPartyDisabled', false);
      } catch (error) {
        console.error('Error checking role restrictions:', error);
        // Enable the field in case of error
        oModel.setProperty('/isSoldToPartyDisabled', false);
      }
    },

    _handleRestrictedAccess: async function(oModel, aAllowedSoldToPartyIds) {
      oModel.setProperty('/allowedSoldToPartyIds', aAllowedSoldToPartyIds);

      if (aAllowedSoldToPartyIds.length === 1) {
        const sSingleSoldToPartyId = aAllowedSoldToPartyIds[0];

        oModel.setProperty('/SoldToParty', sSingleSoldToPartyId);
        oModel.setProperty('/isSoldToPartyDisabled', true);

        await this._loadSoldToPartyText(sSingleSoldToPartyId);
        await this._setCurrencyBasedOnSoldTo(sSingleSoldToPartyId);

        oModel.setProperty('/SoldToPartyState', ValueState.None);
        oModel.setProperty('/SoldToPartyStateText', '');

        return;
      }

      oModel.setProperty('/isSoldToPartyDisabled', false);
    },

    _loadSoldToPartyText: async function(sSoldToPartyId) {
      try {
        await ValueHelpMixin.loadSelectedItems.call(this, 'soldToParty', [sSoldToPartyId]);
      } catch (oError) {
        console.error('Error loading Sold-to Party text:', oError);
      }
    },

    onPageCreateSONavButtonPress: function() {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('overview');
    },

    navigateToSalesOrderList: function() {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo('list_so');
    },

    // Sold-to Party Value Help
    onSoldToPartyValueHelpRequest: function() {
      const bIsAdmin = this.hasRole('Admin');

      // Admin can see all sold-to parties without restriction
      if (bIsAdmin) {
        ValueHelpMixin.handleValueHelpRequest.call(this, 'soldToParty');

        return;
      }

      const oModel = this.getView().getModel();
      const aAllowedSoldToPartyIds = oModel.getProperty('/allowedSoldToPartyIds');

      // For Customer/Dealer role, show only allowed sold to parties
      if (aAllowedSoldToPartyIds && aAllowedSoldToPartyIds.length > 0) {
        ValueHelpMixin.handleValueHelpRequestWithFilteredList.call(this, 'soldToParty', aAllowedSoldToPartyIds);

        return;
      }

      // Normal flow: load all sold to parties with pagination
      ValueHelpMixin.handleValueHelpRequest.call(this, 'soldToParty');
    },

    onSoldToPartySearch: function(oEvent) {
      const oModel = this.getView().getModel();
      this.handleSoldToPartySearch(oEvent, oModel, this._valueHelpConfig, ValueHelpMixin);
    },

    onSoldToDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'soldToParty');
    },

    _setCurrencyBasedOnSoldTo: async function(sSoldToParty) {
      const oODataModel = this.getOwnerComponent().getModel('transactionCurrencyOData');
      const oModel = this.getView().getModel();

      try {
        const oOperation = oODataModel.bindContext('/loadTransactionCurrency(...)');
        oOperation.setParameter('SoldToParty', sSoldToParty);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.transCurrencies && oResult.transCurrencies.length > 0) {
          // Set the first currency as default
          const oFirstCurrency = oResult.transCurrencies[0];
          oModel.setProperty('/currency', oFirstCurrency.name);

          // Optionally store the full list for future use
          oModel.setProperty('/currencyList', oResult.transCurrencies);

          return oResult.transCurrencies;
        }

        return [];
      } catch (oError) {
        console.error('Error loading currencies:', oError);

        return [];
      }
    },

    // Ship-to Party Value Help
    onShipToPartyValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'shipToParty');
    },

    onShipToPartySearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'shipToParty');
    },

    onShipToDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'shipToParty');
    },

    onPONumberInputChange: function() {
      this._validatePONumber();
      this._validateForm();
    },

    onRequestDeliveryDatePickerChange: function() {
      this._validateRequestDeliveryDate();
      this._validateForm();
    },

    // Incoterms Value Help
    onIncotermsValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'incoterms');
    },

    onIncotermsSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'incoterms');
    },

    onIncotermsDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'incoterms');
    },

    // Payment Method Value Help
    onPaymentMethodValueHelpRequest: function() {
      const oModel = this.getView().getModel();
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

    // Payment Term Value Help
    onPaymentTermValueHelpRequest: function() {
      ValueHelpMixin.handleValueHelpRequest.call(this, 'paymentTerm');
    },

    onPaymentTermSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'paymentTerm');
    },

    onPaymentTermDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'paymentTerm');
    },

    // Line Items Management
    onButtonAddLineItemPress: function() {
      const oModel = this.getView().getModel();
      const aLineItems = oModel.getProperty('/lineItems') || [];

      const oNewLineItem = {
        itemNumber: (aLineItems.length + 1) * 10,
        Product: '',
        ProductText: '',
        materialID: '',
        materialDescription: '',
        RequestedQuantity: '',
        quantity: '',
        RequestedQuantityUnit: '',
        RequestedQuantityUnitText: '',
        uomList: [],
        uomLoading: false,
        UnitPrice: 0,
        unitPrice: 0,
        netPrice: '',
        netValue: '',
        totalPrice: 0,
        Plant: '',
        PlantText: '',
        StorageLocation: '',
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

    onButtonSimulatePricePress: async function () {
      const oModel = this.getView().getModel();
      const oData = oModel.getData();
      const oODataModel = this.getOwnerComponent().getModel();
      const aLineItems = oModel.getProperty('/lineItems');

      this._validateSalesArea();

      const salesAreaSelected = oData.salesAreaList.find((item) => item.ID === oData.salesArea_ID);

      if (!salesAreaSelected) {return;}

      const { salesOrganization, distributionChannel, division: organizationDivision } = salesAreaSelected;

      const itemSimulation = [];
      const paths = [];

      aLineItems.forEach((item, index) => {
        if (item.materialID && Number(item.quantity) && item.unitPrice) {
          paths.push(`/lineItems/${index}/`);
          itemSimulation.push({
            'Material': item.materialID,
            'RequestedQuantity': Number(item.quantity),
            'to_PricingElement': {
              'A_SalesOrderItmPrcgElmntSimlnType': [
                {
                  'ConditionRateValue': item.unitPrice
                }
              ]
            }
          });
        }
      });

      if (!itemSimulation) {return;}

      const body = {
        SoldToParty: oData.SoldToParty,
        DistributionChannel: distributionChannel,
        SalesOrganization: salesOrganization,
        OrganizationDivision: organizationDivision,
        to_Item: {
          A_SalesOrderItemSimulationType: itemSimulation
        }
      };

      const simunationDialog = this.byId('idSimunationDialog');

      simunationDialog.open();

      simunationDialog.setBusy(true);

      try {
        const oOperation = oODataModel.bindContext('/simulateSOPricing(...)');
        oOperation.setParameter('A_SalesOrderSimulationType', body);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (!oResult.success) {
          MessageToast.show(this._getText('failToToGetSimunationPrice'));

          return;
        }

        const lineItemsRep = oResult.data?.simulation?.to_Item || [];

        lineItemsRep.forEach((item, index) => {
          if (paths?.[index]) {
            const sPath = paths?.[index];

            const netPrice = Number(item.NetAmount) / Number(item.RequestedQuantity);
            oModel.setProperty(`${sPath}/netPrice`, netPrice ? netPrice : '');
            oModel.setProperty(`${sPath}/netValue`, item.NetAmount);
          }
        });
      } catch (error) {
        console.error(error);
      } finally {
        simunationDialog.setBusy(false);
      }

    },

    onClickCloseSimunationPriceDialog: function() {
      this.byId('idSimunationDialog').close();
    },

    onColumnListItemPress: function(oEvent) {
      const oModel = this.getView().getModel();
      const oSelectedItem = oEvent.getSource();
      const oContext = oSelectedItem.getBindingContext();
      const iIndex = parseInt(oContext.getPath().split('/')[2]);

      oModel.setProperty('/selectedLineItemIndex', iIndex);
    },

    onLineItemQuantityChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();

      this._calculateLineItemTotal(oContext);
      this._validateForm();
      this._calculateTotals();
    },

    onLineItemPriceChange: function(oEvent) {
      const oSource = oEvent.getSource();
      const oContext = oSource.getBindingContext();

      this._calculateLineItemTotal(oContext);
      this._validateForm();
      this._calculateTotals();
    },

    _calculateLineItemTotal: function(oContext) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();

      const fQuantity = parseFloat(oModel.getProperty(`${sPath}/quantity`)) || 0;
      const fUnitPrice = parseFloat(oModel.getProperty(`${sPath}/unitPrice`)) || 0;
      const fTotal = fQuantity * fUnitPrice;

      oModel.setProperty(`${sPath}/totalPrice`, fTotal.toFixed(2));
    },

    _loadUoMForMaterial: async function(oContext, sMaterialID) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();
      const oODataModel = this.getOwnerComponent().getModel('uomOData');

      // Set loading state - disable UoM field
      oModel.setProperty(`${sPath}/uomLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadUom(...)');
        oOperation.setParameter('Material', sMaterialID);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.uoms && oResult.uoms.length > 0) {
          // Set entire UoM list to line item
          oModel.setProperty(`${sPath}/uomList`, oResult.uoms);

          // Auto-select first UoM
          const oUomData = oResult.uoms[0];

          // Set selected UoM with name and text
          oModel.setProperty(`${sPath}/RequestedQuantityUnit`, oUomData.name);
          oModel.setProperty(`${sPath}/RequestedQuantityUnitText`, `${oUomData.name} - ${oUomData.description}`);

          // Clear validation state
          oModel.setProperty(`${sPath}/uomState`, ValueState.None);
          oModel.setProperty(`${sPath}/uomStateText`, '');
        } else {
          // Fallback to default
          const aDefaultUom = [];
          oModel.setProperty(`${sPath}/uomList`, aDefaultUom);
        }

        // Clear loading state - enable UoM field
        oModel.setProperty(`${sPath}/uomLoading`, false);
      } catch (oError) {
        console.error('Error loading UoM:', oError);

        // Fallback to default
        const aDefaultUom = [];
        oModel.setProperty(`${sPath}/uomList`, aDefaultUom);

        // Clear loading state - enable UoM field
        oModel.setProperty(`${sPath}/uomLoading`, false);

        MessageToast.show('Failed to load UoM, using default value');
      }
    },

    _loadPlantForMaterial: async function(oContext, sMaterialID) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();
      const oODataModel = this.getOwnerComponent().getModel('plantOData');

      // Set loading state
      oModel.setProperty(`${sPath}/plantLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadPlant(...)');
        oOperation.setParameter('Material', sMaterialID);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.plants && oResult.plants.length > 0) {
          // Set plants list to line item
          oModel.setProperty(`${sPath}/plantsList`, oResult.plants);

          // Auto-select first plant
          const oFirstPlant = oResult.plants[0];
          oModel.setProperty(`${sPath}/Plant`, oFirstPlant.name);
          oModel.setProperty(`${sPath}/PlantText`, `${oFirstPlant.name} - ${oFirstPlant.description}`);

          // Clear validation state
          oModel.setProperty(`${sPath}/plantState`, ValueState.None);
          oModel.setProperty(`${sPath}/plantStateText`, '');

          // Load storage locations for the first plant
          await this._loadStorageLocationsForPlant(oContext, oFirstPlant.name);

        } else {
          // Fallback to empty
          oModel.setProperty(`${sPath}/plantsList`, []);
        }

        // Clear loading state
        oModel.setProperty(`${sPath}/plantLoading`, false);
      } catch (oError) {
        console.error('Error loading plants:', oError);

        // Fallback to empty
        oModel.setProperty(`${sPath}/plantsList`, []);

        // Clear loading state
        oModel.setProperty(`${sPath}/plantLoading`, false);

        MessageToast.show('Failed to load plants');
      }
    },

    _loadStorageLocationsForPlant: async function(oContext, sPlantCode) {
      const oModel = this.getView().getModel();
      const sPath = oContext.getPath();
      const oODataModel = this.getOwnerComponent().getModel('storageLocationOData');

      // Set loading state
      oModel.setProperty(`${sPath}/storageLocationLoading`, true);

      try {
        const oOperation = oODataModel.bindContext('/loadStorageLocations(...)');
        oOperation.setParameter('Plant', sPlantCode);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        if (oResult && oResult.storageLocations && oResult.storageLocations.length) {
          // Set storage locations list to line item
          oModel.setProperty(`${sPath}/storageLocations`, oResult.storageLocations);

          // Auto-select first storage location
          const oFirstLocation = oResult.storageLocations[0];
          oModel.setProperty(`${sPath}/StorageLocation`, oFirstLocation.name);
          oModel.setProperty(`${sPath}/StorageLocationText`, `${oFirstLocation.name} - ${oFirstLocation.description}`);

          // Clear validation state
          oModel.setProperty(`${sPath}/storageLocationState`, ValueState.None);
          oModel.setProperty(`${sPath}/storageLocationStateText`, '');
        } else {
          // Fallback to empty
          oModel.setProperty(`${sPath}/storageLocations`, []);
        }

        // Clear loading state
        oModel.setProperty(`${sPath}/storageLocationLoading`, false);
      } catch (oError) {
        console.error('Error loading storage locations:', oError);

        // Fallback to empty
        oModel.setProperty(`${sPath}/storageLocations`, []);

        // Clear loading state
        oModel.setProperty(`${sPath}/storageLocationLoading`, false);

        MessageToast.show('Failed to load storage locations');
      }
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

    // Material Value Help for Line Items
    onMaterialValueHelpRequest: function(oEvent) {
      this._currentLineItemContext = oEvent.getSource().getBindingContext();
      ValueHelpMixin.handleValueHelpRequest.call(this, 'material', { Language: 'EN' });
    },

    onMaterialSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'material');
    },

    onMaterialDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'material');
    },

    // UoM Value Help for Line Items
    onUomValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext();

      const oModel = this.getView().getModel();
      const sPath = this._currentLineItemContext.getPath();
      const sMaterial = oModel.getProperty(`${sPath}/materialID`);

      if (!sMaterial) {
        MessageToast.show(this._getText('selectMaterialFirstMsg'));

        return;
      }

      ValueHelpMixin.handleValueHelpRequest.call(this, 'uom', { Material: sMaterial, Language: 'EN' });
    },

    onUomDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'uom');
    },

    // Plant Value Help for Line Items
    onPlantValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext();

      const oModel = this.getView().getModel();
      const sPath = this._currentLineItemContext.getPath();
      const sMaterial = oModel.getProperty(`${sPath}/materialID`);

      if (!sMaterial) {
        MessageToast.show('Please select a material first');

        return;
      }

      ValueHelpMixin.handleValueHelpRequest.call(this, 'plant', { Material: sMaterial });
    },

    onPlantSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'plant');
    },

    _onPlantDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'plant');
    },

    // Storage Location Value Help for Line Items
    onStorageLocationValueHelpRequest: function(oEvent) {
      const oSource = oEvent.getSource();
      this._currentLineItemContext = oSource.getBindingContext();

      const oModel = this.getView().getModel();
      const sPath = this._currentLineItemContext.getPath();
      const sPlant = oModel.getProperty(`${sPath}/Plant`);

      if (!sPlant) {
        MessageToast.show('Please select a plant first');

        return;
      }

      ValueHelpMixin.handleValueHelpRequest.call(this, 'storageLocation', { Plant: sPlant });
    },

    onStorageLocationSearch: function(oEvent) {
      ValueHelpMixin.handleValueHelpSearch.call(this, oEvent, 'storageLocation');
    },

    onStorageLocationDialogUpdateFinished: function(oEvent) {
      ValueHelpMixin.handleDialogUpdateFinished.call(this, oEvent, 'storageLocation');
    },

    // Generic Value Help handlers for line items
    onValueHelpOkPress: function(oEvent) {
      const oDialog = oEvent.getSource();
      const sConfigKey = oDialog.data('configKey');

      if (['material', 'uom', 'plant', 'storageLocation'].includes(sConfigKey)) {
        const oSelectedItem = oEvent.getParameter('selectedItems')?.[0];
        if (oSelectedItem && this._currentLineItemContext) {
          const oConfig = this._valueHelpConfig[sConfigKey];
          const oContext = oSelectedItem.getBindingContext(oConfig.modelName);
          const oData = oContext.getObject();
          const oModel = this.getView().getModel();
          const sPath = this._currentLineItemContext.getPath();

          // Set value and text
          oModel.setProperty(`${sPath}/${oConfig.valueProperty}`, oData.name);
          oModel.setProperty(`${sPath}/${oConfig.textProperty}`, `${oData.name} - ${oData.description}`);
          oModel.setProperty(`${sPath}/${oConfig.stateProperty}`, ValueState.None);
          oModel.setProperty(`${sPath}/${oConfig.stateTextProperty}`, '');

          // Load dependent data for material selection
          if (sConfigKey === 'material') {
            oModel.setProperty(`${sPath}/materialID`, oData.name);
            oModel.setProperty(`${sPath}/materialDescription`, oData.description);
            this._loadUoMForMaterial(this._currentLineItemContext, oData.name);
            this._loadPlantForMaterial(this._currentLineItemContext, oData.name);
          } else if (sConfigKey === 'plant') {
            this._loadStorageLocationsForPlant(this._currentLineItemContext, oData.name);
          }

          this._currentLineItemContext = null;
          this._validateForm();
        }

        this[this._valueHelpConfig[sConfigKey].searchKeywordRef] = null;

        return;
      }

      if (sConfigKey) {
        ValueHelpMixin.handleValueHelpConfirm.call(this, oEvent, sConfigKey, false);

        if (sConfigKey === 'soldToParty') {
          this._setCurrencyBasedOnSoldTo(
            this.getView().getModel().getProperty('/SoldToParty')
          );
        }
      }
    },

    onValueHelpCancelPress: function(oEvent) {
      const oDialog = oEvent.getSource();
      const sConfigKey = oDialog.data('configKey');

      if (sConfigKey) {
        ValueHelpMixin.handleValueHelpCancel.call(this, sConfigKey);
      }

      this._currentLineItemContext = null;
    },

    /**
     * Generic field validation helper
     * @param {string} sFieldPath - Path to the field value in model
     * @param {string} sStatePath - Path to the state property in model
     * @param {string} sStateTextPath - Path to the state text property in model
     * @param {function|Array} vValidators - Validator function or array of validators
     *   Each validator should return {valid: boolean, message: string}
     * @returns {boolean} - True if valid, false otherwise
     */
    _validateField: function(sFieldPath, sStatePath, sStateTextPath, vValidators) {
      const oModel = this.getView().getModel();
      const vValue = oModel.getProperty(sFieldPath);

      const aValidators = Array.isArray(vValidators) ? vValidators : [vValidators];

      for (const fnValidator of aValidators) {
        const oResult = fnValidator(vValue);
        if (!oResult.valid) {
          oModel.setProperty(sStatePath, ValueState.Error);
          oModel.setProperty(sStateTextPath, oResult.message);

          return false;
        }
      }

      oModel.setProperty(sStatePath, ValueState.None);
      oModel.setProperty(sStateTextPath, '');

      return true;
    },

    _validateForm: function() {
      const bTitleValid = this._validateTitle();
      const bSalesAreaValid = this._validateSalesArea();
      const bSoldToValid = this._validateSoldTo();
      const bShipToValid = this._validateShipTo();
      const bPONumberValid = this._validatePONumber();
      const bRequestDeliveryDateValid = this._validateRequestDeliveryDate();
      const bIncotermsValid = this._validateIncoterms();
      const bPaymentMethodValid = this._validatePaymentMethod();
      const bPaymentTermValid = this._validatePaymentTerm();
      const bLineItemsValid = this._validateAllLineItems();

      const bFormValid = bTitleValid
        && bSalesAreaValid
        && bSoldToValid
        && bShipToValid
        && bPONumberValid
        && bRequestDeliveryDateValid
        && bIncotermsValid
        && bPaymentMethodValid
        && bPaymentTermValid
        && bLineItemsValid;

      const oModel = this.getView().getModel();
      oModel.setProperty('/formValid', bFormValid);

      return bFormValid;
    },

    _validateTitle: function() {
      return this._validateField('/title', '/titleState', '/titleStateText',
        (value) => ({
          valid: !!value,
          message: 'Title is required'
        })
      );
    },

    _validateSalesArea: function() {
      return this._validateField('/salesArea_ID', '/salesAreaState', '/salesAreaStateText',
        (value) => ({
          valid: !!value,
          message: 'Sales Area is required'
        })
      );
    },

    _validateSoldTo: function() {
      return this._validateField('/SoldToParty', '/SoldToPartyState', '/SoldToPartyStateText',
        (value) => ({
          valid: !!value,
          message: 'Sold-to Party is required'
        })
      );
    },

    _validateShipTo: function() {
      return this._validateField('/PurchaseOrderByShipToParty', '/PurchaseOrderByShipToPartyState', '/PurchaseOrderByShipToPartyStateText',
        (value) => ({
          valid: !!value,
          message: 'Ship-to Party is required'
        })
      );
    },

    _validatePONumber: function() {
      return this._validateField('/poNumber', '/poNumberState', '/poNumberStateText', [
        (value) => ({
          valid: !!value,
          message: 'PO Number is required'
        }),
        (value) => ({
          valid: value.length >= 3,
          message: 'PO Number must be at least 3 characters'
        })
      ]);
    },

    _validateRequestDeliveryDate: function() {
      return this._validateField('/requestDeliveryDate', '/requestDeliveryDateState', '/requestDeliveryDateStateText', [
        (value) => ({
          valid: !!value,
          message: 'Request delivery date is required'
        }),
        (value) => {
          const oDeliveryDate = new Date(value);
          const oToday = new Date();
          oToday.setHours(0, 0, 0, 0);

          return {
            valid: oDeliveryDate >= oToday,
            message: 'Delivery date cannot be in the past'
          };
        }
      ]);
    },

    _validateIncoterms: function() {
      return this._validateField('/IncotermsClassification', '/IncotermsClassificationState', '/IncotermsClassificationStateText',
        (value) => ({
          valid: !!value,
          message: 'Incoterms is required'
        })
      );
    },

    _validatePaymentMethod: function() {
      return this._validateField('/PaymentMethod', '/paymentMethodState', '/paymentMethodStateText',
        (value) => ({
          valid: !!value,
          message: 'Payment Method is required'
        })
      );
    },

    _validatePaymentTerm: function() {
      return this._validateField('/PaymentTerm', '/paymentTermsState', '/paymentTermsStateText',
        (value) => ({
          valid: !!value,
          message: 'Payment Term is required'
        })
      );
    },

    _validateAllLineItems: function() {
      const oModel = this.getView().getModel();
      const aLineItems = oModel.getProperty('/lineItems') || [];

      if (!aLineItems.length) {
        MessageToast.show('At least one line item is required');

        return false;
      }

      let bAllValid = true;
      aLineItems.forEach((_oItem, index) => {
        const sPath = `/lineItems/${ index}`;
        const oContext = { getPath: () => sPath };
        if (!this._validateLineItem(oContext)) {
          bAllValid = false;
        }
      });

      return bAllValid;
    },

    _validateLineItem: function(oContext) {
      const sPath = oContext.getPath();

      // Define line item field validators
      const aFieldValidators = [
        {
          path: `${sPath}/materialID`,
          statePath: `${sPath}/materialIDState`,
          stateTextPath: `${sPath}/materialIDStateText`,
          validator: (value) => ({
            valid: !!value,
            message: 'Material is required'
          })
        },
        {
          path: `${sPath}/quantity`,
          statePath: `${sPath}/quantityState`,
          stateTextPath: `${sPath}/quantityStateText`,
          validator: (value) => {
            const fQuantity = parseFloat(value);

            return {
              valid: value && !isNaN(fQuantity) && fQuantity > 0,
              message: 'Valid quantity is required'
            };
          }
        },
        {
          path: `${sPath}/RequestedQuantityUnit`,
          statePath: `${sPath}/uomState`,
          stateTextPath: `${sPath}/uomStateText`,
          validator: (value) => ({
            valid: !!value,
            message: 'Unit of measure is required'
          })
        },
        {
          path: `${sPath}/Plant`,
          statePath: `${sPath}/plantState`,
          stateTextPath: `${sPath}/plantStateText`,
          validator: (value) => ({
            valid: !!value,
            message: 'Plant is required'
          })
        },
        {
          path: `${sPath}/StorageLocation`,
          statePath: `${sPath}/storageLocationState`,
          stateTextPath: `${sPath}/storageLocationStateText`,
          validator: (value) => ({
            valid: !!value,
            message: 'Storage location is required'
          })
        }
      ];

      let bValid = true;
      aFieldValidators.forEach(oFieldValidator => {
        if (!this._validateField(
          oFieldValidator.path,
          oFieldValidator.statePath,
          oFieldValidator.stateTextPath,
          oFieldValidator.validator
        )) {
          bValid = false;
        }
      });

      return bValid;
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

    onButtonSavePress: async function() {
      if (!this._validateForm()) {
        MessageToast.show('Please correct all validation errors before saving');

        return;
      }

      // Show loading
      this.getView().setBusyIndicatorDelay(0);
      this.getView().setBusy(true);

      try {
        await this._saveSalesOrder();
      } catch (error) {
        // Parse error message
        let sErrorMessage = 'Failed to save Sales Order';
        if (error.message) {
          sErrorMessage = error.message;
        }

        console.error('Displaying error message:', sErrorMessage);

        MessageBox.error(sErrorMessage);
      } finally {
        // Always hide loading indicator
        this.getView().setBusy(false);
      }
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
        SoldToParty: oData.SoldToParty,
        PurchaseOrderByShipToParty: oData.PurchaseOrderByShipToParty,
        PurchaseOrderByCustomer: oData.poNumber,
        RequestedDeliveryDate: oData.requestDeliveryDate,
        IncotermsClassification: oData.IncotermsClassification,
        PaymentMethod: oData.PaymentMethod,
        PaymentTerm: oData.PaymentTerm,
        TransactionCurrency: oData.currency,
        TotalNetAmount: oData.netAmount,
        salesArea_ID: oData.salesArea_ID,
        // Line Items
        _Items: oData.lineItems.map(item => ({
          Product: item.materialID,
          RequestedQuantity: item.quantity,
          RequestedQuantityUnit: item.RequestedQuantityUnit,
          UnitPrice: item.unitPrice,
          Plant: item.Plant,
          StorageLocation: item.StorageLocation,
          NetAmount: item.totalPrice,
        })),
        // Files
        _Files: aFiles
      };

      // Show loading
      MessageToast.show(this._getText('creatingSalesOrder'));

      try {
        // Get base URL from OData model
        const oODataModel = this.getOwnerComponent().getModel();
        const sServiceUrl = oODataModel.getServiceUrl();
        const sPostUrl = `${sServiceUrl}SalesOrders`;

        // Make authenticated POST request with CSRF token
        const responseData = await CsrfMixin.makeAuthenticatedRequest(sPostUrl, 'POST', sServiceUrl, oSalesOrderData);

        // If not submitting (Save only), show success and navigate
        if (!bSubmit) {
          // Reset form
          this._resetFormToInitialState();
          // Navigate back to Sales Order list
          this.navigateToSalesOrderList();
        }

        return responseData;
      } catch (oError) {
        console.error('Error creating sales order:', oError);

        // Parse error message
        let sErrorMessage = 'Failed to create Sales Order';

        // Error message from CsrfMixin or server
        if (oError.message) {
          sErrorMessage = oError.message;
        }

        throw new Error(sErrorMessage);
      }
    },

    onButtonSubmitPress: async function() {
      if (!this._validateForm()) {
        MessageToast.show(this._getText('pleaseCorrectValidationErrors'));

        return;
      }

      // Show loading
      this.getView().setBusyIndicatorDelay(0);
      this.getView().setBusy(true);

      try {
        // Step 1: Save sales order first
        const oSavedSalesOrder = await this._saveSalesOrder(true);

        if (!oSavedSalesOrder || !oSavedSalesOrder.ID) {
          throw new Error('Failed to create sales order');
        }

        // Step 2: Submit sales order after save successful
        await this._submitSalesOrder(oSavedSalesOrder);

        // Navigate back to list
        this.navigateToSalesOrderList();

      } catch (error) {
        // Parse error message
        let sErrorMessage = 'Failed to submit sales order';
        if (error.message) {
          sErrorMessage = error.message;
        }

        MessageBox.error(sErrorMessage);
      } finally {
        // Always hide loading indicator
        this.getView().setBusy(false);
      }
    },

    _submitSalesOrder: async function(oSalesOrder) {
      const oODataModel = this.getOwnerComponent().getModel();

      try {
        const oOperation = oODataModel.bindContext('/sendToApproval(...)');
        oOperation.setParameter('order_ids', [oSalesOrder.ID]);

        await oOperation.execute();

        const oResult = oOperation.getBoundContext().getObject();

        // Handle success response
        if (oResult.success) {
          MessageBox.success(this._getText('successfullySubmittedForApproval'));
          // Reset form and navigate
          this._resetFormToInitialState();
          this.navigateToSalesOrderList();

          return oResult;
        }

        // Unexpected response format
        MessageBox.warning(`Unexpected response from server: ${JSON.stringify(oResult)}`);

        return oResult;

      } catch (oError) {
        console.error('Error submitting sales order:', oError);

        // Parse error response
        let sErrorMessage = 'Failed to submit sales order';
        let aErrorDetails = [];

        // Check if error has details (OData V4 error format)
        if (oError.error && oError.error.details && Array.isArray(oError.error.details)) {
          sErrorMessage = 'Multiple errors occurred while submitting sales order:';
          aErrorDetails = oError.error.details.map(detail => detail.message);
          this._showMultipleErrorsDialog(sErrorMessage, aErrorDetails);
          throw oError;
        }

        // Single error scenario
        if (oError.error && oError.error.message) {
          sErrorMessage = oError.error.message;
        } else if (oError.message) {
          sErrorMessage = oError.message;
        }

        MessageBox.error(`Failed to submit sales order: ${sErrorMessage}`);
        throw oError;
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

    _resetFormToInitialState: function() {
      const oModel = this.getView().getModel();

      // Deep clone the initial data to avoid reference issues
      const oResetData = JSON.parse(JSON.stringify(this._initialModelData));

      // Update minDeliveryDate to current date
      oResetData.minDeliveryDate = new Date();

      // Reset model with initial data
      oModel.setData(oResetData);
    },

    onTitleInputChange: function() {
      this._validateForm();
    },

    onSalesAreaChange: function() {
      this._validateForm();
    },

    onFileUploaderChange: function(oEvent) {
      // Use mixin function for file upload handling
      FileUploadMixin.handleFileUploaderChange(oEvent, {
        model: this.getView().getModel(),
        propertyPath: '/attachedFiles',
        maxFiles: 5,
        maxSize: 50 * 1024 * 1024, // 50MB
        useSimpleFormat: false // Use detailed format with fileSize, fileType, etc.
      });
    },

    onDeleteAttachmentPress: function(oEvent) {
      // Use mixin function for delete attachment handling
      FileUploadMixin.handleDeleteAttachment(oEvent, {
        model: this.getView().getModel(),
        propertyPath: '/attachedFiles',
        fileNameProperty: 'fileName',
        idProperty: 'id'
      });
    },

    _convertAttachmentsToFiles: async function(attachments) {
      // Use mixin function for converting attachments
      return await FileUploadMixin.convertAttachmentsToFiles(attachments, true);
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

