(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerCommentService = {
    getAll: function () {
      return rest.get("/comments");
    },
    getByTeam: function (teamId) {
      return rest.get("/teams/" + encodeURIComponent(teamId) + "/comments", { optionalAuth: true });
    },
    create: function (comment) {
      return rest.post("/comments", comment);
    },
    update: function (id, comment) {
      return rest.put("/comments/" + encodeURIComponent(id), comment);
    },
    remove: function (id) {
      return rest.delete("/comments/" + encodeURIComponent(id));
    },
  };
})(window);
