(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerTypeService = {
    getAll: function () {
      return rest.get("/types");
    },
    create: function (type) {
      return rest.post("/types", type);
    },
    update: function (id, type) {
      return rest.put("/types/" + encodeURIComponent(id), type);
    },
    remove: function (id) {
      return rest.delete("/types/" + encodeURIComponent(id));
    },
  };
})(window);
