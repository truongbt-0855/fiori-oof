sap.ui.define([
  'sap/ui/core/mvc/Controller',
  'sap/m/MessageBox'
], function (Controller, MessageBox) {
  'use strict';

  return Controller.extend('com.internal.oof.controller.base.SalesOrderBase', {

    // Các hàm formatter chung
    formatStatus: function (sStatus) {
      const statusMap = {
        '1': 'Draft',
        '2': 'Submitted',
        '3': 'Submit Failed',
        '4': 'In Approval',
        '5': 'Rejected',
        '6': 'Approved',
        '7': 'Creating in S4',
        '8': 'Created in S4',
        '9': 'Sync Failed',
        '11': 'Updated in S4',
        '12': 'Deleted in S4'
      };

      return statusMap[sStatus] || 'Unknown';
    },

    formatStatusState: function (sStatus) {
      const stateMap = {
        '1': 'Warning',
        '2': 'Success',
        '3': 'Error',
        '4': 'Information',
        '5': 'Error',
        '6': 'Success',
        '7': 'Information',
        '8': 'Success',
        '9': 'Error',
        '11': 'Success',
        '12': 'None'
      };
      
      return stateMap[sStatus] || 'None';
    }
  });
});
