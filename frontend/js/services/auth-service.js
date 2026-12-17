(function ($, window) {
  const rest = window.PokePlannerRest;

  function getUser() {
    const stored = window.localStorage.getItem(rest.userKey);
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch (error) {
      clearSession();
      return null;
    }
  }

  function notifyChanged() {
    $(document).trigger("auth:changed");
  }

  function setSession(response) {
    if (!response || !response.token || !response.user) {
      throw new Error("The server returned an invalid authentication response.");
    }
    window.localStorage.setItem(rest.tokenKey, response.token);
    window.localStorage.setItem(rest.userKey, JSON.stringify(response.user));
    notifyChanged();
    return response;
  }

  function clearSession() {
    window.localStorage.removeItem(rest.tokenKey);
    window.localStorage.removeItem(rest.userKey);
    notifyChanged();
  }

  function login(credentials) {
    return rest.post("/auth/login", credentials, {
      publicEndpoint: true,
      suppressMessage: true,
    }).then(setSession);
  }

  function register(details) {
    return rest.post("/auth/register", details, {
      publicEndpoint: true,
      suppressMessage: true,
    }).then(setSession);
  }

  function restore() {
    if (!window.localStorage.getItem(rest.tokenKey)) {
      return $.Deferred().resolve(null).promise();
    }
    return rest.get("/auth/me").then(function (response) {
      if (!response || !response.user) {
        throw new Error("The server returned an invalid authentication response.");
      }
      window.localStorage.setItem(rest.userKey, JSON.stringify(response.user));
      notifyChanged();
      return response.user;
    });
  }

  function logout() {
    clearSession();
    rest.clearMessage();
    window.location.hash = "#home";
  }

  window.PokePlannerAuth = {
    getUser: getUser,
    login: login,
    register: register,
    restore: restore,
    clearSession: clearSession,
    logout: logout,
  };
})(jQuery, window);
