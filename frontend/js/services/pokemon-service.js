(function (window) {
  const rest = window.PokePlannerRest;
  // The full catalog is large and rarely changes, so it is downloaded once per page load and then reused.
  let catalogRequest = null;

  function clearCatalog(result) {
    catalogRequest = null;
    return result;
  }

  window.PokePlannerPokemonService = {
    getAll: function () {
      if (!catalogRequest) {
        catalogRequest = rest.get("/pokemon");
        catalogRequest.fail(clearCatalog);
      }
      return catalogRequest;
    },
    getFirst: function (limit) {
      return rest.get("/pokemon?limit=" + encodeURIComponent(limit));
    },
    create: function (pokemon) {
      return rest.post("/pokemon", pokemon).then(clearCatalog);
    },
    update: function (id, pokemon) {
      return rest.put("/pokemon/" + encodeURIComponent(id), pokemon).then(clearCatalog);
    },
    remove: function (id) {
      return rest.delete("/pokemon/" + encodeURIComponent(id)).then(clearCatalog);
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
