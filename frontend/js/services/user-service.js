(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerUserService = {
    getById: function (id) {
      return rest.get("/users/" + encodeURIComponent(id));
    },
    update: function (id, user) {
      return rest.put("/users/" + encodeURIComponent(id), user);
    },
    remove: function (id) {
      return rest.delete("/users/" + encodeURIComponent(id));
    },
  };
})(window);
