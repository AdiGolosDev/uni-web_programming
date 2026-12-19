(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerTypeEffectivenessService = {
    getAll: function () {
      return rest.get("/type-effectiveness");
    },
    create: function (matchup) {
      return rest.post("/type-effectiveness", matchup);
    },
    update: function (attackerId, defenderId, matchup) {
      return rest.put(
        "/type-effectiveness/" + encodeURIComponent(attackerId) + "/" + encodeURIComponent(defenderId),
        matchup,
      );
    },
    remove: function (attackerId, defenderId) {
      return rest.delete(
        "/type-effectiveness/" + encodeURIComponent(attackerId) + "/" + encodeURIComponent(defenderId),
      );
    },
  };
})(window);
