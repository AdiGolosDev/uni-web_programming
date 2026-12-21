(function ($, window) {
  const TOKEN_KEY = "pokeplanner_token";
  const USER_KEY = "pokeplanner_user";

  function getApiBaseUrl() {
    const pagePath = window.location.pathname;
    const frontendIndex = pagePath.indexOf("frontend/");
    if (frontendIndex === -1) {
      throw new Error("Cannot determine the API URL: the app must be served from /frontend/.");
    }
    return window.location.origin + pagePath.slice(0, frontendIndex) + "backend/";
  }

  function showMessage(message, type) {
    $("#app-message")
      .removeClass("d-none alert-danger alert-info alert-success alert-warning")
      .addClass("alert-" + type)
      .text(message);
  }

  function clearMessage() {
    $("#app-message").addClass("d-none").text("");
  }

  function request(method, path, body, options) {
    options = options || {};
    const deferred = $.Deferred();
    const token = window.localStorage.getItem(TOKEN_KEY);
    const settings = {
      url: getApiBaseUrl() + String(path).replace(/^\/+/, ""),
      method: method,
      dataType: "json",
      headers: {},
    };

    if (token) settings.headers.Authorization = "Bearer " + token;
    if (body !== undefined) {
      settings.contentType = "application/json";
      settings.data = JSON.stringify(body);
      settings.processData = false;
    }

    $.ajax(settings)
      .done(function (data) {
        deferred.resolve(data);
      })
      .fail(function (xhr) {
        const message = xhr.responseJSON && typeof xhr.responseJSON.error === "string"
          ? xhr.responseJSON.error
          : "The request could not be completed.";
        const error = { status: xhr.status, message: message };

        if (xhr.status === 401 && !options.publicEndpoint) {
          if (options.optionalAuth && !token) {
            showMessage(message, "warning");
          } else {
            if (window.PokePlannerAuth) window.PokePlannerAuth.clearSession();
            showMessage("Your session is invalid or has expired. Please log in again.", "warning");
            window.location.hash = "#login";
          }
        } else if (!options.suppressMessage && (xhr.status === 400 || xhr.status === 403 || xhr.status >= 500)) {
          showMessage(message, "danger");
        }

        deferred.reject(error);
      });

    return deferred.promise();
  }

  window.PokePlannerRest = {
    tokenKey: TOKEN_KEY,
    userKey: USER_KEY,
    baseUrl: getApiBaseUrl(),
    get: function (path, options) {
      return request("GET", path, undefined, options);
    },
    post: function (path, body, options) {
      return request("POST", path, body, options);
    },
    put: function (path, body, options) {
      return request("PUT", path, body, options);
    },
    delete: function (path, options) {
      return request("DELETE", path, undefined, options);
    },
    showMessage: showMessage,
    clearMessage: clearMessage,
  };
})(jQuery, window);
