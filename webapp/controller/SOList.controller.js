// filepath: webapp/controller/SOList.controller.js
sap.ui.define(
  [
    'com/internal/oof/controller/base/SalesOrderBase.controller',
    'sap/ui/model/Filter',
    'sap/ui/model/FilterOperator',
    'sap/ui/model/json/JSONModel',
    'sap/m/MessageToast',
    'sap/m/MessageBox'
  ],
  function (SalesOrderBase, Filter, FilterOperator, JSONModel, MessageToast, MessageBox,
  ) {
    'use strict';

    return SalesOrderBase.extend('com.internal.oof.controller.SOList', {
      onInit: function () {
        const oComponent = this.getOwnerComponent();
        const oModel = oComponent.getModel();
        this.getView().setModel(oModel);

        // Initialize data filters
        this._initDataFilters();

        // Subscribe to detail events
        const oEventBus = sap.ui.getCore().getEventBus();
        oEventBus.subscribe('SODetail', 'close', this.onDetailClose, this);
        oEventBus.subscribe('SODetail', 'delete', this.onDetailDelete, this);
      },

      _initDataFilters: function () {
        // Initialize pagination variables for Sold-to Party
        this._iSoldToCurrentPage = 1;
        this._iSoldToPageSize = 15;
        this._sSoldToSearchTerm = '';
        this._bSoldToHasMore = true;
        this._aSoldToPartyData = [];

        // Load Sold-to Party data
        this._loadSoldToPartyData();

        // Initialize pagination variables for Ship-to Party
        this._iShipToCurrentPage = 1;
        this._iShipToPageSize = 15;
        this._sShipToSearchTerm = '';
        this._bShipToHasMore = true;
        this._aShipToPartyData = [];

        this._loadShipToPartyData();

        // Initialize pagination variables for SO Value Help
        // ID
        this._iIDVHCurrentPage = 1;
        this._iIDVHPageSize = 15;
        this._sIDVHSearchTerm = '';
        this._bIDVHHasMore = true;
        this._aIDVHData = [];
        // SalesOrder
        this._iSOVHCurrentPage = 1;
        this._iSOVHPageSize = 15;
        this._sSOVHSearchTerm = '';
        this._bSOVHHasMore = true;
        this._aSOVHData = [];
        // PurchaseOrderByCustomer
        this._iPOVHCurrentPage = 1;
        this._iPOVHPageSize = 15;
        this._sPOVHSearchTerm = '';
        this._bPOVHHasMore = true;
        this._aPOVHData = [];

        // Load SO Value Help data
        this._loadSOValueHelpData('ID');
        this._loadSOValueHelpData('SalesOrder');
        this._loadSOValueHelpData('PurchaseOrderByCustomer');
      },

      _loadSoldToPartyData: function (bLoadMore) {
        let sUrl = `https://64f04010trial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/sold-to-party/loadSoldToParty?CurrentPage=${this._iSoldToCurrentPage}&PageSize=${this._iSoldToPageSize}`;
        if (this._sSoldToSearchTerm) {
          sUrl += `&SoldTo='${encodeURIComponent(this._sSoldToSearchTerm)}'`;
        }

        // Set loading state
        this._bSoldToLoading = true;
        if (this._oValueHelpDialog) {
          this._oValueHelpDialog.setBusy(true);
        }

        fetch(sUrl)
          .then(response => response.json())
          .then(data => {
            if (data.soldToParty && data.soldToParty.length) {
              // Append new data to existing array
              this._aSoldToPartyData = this._aSoldToPartyData.concat(data.soldToParty);

              // Check if there's more data
              this._bSoldToHasMore = data.soldToParty.length === this._iSoldToPageSize;

              // Update model
              let oSoldToModel = this.getView().getModel('soldToParty');
              if (!oSoldToModel) {
                oSoldToModel = new JSONModel();
                this.getView().setModel(oSoldToModel, 'soldToParty');
              }
              oSoldToModel.setData(this._aSoldToPartyData);

              return;
            }

            this._bSoldToHasMore = false;
          })
          .catch(_error => {
            if (!bLoadMore) {
              MessageToast.show('Error loading Sold-to Party data');
            }
          })
          .finally(() => {
            // Clear loading state
            this._bSoldToLoading = false;
            if (this._oValueHelpDialog) {
              this._oValueHelpDialog.setBusy(false);
            }
          });
      },

      _loadMoreSoldToParty: function() {
        // Prevent multiple simultaneous requests
        if (this._bSoldToHasMore && !this._bSoldToLoading) {
          this._iSoldToCurrentPage++;
          this._loadSoldToPartyData(true);
        }
      },

      _loadShipToPartyData: function (bLoadMore) {
        let sUrl = `https://64f04010trial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/ship-to-party/loadShipToParty?CurrentPage=${this._iShipToCurrentPage}&PageSize=${this._iShipToPageSize}`;
        if (this._sShipToSearchTerm) {
          sUrl += `&ShipTo='${encodeURIComponent(this._sShipToSearchTerm)}'`;
        }

        // Set loading state
        this._bShipToLoading = true;
        if (this._oShipToValueHelpDialog) {
          this._oShipToValueHelpDialog.setBusy(true);
        }

        fetch(sUrl)
          .then(response => response.json())
          .then(data => {
            if (data.shipToParty && data.shipToParty.length) {
              // Append new data to existing array
              this._aShipToPartyData = this._aShipToPartyData.concat(data.shipToParty);

              // Check if there's more data
              this._bShipToHasMore = data.shipToParty.length === this._iShipToPageSize;

              // Update model
              let oShipToModel = this.getView().getModel('shipToParty');
              if (!oShipToModel) {
                oShipToModel = new JSONModel();
                this.getView().setModel(oShipToModel, 'shipToParty');
              }
              oShipToModel.setData(this._aShipToPartyData);
            } else {
              this._bShipToHasMore = false;
            }
          })
          .catch(_error => {
            if (!bLoadMore) {
              MessageToast.show('Error loading Ship-to Party data');
            }
          })
          .finally(() => {
            this._bShipToLoading = false;
            if (this._oShipToValueHelpDialog) {
              this._oShipToValueHelpDialog.setBusy(false);
            }
          });
      },

      _loadMoreShipToParty: function() {
        if (this._bShipToHasMore && !this._bShipToLoading) {
          this._iShipToCurrentPage++;
          this._loadShipToPartyData(true);
        }
      },

      _loadSOValueHelpData: function (sField, bLoadMore) {
        let iCurrentPage = 1;
        let iPageSize = 15;
        let sSearchTerm = '';
        let sResultKey = '';
        let sHasMoreKey = '';
        let sDataKey = '';
        let sModelName = '';

        // Determine pagination and search term based on field
        switch (sField) {
        case 'ID':
          iCurrentPage = this._iIDVHCurrentPage;
          iPageSize = this._iIDVHPageSize;
          sSearchTerm = this._sIDVHSearchTerm;
          sResultKey = 'list_ID';
          sHasMoreKey = '_bIDVHHasMore';
          sDataKey = '_aIDVHData';
          sModelName = 'idValueHelp';

          break;
        case 'SalesOrder':
          iCurrentPage = this._iSOVHCurrentPage;
          iPageSize = this._iSOVHPageSize;
          sSearchTerm = this._sSOVHSearchTerm;
          sResultKey = 'list_SalesOrder';
          sHasMoreKey = '_bSOVHHasMore';
          sDataKey = '_aSOVHData';
          sModelName = 'soValueHelp';

          break;
        case 'PurchaseOrderByCustomer':
          iCurrentPage = this._iPOVHCurrentPage;
          iPageSize = this._iPOVHPageSize;
          sSearchTerm = this._sPOVHSearchTerm;
          sResultKey = 'list_PurchaseOrderByCustomer';
          sHasMoreKey = '_bPOVHHasMore';
          sDataKey = '_aPOVHData';
          sModelName = 'poValueHelp';

          break;
        }

        let sUrl = `https://64f04010trial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/getSOValueHelp?Field=${sField}&CurrentPage=${iCurrentPage}&PageSize=${iPageSize}`;
        if (sSearchTerm) {
          sUrl += `&Value='${encodeURIComponent(sSearchTerm)}'`;
        }

        // Set loading state
        this._bSOValueHelpLoading = true;
        if (this._oSOValueHelpDialog) {
          this._oSOValueHelpDialog.setBusy(true);
        }
        fetch(sUrl)
          .then(response => response.json())
          .then(data => {
            if (data[sResultKey] && data[sResultKey].length) {
              // Append new data to existing array
              this[sDataKey] = this[sDataKey].concat(data[sResultKey]);
              // Check if there's more data
              this[sHasMoreKey] = data[sResultKey].length === iPageSize;
              // Update model
              let oSOModel = this.getView().getModel(sModelName);
              if (!oSOModel) {
                oSOModel = new JSONModel();
                this.getView().setModel(oSOModel, sModelName);
              }
              oSOModel.setData(this[sDataKey]);

              return;
            }
            this[sHasMoreKey] = false;
          })
          .catch(_error => {
            if (!bLoadMore) {
              MessageToast.show('Error loading Sales Order Value Help data');
            }
          })
          .finally(() => {
            // Clear loading state
            this._bSOValueHelpLoading = false;
            if (this._oSOValueHelpDialog) {
              this._oSOValueHelpDialog.setBusy(false);
            }
          });
      },

      _loadMoreValueHelpData: function(sField) {
        let sHasMoreKey = '';
        let sCurrentPageKey = '';
        switch (sField) {
        case 'ID':
          sHasMoreKey = '_bIDVHHasMore';
          sCurrentPageKey = '_iIDVHCurrentPage';
          break;
        case 'SalesOrder':
          sHasMoreKey = '_bSOVHHasMore';
          sCurrentPageKey = '_iSOVHCurrentPage';
          break;
        case 'PurchaseOrderByCustomer':
          sHasMoreKey = '_bPOVHHasMore';
          sCurrentPageKey = '_iPOVHCurrentPage';
          break;
        }

        if (this[sHasMoreKey] && !this._bSOValueHelpLoading) {
          this[sCurrentPageKey]++;
          this._loadSOValueHelpData(sField, true);
        }
      },

      onItemPress: function (oEvent) {
        const oItem = oEvent.getSource();
        const oContext = oItem.getBindingContext();
        const sSalesOrderId = oContext.getProperty('ID');

        // Get detail controller and load data
        const oDetailView = this.byId('detailView');
        const oDetailController = oDetailView.getController();

        oDetailController.loadDetail(sSalesOrderId);
        this._showDetailPanel();
      },

      _showDetailPanel: function () {
        const oDetailView = this.byId('detailView');
        const oDetailController = oDetailView.getController();
        const oSplitter = this.byId('mainSplitter');
        const aContentAreas = oSplitter.getContentAreas();

        // Adjust layout
        setTimeout(() => {
          aContentAreas[0].getLayoutData().setSize('70%');
          aContentAreas[1].getLayoutData().setSize('30%');

          // Show detail panel
          oDetailController.showPanel();
        }, 50);
      },

      onCloseDetailPress: function () {
        this._hideDetailPanel();
      },

      onDetailClose: function() {
        this._hideDetailPanel();
      },

      onDetailDelete: function(sChannel, sEventId, oData) {
        this._deleteSalesOrderById(oData.id);
      },

      _hideDetailPanel: function () {
        const oDetailView = this.byId('detailView');
        const oDetailController = oDetailView.getController();
        const oSplitter = this.byId('mainSplitter');
        const aContentAreas = oSplitter.getContentAreas();

        // Hide detail panel
        oDetailController.hidePanel();

        // Reset layout after animation
        setTimeout(() => {
          aContentAreas[0].getLayoutData().setSize('100%');
          aContentAreas[1].getLayoutData().setSize('auto');
        }, 300);
      },

      _deleteSalesOrderById: function () {
        // Delete logic here
        MessageToast.show('Delete functionality will be implemented');

        // Hide detail panel with animation
        this._hideDetailPanel();

        // Refresh table
        const oTable = this.byId('soTable');
        const oBinding = oTable.getBinding('items');
        if (oBinding) {
          oBinding.refresh();
        }
      },

      _loadSalesOrderDetail: function (sSalesOrderId) {
        const sUrl = `/odata/v4/admin/SalesOrders/${sSalesOrderId}`;

        // Show loading
        this.byId('detailPanel').setBusy(true);

        fetch(sUrl)
          .then((response) => {
            if (!response.ok) {
              throw new Error('Network response was not ok');
            }

            return response.json();
          })
          .then((data) => {
            // Set detail data to model (Component level để share across views)
            let oDetailModel = this.getOwnerComponent().getModel('detailModel');
            if (!oDetailModel) {
              oDetailModel = new JSONModel();
              this.getOwnerComponent().setModel(oDetailModel, 'detailModel');
            }
            oDetailModel.setData(data);

            this.byId('detailPanel').setBusy(false);
            MessageToast.show('Sales Order details loaded');
          })
          .catch((error) => {
            this.byId('detailPanel').setBusy(false);
            MessageBox.error(`Failed to load sales order details: ${ error.message}`);
            console.error('Error:', error);
          });
      },

      onEditDetailPress: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        const sSalesOrder = oDetailModel.getProperty('/SalesOrder');
        MessageToast.show(`Edit functionality for SO ${ sSalesOrder}`);
      },

      onDeleteDetailPress: function () {
        const oDetailModel = this.getView().getModel('detailModel');
        const sId = oDetailModel.getProperty('/ID');

        MessageBox.confirm(`Are you sure you want to delete Sales Order ${sId}?`, {
          onOK: function () {
            this._deleteSalesOrderById(sId);
          }.bind(this),
        });
      },

      _deleteSalesOrderById: function () {
        // Delete logic here
        MessageToast.show('Delete functionality will be implemented');

        // Hide detail panel after delete
        this._hideDetailPanel();

        // Refresh table
        const oTable = this.byId('soTable');
        const oBinding = oTable.getBinding('items');
        if (oBinding) {
          oBinding.refresh();
        }
      },

      onSearchPress: function () {
        const aFilters = this._buildFilters();
        this._applyTableFilters(aFilters);
      },

      _buildFilters: function () {
        const aFilters = [];

        // ID filter
        const oIDFilter = this._buildMultiInputFilter('idFilter', 'ID');
        if (oIDFilter) {
          aFilters.push(oIDFilter);
        }

        // Sales Order filter
        const oSalesOrderFilter = this._buildMultiInputFilter('salesOrderFilter', 'SalesOrder');
        if (oSalesOrderFilter) {
          aFilters.push(oSalesOrderFilter);
        }

        // Customer PO filter
        const oPOFilter = this._buildMultiInputFilter('customerPOFilter', 'PurchaseOrderByCustomer');
        if (oPOFilter) {
          aFilters.push(oPOFilter);
        }

        // Sold-to Party filter
        const oSoldToFilter = this._buildMultiInputFilter('soldToFilter', 'SoldToParty');
        if (oSoldToFilter) {
          aFilters.push(oSoldToFilter);
        }

        // Ship-to Party filter
        const oShipTo = this._buildMultiInputFilter('shipToFilter', 'PurchaseOrderByShipToParty');
        if (oShipTo) {
          aFilters.push(oShipTo);
        }

        // Delivery Date Range filter
        const oDeliveryDateFilter = this.byId('deliveryDateFilter');
        const oDateFrom = oDeliveryDateFilter.getDateValue();
        const oDateTo = oDeliveryDateFilter.getSecondDateValue();
        const aDateFilters = this._buildDateRangeFilter(oDateFrom, oDateTo);
        if (aDateFilters.length) {
          aFilters.push(...aDateFilters);
        }

        // Status filter
        const sStatus = this.byId('statusFilter').getSelectedKey();
        if (sStatus) {
          aFilters.push(new Filter('Status', FilterOperator.EQ, sStatus));
        }

        return aFilters;
      },

      _buildMultiInputFilter: function(sInputId, sFilterField) {
        const oMultiInput = this.byId(sInputId);
        const aTokens = oMultiInput.getTokens();

        if (!aTokens.length) {
          return null;
        }

        // Create individual filters for each token
        const aIndividualFilters = aTokens.map(token =>
          new Filter(sFilterField, FilterOperator.EQ, token.getKey())
        );

        // If only 1 value, return single filter
        if (aIndividualFilters.length === 1) {
          return aIndividualFilters[0];
        }

        // If multiple values, combine with OR operator
        return new Filter({
          filters: aIndividualFilters,
          and: false // OR logic
        });
      },

      _buildDateRangeFilter: function(oDateFrom, oDateTo) {
        const aDateFilters = [];

        // Configuration mapping for different date scenarios
        const oDateScenarios = [
          {
            condition: () => oDateFrom && oDateTo,
            createFilter: () => new Filter('RequestedDeliveryDate', FilterOperator.BT,
              this._formatDateForOData(oDateFrom),
              this._formatDateForOData(oDateTo))
          },
          {
            condition: () => oDateFrom && !oDateTo,
            createFilter: () => new Filter('RequestedDeliveryDate', FilterOperator.GE,
              this._formatDateForOData(oDateFrom))
          },
          {
            condition: () => !oDateFrom && oDateTo,
            createFilter: () => new Filter('RequestedDeliveryDate', FilterOperator.LE,
              this._formatDateForOData(oDateTo))
          }
        ];

        // Find matching scenario and create filter
        const oMatchedScenario = oDateScenarios.find(scenario => scenario.condition());

        if (oMatchedScenario) {
          aDateFilters.push(oMatchedScenario.createFilter());
        }

        return aDateFilters;
      },

      _formatDateForOData: function(oDate) {
        // Format date to ISO 8601 format for OData v4
        // Returns format: YYYY-MM-DD
        const sYear = oDate.getFullYear();
        const sMonth = String(oDate.getMonth() + 1).padStart(2, '0');
        const sDay = String(oDate.getDate()).padStart(2, '0');

        return `${sYear}-${sMonth}-${sDay}`;
      },

      _applyTableFilters: function (aFilters) {
        const oTable = this.byId('soTable');
        const oBinding = oTable.getBinding('items');

        if (oBinding) {
          oBinding.filter(aFilters);
          MessageToast.show('Search completed');
        }
      },

      onClearPress: function () {
        // Clear all filters
        this.byId('salesOrderFilter').setValue('');
        this.byId('customerPOFilter').setValue('');
        this.byId('soldToFilter').removeAllTokens();
        this.byId('shipToFilter').setValue('');
        this.byId('deliveryDateFilter').setValue('');
        this.byId('statusFilter').setSelectedKey('');

        // Clear table filters
        const oTable = this.byId('soTable');
        const oBinding = oTable.getBinding('items');
        if (oBinding) {
          oBinding.filter([]);
        }

        MessageToast.show('Filters cleared');
      },

      onSoldToSuggest: function(oEvent) {
        this._handleSuggest(oEvent, 'soldToFilter');
      },

      onShipToSuggest: function(oEvent) {
        this._handleSuggest(oEvent, 'shipToFilter');
      },

      onIDVHSuggest: function(oEvent) {
        this._handleSuggest(oEvent, 'idFilter');
      },

      onSOVHSuggest: function(oEvent) {
        this._handleSuggest(oEvent, 'salesOrderFilter');
      },

      onPOVHSuggest: function(oEvent) {
        this._handleSuggest(oEvent, 'customerPOFilter');
      },

      _handleSuggest: function(oEvent, sInputId) {
        const sValue = oEvent.getParameter('suggestValue');
        const oMultiInput = this.byId(sInputId);
        const oBinding = oMultiInput.getBinding('suggestionRows');

        if (!oBinding) {
          console.warn(`No binding found for suggestionRows of ${sInputId}`);

          return;
        }

        // Configuration mapping for filter fields
        const oFilterConfig = {
          'soldToFilter': ['name', 'description'],
          'shipToFilter': ['name', 'description'],
          'idFilter': ['ID', 'Title'],
          'salesOrderFilter': ['SalesOrder', 'Title'],
          'customerPOFilter': ['PurchaseOrderByCustomer', 'Title']
        };

        const aFieldNames = oFilterConfig[sInputId];

        if (!aFieldNames) {
          console.warn(`Unknown input ID: ${sInputId}`);

          return;
        }

        let aFilters = [];

        if (sValue) {
          const aFieldFilters = aFieldNames.map(sField =>
            new Filter(sField, FilterOperator.Contains, sValue)
          );

          aFilters = [
            new Filter({
              filters: aFieldFilters,
              and: false
            })
          ];
        }

        oBinding.filter(aFilters);
      },

      onSoldToSuggestionSelected: function(oEvent) {
        this._handleSuggestionSelected(oEvent, 'soldToParty');
      },

      onShipToSuggestionSelected: function(oEvent) {
        this._handleSuggestionSelected(oEvent, 'shipToParty');
      },

      onIDVHSuggestionSelected: function(oEvent) {
        this._handleSuggestionSelected(oEvent, 'idValueHelp');
      },

      onSOVHSuggestionSelected: function(oEvent) {
        this._handleSuggestionSelected(oEvent, 'soValueHelp');
      },

      onPOVHSuggestionSelected: function(oEvent) {
        this._handleSuggestionSelected(oEvent, 'poValueHelp');
      },

      _handleSuggestionSelected: function(oEvent, sModelName) {
        const oSelectedRow = oEvent.getParameter('selectedRow');

        if (oSelectedRow) {
          const oContext = oSelectedRow.getBindingContext(sModelName);
          let sFieldName = '';
          switch (sModelName) {
          case 'soldToParty':
          case 'shipToParty':
            sFieldName = 'name';
            break;
          case 'idValueHelp':
            sFieldName = 'ID';
            break;
          case 'soValueHelp':
            sFieldName = 'SalesOrder';
            break;
          case 'poValueHelp':
            sFieldName = 'PurchaseOrderByCustomer';
            break;
          }

          const sKey = oContext.getProperty(sFieldName);

          const oMultiInput = oEvent.getSource();

          // Add token
          oMultiInput.addToken(new sap.m.Token({
            key: sKey,
            text: sKey
          }));

          // Clear input value
          oMultiInput.setValue('');
        }
      },

      onSoldToValueHelp: function () {
        this._openValueHelpDialog('SoldToParty', 'soldToFilter');
      },

      onShipToValueHelp: function () {
        this._openValueHelpDialog('ShipToParty', 'shipToFilter');
      },

      onIDValueHelp: function () {
        this._openValueHelpDialog('ID', 'idFilter');
      },

      onSOValueHelp: function () {
        this._openValueHelpDialog('SalesOrder', 'salesOrderFilter');
      },

      onPOValueHelp: function () {
        this._openValueHelpDialog('PurchaseOrderByCustomer', 'customerPOFilter');
      },

      _openValueHelpDialog: function (sProperty, sInputId) {
        this._sCurrentInputId = sInputId;
        this._sCurrentProperty = sProperty;

        // Mapping configuration for each property type
        const oDialogConfig = {
          'SoldToParty': {
            fragmentName: 'com.internal.oof.fragment.SoldToPartyValueHelp',
            dialogRef: '_oSoldToValueHelpDialog'
          },
          'ShipToParty': {
            fragmentName: 'com.internal.oof.fragment.ShipToPartyValueHelp',
            dialogRef: '_oShipToValueHelpDialog'
          },
          'ID': {
            fragmentName: 'com.internal.oof.fragment.IDValueHelp',
            dialogRef: '_oIDValueHelpDialog'
          },
          'SalesOrder': {
            fragmentName: 'com.internal.oof.fragment.SalesOrderValueHelp',
            dialogRef: '_oSOValueHelpDialog'
          },
          'PurchaseOrderByCustomer': {
            fragmentName: 'com.internal.oof.fragment.PurchaseOrderValueHelp',
            dialogRef: '_oPOValueHelpDialog'
          }
        };

        const oConfig = oDialogConfig[sProperty];

        if (!oConfig) {
          console.error('Unknown property:', sProperty);

          return;
        }

        const sDialogRefKey = oConfig.dialogRef;
        const oDialogRef = this[sDialogRefKey];

        // Load or open the appropriate dialog
        if (!oDialogRef) {
          this.loadFragment({
            name: oConfig.fragmentName
          }).then(function(oDialog) {
            this[sDialogRefKey] = oDialog;
            oDialog.open();
          }.bind(this));
        } else {
          oDialogRef.open();
        }
      },

      onSoldToPartySearch: function(oEvent) {
        const sValue = oEvent.getParameter('value');

        // Reset pagination and search term
        this._sSoldToSearchTerm = sValue;
        this._iSoldToCurrentPage = 1;
        this._aSoldToPartyData = [];
        this._bSoldToHasMore = true;

        // Load data from API with search term
        this._loadSoldToPartyData(false);
      },

      onShipToPartySearch: function(oEvent) {
        const sValue = oEvent.getParameter('value');

        // Reset pagination and search term
        this._sShipToSearchTerm = sValue;
        this._iShipToCurrentPage = 1;
        this._aShipToPartyData = [];
        this._bShipToHasMore = true;

        // Load data from API with search term
        this._loadShipToPartyData(false);
      },

      onIDVHSearch: function(oEvent) {
        const sValue = oEvent.getParameter('value');

        // Reset pagination and search term
        this._sIDVHSearchTerm = sValue;
        this._iIDVHCurrentPage = 1;
        this._aIDVHData = [];
        this._bIDVHHasMore = true;

        // Load data from API with search term
        this._loadSOValueHelpData('ID', false);
      },

      onSOVHSearch: function(oEvent) {
        const sValue = oEvent.getParameter('value');

        // Reset pagination and search term
        this._sSOVHSearchTerm = sValue;
        this._iSOVHCurrentPage = 1;
        this._aSOVHData = [];
        this._bSOVHHasMore = true;

        // Load data from API with search term
        this._loadSOValueHelpData('SalesOrder', false);
      },

      onPOVHSearch: function(oEvent) {
        const sValue = oEvent.getParameter('value');

        // Reset pagination and search term
        this._sPOVHSearchTerm = sValue;
        this._iPOVHCurrentPage = 1;
        this._aPOVHData = [];
        this._bPOVHHasMore = true;

        // Load data from API with search term
        this._loadSOValueHelpData('PurchaseOrderByCustomer', false);
      },

      onValueHelpOkPress: function(oEvent) {
        const aSelectedItems = oEvent.getParameter('selectedItems');
        const oMultiInput = this.byId(this._sCurrentInputId);

        if (oMultiInput && aSelectedItems) {
          // Clear existing tokens
          oMultiInput.removeAllTokens();

          // Add new tokens from selected items
          aSelectedItems.forEach(function(oItem) {
            const sKey = oItem.getTitle();

            oMultiInput.addToken(new sap.m.Token({
              key: sKey,
              text: sKey
            }));
          });
        }

        // Clear search filter
        oEvent.getSource().getBinding('items').filter([]);
      },

      onValueHelpCancelPress: function(oEvent) {
        // Clear search filter
        oEvent.getSource().getBinding('items').filter([]);
      },

      onSoldToDialogUpdateFinished: function(oEvent) {
        const oDialog = oEvent.getSource();
        const oBinding = oDialog.getBinding('items');
        const iTotalItems = oBinding.getLength();

        // Check if user scrolled near bottom and load more if needed
        if (this._bSoldToHasMore && !this._bSoldToLoading && iTotalItems > 0) {
          const iDisplayedItems = oDialog.getItems().length;

          // If all items are displayed and we have more data, load next page
          if (iDisplayedItems >= iTotalItems - 5) {
            this._loadMoreSoldToParty();
          }
        }
      },

      onShipToDialogUpdateFinished: function(oEvent) {
        const oDialog = oEvent.getSource();
        const oBinding = oDialog.getBinding('items');
        const iTotalItems = oBinding.getLength();

        // Check if user scrolled near bottom and load more if needed
        if (this._bShipToHasMore && !this._bShipToLoading && iTotalItems > 0) {
          const iDisplayedItems = oDialog.getItems().length;

          // If all items are displayed and we have more data, load next page
          if (iDisplayedItems >= iTotalItems - 5) {
            this._loadMoreShipToParty();
          }
        }
      },

      onIDVHUpdateFinished: function(oEvent) {
        this._handleVHUpdateFinished(oEvent, '_bIDVHHasMore', 'ID');
      },

      onSOVHUpdateFinished: function(oEvent) {
        this._handleVHUpdateFinished(oEvent, '_bSOVHHasMore', 'SalesOrder');
      },

      onPOVHUpdateFinished: function(oEvent) {
        this._handleVHUpdateFinished(oEvent, '_bPOVHHasMore', 'PurchaseOrderByCustomer');
      },

      _handleVHUpdateFinished: function(oEvent, sHasMoreKey, sField) {
        const oDialog = oEvent.getSource();
        const oBinding = oDialog.getBinding('items');
        const iTotalItems = oBinding.getLength();

        // Check if user scrolled near bottom and load more if needed
        if (this[sHasMoreKey] && !this._bSOValueHelpLoading && iTotalItems > 0) {
          const iDisplayedItems = oDialog.getItems().length;

          // If all items are displayed and we have more data, load next page
          if (iDisplayedItems >= iTotalItems - 5) {
            this._loadMoreValueHelpData(sField);
          }
        }
      },

      onCreateSOPress: function () {
        this.getOwnerComponent().getRouter().navTo('create_so');
      },

      onEditPress: function (oEvent) {
        const oContext = oEvent.getSource().getBindingContext();
        const sSalesOrder = oContext.getProperty('SalesOrder');

        MessageToast.show(`Edit SO: ${ sSalesOrder}`);
      },

      onDeletePress: function (oEvent) {
        const oContext = oEvent.getSource().getBindingContext();
        const sSalesOrder = oContext.getProperty('SalesOrder');

        MessageBox.confirm(`Are you sure you want to delete SO ${ sSalesOrder }?`, {
          onClose: function (sAction) {
            if (sAction === MessageBox.Action.OK) {
              this._deleteSalesOrder(oContext);
            }
          }.bind(this),
        });
      },

      _deleteSalesOrder: function (oContext) {
        const oModel = this.getView().getModel();

        oModel.delete(oContext.getPath(), {
          success: function () {
            MessageToast.show('Sales Order deleted successfully');
          },
          error: function (oError) {
            MessageBox.error(`Error deleting Sales Order: ${ oError.message}`);
          },
        });
      },

      onExportPress: function () {
        MessageToast.show('Export functionality to be implemented');
      },

      onNavBack: function () {
        this.getOwnerComponent().getRouter().navTo('overview');
      },

      onSelectionChange: function (oEvent) {
        const oTable = oEvent.getSource();
        const aSelectedItems = oTable.getSelectedItems();

        // Check if any item was just selected
        const oListItem = oEvent.getParameter('listItem');
        const bSelected = oEvent.getParameter('selected');

        // If item was selected, check if it can be deleted based on status
        if (bSelected && oListItem) {
          const oContext = oListItem.getBindingContext();
          const nStatus = oContext.getProperty('Status');

          // Check if status allows deletion (1, 3, 4, 5)
          if (!this.isDeleteEnabled(nStatus)) {
            // Deselect the item
            oTable.setSelectedItem(oListItem, false);
            MessageToast.show('This sales order cannot be selected due to its status');

            // Re-get selected items after deselection
            const aValidSelectedItems = oTable.getSelectedItems();
            this._updateButtonStates(aValidSelectedItems);

            return;
          }
        }

        // Update button states based on selected items
        this._updateButtonStates(aSelectedItems);
      },

      _updateButtonStates: function (aSelectedItems) {
        const oSubmitButton = this.byId('submitButton');
        const oDeleteButton = this.byId('deleteButton');

        if (aSelectedItems.length === 0) {
          oSubmitButton.setEnabled(false);
          oDeleteButton.setEnabled(false);

          return;
        }

        // Check if all selected items are valid for submit (status = 1)
        const bAllValidForSubmit = aSelectedItems.every(function (oItem) {
          const oContext = oItem.getBindingContext();
          const nStatus = oContext.getProperty('Status');

          return nStatus === 1;
        });

        // Check if all selected items are valid for delete (status = 1, 3, 4, 5)
        const bAllValidForDelete = aSelectedItems.every(function (oItem) {
          const oContext = oItem.getBindingContext();
          const nStatus = oContext.getProperty('Status');

          return this.isDeleteEnabled(nStatus);
        }.bind(this));

        oSubmitButton.setEnabled(bAllValidForSubmit);
        oDeleteButton.setEnabled(bAllValidForDelete);
      },

      onSubmitPress: function () {
        // Get IDs of selected sales orders
        const aSelectedIds = this._getSelectedSalesOrderIds();

        // Show detailed confirmation
        const sMessage = `Submit ${aSelectedIds.length} sales order(s) for approval?\n\nThis action cannot be undo.`;

        MessageBox.confirm(sMessage, {
          title: 'Confirm Submission',
          onClose: (oAction) => {
            if (oAction === MessageBox.Action.OK) {
              this._submitSalesOrders(aSelectedIds);
            }
          },
          styleClass: 'sapUiSizeCompact'
        });
      },

      _submitSalesOrders: function (aIds) {
        // Show loading
        const oTable = this.byId('soTable');
        oTable.setBusy(true);

        // Prepare payload
        const oPayload = {
          order_ids: aIds
        };

        // API URL
        const sUrl = 'https://64f04010trial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/sendToApproval';

        // Call API
        jQuery.ajax({
          url: sUrl,
          type: 'POST',
          contentType: 'application/json',
          data: JSON.stringify(oPayload),
          success: (oData) => {
            oTable.setBusy(false);

            // Handle success response
            if (oData.success) {
              // All orders submitted successfully
              MessageToast.show(`Successfully submitted ${aIds.length} sales order(s) for approval`);

              // Clear selection
              oTable.removeSelections();
              this.byId('submitButton').setEnabled(false);

              // Refresh table to reflect updated status
              this._refreshTable();
            } else {
              // Unexpected response format
              MessageBox.warning(`Unexpected response from server: ${ JSON.stringify(oData)}`);
            }
          },
          error: (xhr, status, error) => {
            oTable.setBusy(false);

            // Parse error response
            let sErrorMessage = 'Failed to submit sales orders';
            let aErrorDetails = [];

            try {
              const oErrorResponse = JSON.parse(xhr.responseText);

              if (oErrorResponse.error) {
                const oError = oErrorResponse.error;

                // Check for multiple errors
                if (oError.details && Array.isArray(oError.details)) {
                  // Multiple errors scenario
                  sErrorMessage = `Multiple errors occurred while submitting sales orders:`;
                  aErrorDetails = oError.details.map(detail => detail.message);

                  this._showMultipleErrorsDialog(sErrorMessage, aErrorDetails);

                } else {
                  // Single error scenario
                  sErrorMessage = oError.message || 'Failed to submit sales orders';

                  MessageBox.error(`Failed to submit sales orders: ${sErrorMessage}`);
                }
              } else {
                // Generic error
                sErrorMessage = `Error ${xhr.status}: ${error}`;
                MessageBox.error(`Failed to submit sales orders: ${sErrorMessage}`);
              }

            } catch {
              // JSON parsing failed
              sErrorMessage = `Error ${xhr.status}: ${error}`;
              MessageBox.error(`Failed to submit sales orders: ${sErrorMessage}`);
            }

            console.error('Submit error:', {
              status: xhr.status,
              statusText: xhr.statusText,
              responseText: xhr.responseText,
              error: error,
              parsedErrors: aErrorDetails
            });
          }
        });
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

      onDeleteSOPress: function () {
        // Get IDs of selected sales orders
        const aSelectedIds = this._getSelectedSalesOrderIds();

        // Show detailed confirmation
        const sMessage = `Delete ${aSelectedIds.length} sales order(s)?\n\nThis action cannot be undo.`;

        MessageBox.confirm(sMessage, {
          title: 'Confirm Deletion',
          onClose: (oAction) => {
            if (oAction === MessageBox.Action.OK) {
              this._deleteSalesOrders(aSelectedIds);
            }
          },
          styleClass: 'sapUiSizeCompact'
        });
      },

      _deleteSalesOrders: function (aIds) {
        // Show loading
        const oTable = this.byId('soTable');
        oTable.setBusy(true);

        // Prepare payload
        const oPayload = {
          order_ids: aIds
        };

        // API URL
        const sUrl = 'https://64f04010trial-dev-oof-backend-srv.cfapps.us10-001.hana.ondemand.com/odata/v4/admin/deleteMultiple';

        // Call API
        jQuery.ajax({
          url: sUrl,
          type: 'POST',
          contentType: 'application/json',
          data: JSON.stringify(oPayload),
          success: (oData) => {
            oTable.setBusy(false);

            // Handle success response
            if (oData.success) {
              // All orders submitted successfully
              MessageToast.show(`Successfully deleted ${aIds.length} sales order(s)`);

              // Clear selection
              oTable.removeSelections();
              this.byId('deleteButton').setEnabled(false);

              // Refresh table to reflect updated status
              this._refreshTable();

              return;
            }

            // Unexpected response format
            MessageBox.warning(`Unexpected response from server: ${ JSON.stringify(oData)}`);
          },
          error: (_xhr, _status, _error) => {
            oTable.setBusy(false);

            MessageBox.error('Failed to delete sales order(s). Please try again later.');
          }
        });
      },

      _getSelectedSalesOrderIds: function () {
        const oTable = this.byId('soTable');
        const aSelectedItems = oTable.getSelectedItems();

        return aSelectedItems.map(function (oItem) {
          const oContext = oItem.getBindingContext();

          return oContext.getProperty('ID');
        });
      },

      _refreshTable: function() {
        // Refresh table data
        const oTable = this.byId('soTable');
        const oBinding = oTable.getBinding('items');

        if (oBinding) {
          oBinding.refresh();
          MessageToast.show('Table refreshed');
        }
      },

      _analyzeSubmissionResults: function(oResponse, aOriginalIds) {
        // If success response, all IDs were successful
        if (oResponse.success) {
          return {
            successCount: aOriginalIds.length,
            failedCount: 0,
            successIds: aOriginalIds,
            failedIds: []
          };
        }

        // For error responses, extract failed IDs from error messages
        const aFailedIds = [];
        const aSuccessIds = [];

        if (oResponse.error && oResponse.error.details) {
          // Multiple errors - extract IDs from error messages
          oResponse.error.details.forEach(detail => {
            const sMessage = detail.message;
            // Extract ID from message like "Can't found Sales Order with ID 1231231"
            const sMatch = sMessage.match(/ID\s+([a-zA-Z0-9\-]+)/);
            if (sMatch && sMatch[1]) {
              aFailedIds.push(sMatch[1]);
            }
          });
        } else if (oResponse.error && oResponse.error.message) {
          // Single error - extract ID
          const sMatch = oResponse.error.message.match(/ID\s+([a-zA-Z0-9\-]+)/);
          if (sMatch && sMatch[1]) {
            aFailedIds.push(sMatch[1]);
          }
        }

        // Determine successful IDs (those not in failed list)
        aOriginalIds.forEach(sId => {
          if (!aFailedIds.includes(sId)) {
            aSuccessIds.push(sId);
          }
        });

        return {
          successCount: aSuccessIds.length,
          failedCount: aFailedIds.length,
          successIds: aSuccessIds,
          failedIds: aFailedIds
        };
      },

      onUserInfoPress: async function() {
        console.log('Fetching user info via OData function import');
        const oModel = this.getView().getModel();

        // Tạo context hướng tới function
        // Nếu có tham số: /getUserInfo(param1='abc',param2=123)
        const oOperation = oModel.bindContext('/getUserInfo(...)');
        console.log('Operation created:', oOperation);

        try {
          await oOperation.execute(); // Gửi request xuống CAP

          const oActionContext = oOperation.getBoundContext();
          const oData = oActionContext.getObject(); // Lấy kết quả trả về

          console.log('Dữ liệu user:', oData);
        } catch (oError) {
          console.error('Lỗi khi gọi function import:', oError);
        }
      }
    });
  }
);
