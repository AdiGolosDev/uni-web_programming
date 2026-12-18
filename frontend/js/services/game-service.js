(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerGameService = {
    getAll: function () {
      return rest.get("/games");
    },
  };
})(window);
