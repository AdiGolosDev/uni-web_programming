(function (window) {
  const rest = window.PokePlannerRest;

  function getPublic(limit, offset) {
    return rest.get(
      "/teams/public?limit=" + encodeURIComponent(limit) + "&offset=" + encodeURIComponent(offset),
      { optionalAuth: true },
    );
  }

  function listPublic() {
    const teams = [];
    function loadPage(offset) {
      return getPublic(100, offset).then(function (page) {
        teams.push.apply(teams, page);
        return page.length === 100 ? loadPage(offset + 100) : teams;
      });
    }
    return loadPage(0);
  }

  window.PokePlannerTeamService = {
    getPublic: getPublic,
    listPublic: listPublic,
    listMine: function () {
      const user = window.PokePlannerAuth.getUser();
      return rest.get("/users/" + encodeURIComponent(user.id) + "/teams");
    },
    getAll: function () {
      return rest.get("/teams");
    },
    getById: function (id) {
      return rest.get("/teams/" + encodeURIComponent(id), { optionalAuth: true });
    },
    getAnalysis: function (id) {
      return rest.get("/teams/" + encodeURIComponent(id) + "/analysis", { optionalAuth: true });
    },
    create: function (team) {
      return rest.post("/teams", team);
    },
    update: function (id, team) {
      return rest.put("/teams/" + encodeURIComponent(id), team);
    },
    remove: function (id) {
      return rest.delete("/teams/" + encodeURIComponent(id));
    },
  };
})(window);
