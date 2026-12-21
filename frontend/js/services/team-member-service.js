(function (window) {
  const rest = window.PokePlannerRest;

  window.PokePlannerTeamMemberService = {
    getAll: function () {
      return rest.get("/team-members");
    },
    getByTeam: function (teamId) {
      return rest.get("/teams/" + encodeURIComponent(teamId) + "/members", { optionalAuth: true });
    },
    add: function (member) {
      return rest.post("/team-members", member);
    },
    update: function (id, member) {
      return rest.put("/team-members/" + encodeURIComponent(id), member);
    },
    remove: function (id) {
      return rest.delete("/team-members/" + encodeURIComponent(id));
    },
    swap: function (teamId, slotA, slotB) {
      return rest.post("/teams/" + encodeURIComponent(teamId) + "/members/swap", {
        slot_a: slotA,
        slot_b: slotB,
      });
    },
  };
})(window);
