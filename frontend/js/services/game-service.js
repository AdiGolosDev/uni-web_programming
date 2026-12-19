(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerGameService = {
    getAll: function () {
      return rest.get("/games");
    },
    create: function (game) {
      return rest.post("/games", game);
    },
    update: function (id, game) {
      return rest.put("/games/" + encodeURIComponent(id), game);
    },
    remove: function (id) {
      return rest.delete("/games/" + encodeURIComponent(id));
    },
  };
})(window);
