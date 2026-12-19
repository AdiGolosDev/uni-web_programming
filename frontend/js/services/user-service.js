(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerUserService = {
    getAll: function () {
      return rest.get("/users");
    },
    getById: function (id) {
      return rest.get("/users/" + encodeURIComponent(id));
    },
    create: function (user) {
      return rest.post("/users", user);
    },
    update: function (id, user) {
      return rest.put("/users/" + encodeURIComponent(id), user);
    },
    changePassword: function (id, passwords) {
      return rest.put("/users/" + encodeURIComponent(id) + "/password", passwords);
    },
    changeRole: function (id, role) {
      return rest.put("/users/" + encodeURIComponent(id) + "/role", { role: role });
    },
    remove: function (id) {
      return rest.delete("/users/" + encodeURIComponent(id));
    },
  };
})(window);
