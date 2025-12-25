sap.ui.define([
  'sap/m/MessageBox',
  'sap/m/MessageToast'
], function (MessageBox, MessageToast) {
  'use strict';

  /**
   * File Upload Mixin - Provides reusable file upload functionality
   * Usage: Include this in your controller to get file upload methods
   */
  const FileUploadMixin = {

    /**
     * Handle file uploader change event
     * @param {sap.ui.base.Event} oEvent - The change event
     * @param {object} oConfig - Configuration object
     * @param {sap.ui.model.json.JSONModel} oConfig.model - The model to update
     * @param {string} oConfig.propertyPath - Path to the files array in model (e.g., '/attachedFiles' or '/_Files')
     * @param {number} [oConfig.maxFiles=5] - Maximum number of files allowed
     * @param {number} [oConfig.maxSize=52428800] - Maximum file size in bytes (default: 50MB)
     * @param {boolean} [oConfig.useSimpleFormat=false] - If true, uses simple format {ID, fileName, file}. If false, uses detailed format with fileSize, fileType, uploadDate
     */
    handleFileUploaderChange: function (oEvent, oConfig) {
      if (!this._validateConfig(oConfig)) {
        return;
      }

      const {
        oFileUploader,
        oModel,
        sPropertyPath,
        MAX_FILES,
        MAX_SIZE,
        bUseSimpleFormat,
        oFiles,
        aAttachedFiles
      } = this._initializeFileUpload(oEvent, oConfig);

      if (!oFiles || oFiles.length === 0) {
        return;
      }

      if (this._hasFileUploadIssues(oFiles, aAttachedFiles, MAX_FILES, MAX_SIZE, oFileUploader)) {
        return;
      }

      // Convert to array once to avoid multiple conversions
      const aFiles = Array.from(oFiles);

      const formattedFiles = bUseSimpleFormat
        ? this._formatFilesSimple(aFiles)
        : this._formatFilesDetailed(aFiles);

      aAttachedFiles.push(...formattedFiles);
      oModel.setProperty(sPropertyPath, aAttachedFiles);
      oFileUploader.clear();

      // Get file names from formatted files to ensure correct property access
      const fileNames = formattedFiles.map(f => f.filename || f.fileName).join(', ');
      MessageToast.show(`Files "${fileNames}" added successfully`);
    },

    _initializeFileUpload: function (oEvent, oConfig) {
      const oFileUploader = oEvent.getSource();
      const oModel = oConfig.model;
      const sPropertyPath = oConfig.propertyPath;
      const MAX_FILES = oConfig.maxFiles || 5;
      const MAX_SIZE = oConfig.maxSize || (50 * 1024 * 1024); // 50MB default
      const bUseSimpleFormat = oConfig.useSimpleFormat || false;
      const aAttachedFiles = oModel.getProperty(sPropertyPath) || [];
      const oFiles = oEvent.getParameter('files');

      return { oFileUploader, oModel, sPropertyPath, MAX_FILES, MAX_SIZE, bUseSimpleFormat, oFiles, aAttachedFiles };
    },

    _hasFileUploadIssues: function (oFiles, aAttachedFiles, MAX_FILES, MAX_SIZE, oFileUploader) {
      return this._exceedsMaxFiles(oFiles, aAttachedFiles, MAX_FILES, oFileUploader) ||
             this._hasInvalidFileSize(oFiles, MAX_SIZE, oFileUploader) ||
             this._hasDuplicateFiles(oFiles, aAttachedFiles, oFileUploader);
    },

    _validateConfig: function (oConfig) {
      if (!oConfig || !oConfig.model || !oConfig.propertyPath) {
        MessageBox.error('Invalid configuration for file upload');

        return false;
      }

      return true;
    },

    _exceedsMaxFiles: function (oFiles, aAttachedFiles, MAX_FILES, oFileUploader) {
      if (oFiles.length + aAttachedFiles.length > MAX_FILES) {
        MessageBox.warning(`Maximum ${MAX_FILES} files allowed. Please remove some files first.`);
        oFileUploader.clear();

        return true;
      }

      return false;
    },

    _hasInvalidFileSize: function (oFiles, MAX_SIZE, oFileUploader) {
      for (let i = 0; i < oFiles.length; i++) {
        if (oFiles[i].size > MAX_SIZE) {
          const maxSizeMB = (MAX_SIZE / (1024 * 1024)).toFixed(0);
          MessageBox.error(`File "${oFiles[i].name}" exceeds the ${maxSizeMB}MB size limit. Please choose a smaller file.`);
          oFileUploader.clear();

          return true;
        }
      }

      return false;
    },

    _hasDuplicateFiles: function (oFiles, aAttachedFiles, oFileUploader) {
      const hasDuplicate = Array.from(oFiles).some(file => {
        return aAttachedFiles.some(attachedFile => {
          const attachedFileName = attachedFile.fileName || attachedFile.fileName;

          return attachedFileName === file.name;
        });
      });

      if (hasDuplicate) {
        MessageBox.warning('A file with this name already exists. Please choose a different file.');
        oFileUploader.clear();

        return true;
      }

      return false;
    },

    /**
     * Format files in simple format for API submission
     * @param {Array} aFiles - Array of File objects
     * @returns {Array} - Formatted files array with {fileName, file}
     * @private
     */
    _formatFilesSimple: function (aFiles) {
      return aFiles.map(file => {
        return {
          fileName: file.name,
          file: file // Keep the file object for later base64 conversion
        };
      });
    },

    /**
     * Format files in detailed format for display
     * @param {Array} aFiles - Array of File objects
     * @returns {Array} - Formatted files array with detailed metadata
     * @private
     */
    _formatFilesDetailed: function (aFiles) {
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

    /**
     * Format file size to human-readable format
     * @param {number} bytes - File size in bytes
     * @returns {string} - Formatted file size
     * @private
     */
    _formatFileSize: function (bytes) {
      if (bytes === 0) {return '0 Bytes';}

      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));

      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
    },

    /**
     * Handle delete attachment press event
     * @param {sap.ui.base.Event} oEvent - The press event
     * @param {object} oConfig - Configuration object
     * @param {sap.ui.model.json.JSONModel} oConfig.model - The model to update
     * @param {string} oConfig.propertyPath - Path to the files array in model
     * @param {string} [oConfig.fileNameProperty='fileName'] - Property name for file name (fileName or fileName)
     * @param {string} [oConfig.idProperty='id'] - Property name for file ID
     */
    handleDeleteAttachment: function (oEvent, oConfig) {
      // Validate config
      if (!oConfig || !oConfig.model || !oConfig.propertyPath) {
        MessageBox.error('Invalid configuration for delete attachment');

        return;
      }

      const oModel = oConfig.model;
      const sPropertyPath = oConfig.propertyPath;
      const sFileNameProperty = oConfig.fileNameProperty || 'fileName';
      const sIdProperty = oConfig.idProperty || 'id';

      const oItem = oEvent.getSource().getParent().getParent();
      const oContext = oItem.getBindingContext() || oItem.getBindingContext('editModel');

      if (!oContext) {
        MessageToast.show('Could not determine file to delete');

        return;
      }

      const oFileData = oContext.getObject();
      const aAttachedFiles = oModel.getProperty(sPropertyPath);
      const sFileName = oFileData[sFileNameProperty] || oFileData.fileName || 'this file';

      MessageBox.confirm(`Are you sure you want to remove "${sFileName}"?`, {
        onClose: function (oAction) {
          if (oAction === MessageBox.Action.OK) {
            // Find and remove file - support both id and fileName matching
            let iIndex = -1;

            // Try to find by ID first
            if (oFileData[sIdProperty]) {
              iIndex = aAttachedFiles.findIndex(file => file[sIdProperty] === oFileData[sIdProperty]);
            }

            // If not found by ID, try by fileName
            if (iIndex < 0) {
              const targetFileName = oFileData[sFileNameProperty] || oFileData.fileName;
              iIndex = aAttachedFiles.findIndex(file => {
                const fileName = file[sFileNameProperty] || file.fileName;

                return fileName === targetFileName;
              });
            }

            if (iIndex >= 0) {
              aAttachedFiles.splice(iIndex, 1);
              oModel.setProperty(sPropertyPath, aAttachedFiles);
              MessageToast.show('File removed successfully');
            } else {
              MessageToast.show('Could not find file to remove');
            }
          }
        }
      });
    },

    /**
     * Convert attachments to format suitable for API submission
     * @param {Array} attachments - Array of attachment objects with file property
     * @param {boolean} [includeFileName=true] - Whether to include fileName in output
     * @returns {Promise<Array>} - Promise resolving to array of {fileName, file} with base64 content
     */
    convertAttachmentsToFiles: async function (attachments, includeFileName = true) {
      const aFiles = [];

      if (!attachments || !attachments.length) {
        return aFiles;
      }

      for (const attachment of attachments) {
        // Skip files that already have ID (already saved in backend)
        if (attachment.ID) {
          continue;
        }

        const base64Content = await this._convertFileToBase64(attachment.file);

        if (includeFileName) {
          aFiles.push({
            fileName: attachment.fileName || attachment.fileName,
            file: base64Content
          });
        } else {
          aFiles.push({
            file: base64Content
          });
        }
      }

      return aFiles;
    },

    /**
     * Convert file object to base64 string
     * @param {File} fileObject - File object to convert
     * @returns {Promise<string>} - Promise resolving to base64 string
     * @private
     */
    _convertFileToBase64: function (fileObject) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function () {
          // Remove data:*/*;base64, prefix to get only base64 string
          const base64Data = reader.result.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = function (error) {
          reject(error);
        };
        reader.readAsDataURL(fileObject);
      });
    }

  };

  return FileUploadMixin;
});
