(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerPokemonService = {
    getAll: function () {
      return rest.get("/pokemon");
    },
    getById: function (id) {
      return rest.get("/pokemon/" + encodeURIComponent(id));
    },
    getDetails: function (id) {
      return rest.get("/pokemon/" + encodeURIComponent(id) + "/details");
    },
  };
})(window);
