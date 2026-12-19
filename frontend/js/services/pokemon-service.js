(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerPokemonService = {
    getAll: function () {
      return rest.get("/pokemon");
    },
    create: function (pokemon) {
      return rest.post("/pokemon", pokemon);
    },
    update: function (id, pokemon) {
      return rest.put("/pokemon/" + encodeURIComponent(id), pokemon);
    },
    remove: function (id) {
      return rest.delete("/pokemon/" + encodeURIComponent(id));
    },
    previewByDexNumber: function (dexNumber) {
      return rest.get("/pokemon/import-preview/" + encodeURIComponent(dexNumber));
    },
    getById: function (id) {
      return rest.get("/pokemon/" + encodeURIComponent(id));
    },
    getDetails: function (id) {
      return rest.get("/pokemon/" + encodeURIComponent(id) + "/details");
    },
  };
})(window);
