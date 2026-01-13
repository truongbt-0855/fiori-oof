sap.ui.define([], function () {
  'use strict';

  /**
   * Mixin for CSRF Token handling
   * Provides reusable functions for fetching CSRF tokens and making authenticated requests
   */
  const CsrfMixin = {
    /**
     * Fetch CSRF token from service URL
     * @param {string} sServiceUrl - The service URL to fetch token from
     * @returns {Promise<string|null>} Promise that resolves with CSRF token or null
     */
    fetchCsrfToken: async function (sServiceUrl) {
      try {
        const tokenResponse = await fetch(sServiceUrl, {
          method: 'HEAD',
          headers: {
            'X-CSRF-Token': 'Fetch'
          },
          credentials: 'include'
        });

        return tokenResponse.headers.get('X-CSRF-Token');
      } catch (error) {
        console.error('Error fetching CSRF token:', error);

        return null;
      }
    },

    /**
     * Create headers object with CSRF token
     * @param {string} sCsrfToken - CSRF token to include
     * @param {object} oAdditionalHeaders - Additional headers to merge (optional)
     * @returns {object} Headers object with CSRF token
     */
    createHeadersWithCsrf: function (sCsrfToken, oAdditionalHeaders) {
      const oHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(oAdditionalHeaders || {})
      };

      // Add CSRF token if available
      if (sCsrfToken) {
        oHeaders['X-CSRF-Token'] = sCsrfToken;
      }

      return oHeaders;
    },

    /**
     * Make authenticated HTTP request with CSRF token
     * @param {string} sUrl - Request URL
     * @param {string} sMethod - HTTP method (POST, PATCH, DELETE, etc.)
     * @param {string} sServiceUrl - Service URL for CSRF token fetch
     * @param {object} oPayload - Request payload (optional)
     * @param {object} oAdditionalHeaders - Additional headers (optional)
     * @returns {Promise<object>} Promise that resolves with response data
     */
    makeAuthenticatedRequest: async function (sUrl, sMethod, sServiceUrl, oPayload, oAdditionalHeaders) {
      // Fetch CSRF token
      const sCsrfToken = await this.fetchCsrfToken(sServiceUrl);

      // Create headers with CSRF token
      const oHeaders = this.createHeadersWithCsrf(sCsrfToken, oAdditionalHeaders);

      // Make request
      const response = await fetch(sUrl, {
        method: sMethod,
        headers: oHeaders,
        credentials: 'include',
        body: oPayload ? JSON.stringify(oPayload) : undefined
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `Request failed with status ${response.status}`);
      }

      return await response.json();
    }
  };

  return CsrfMixin;
});
