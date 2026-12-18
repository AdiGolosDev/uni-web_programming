(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerTypeService = {
    getAll: function () {
      return rest.get("/types");
    },
  };
})(window);
