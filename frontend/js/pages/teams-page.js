(function ($, window) {
  let games = [];
  let myTeams = [];
  let publicTeams = [];

  function teamCard(team, editable) {
    const col = $('<div class="col">');
    const card = $('<div class="card team-card h-100 shadow-sm">');
    const body = $('<div class="card-body">');
    const heading = $('<div class="d-flex justify-content-between align-items-start gap-2 mb-1">')
      .append($("<h3>").addClass("h5 mb-0").text(team.name));
    if (editable) {
      heading.append($("<span>").addClass("badge " + (Number(team.is_public) ? "bg-success" : "bg-secondary"))
        .text(Number(team.is_public) ? "Public" : "Private"));
    } else if (team.challenge) {
      heading.append($("<span>").addClass("badge bg-info").text(team.challenge));
    }

    body.append(heading);
    body.append($("<p>").addClass("small text-body-secondary mb-2")
      .text((team.game_name || "") + (team.challenge && editable ? " · " + team.challenge : "")));
    if (!editable && team.username) {
      body.prepend($("<p>").addClass("small text-body-secondary mb-2").text("Trainer: " + team.username));
    }
    if (team.description) body.append($("<p>").addClass("card-text small mb-0").text(team.description));

    const footer = $('<div class="card-footer d-flex justify-content-between align-items-center">');
    footer.append($("<button type='button'>").addClass("btn btn-sm btn-primary")
      .attr("data-team-action", "analysis").attr("data-team-id", team.id).text("Analyze"));
    if (editable) {
      const actions = $('<div class="d-flex gap-1">');
      actions.append($("<button type='button'>").addClass("btn btn-sm btn-outline-secondary")
        .attr("data-team-action", "edit").attr("data-team-id", team.id).text("Edit"));
      actions.append($("<button type='button'>").addClass("btn btn-sm btn-outline-danger")
        .attr("data-team-action", "delete").attr("data-team-id", team.id).text("Delete"));
      footer.append(actions);
    }
    return col.append(card.append(body, footer));
  }

  function renderTeamList(selector, teams, editable, emptyMessage) {
    const list = $(selector).empty();
    if (!teams.length) {
      list.append($("<p>").addClass("text-body-secondary").text(emptyMessage));
      return;
    }
    teams.forEach(function (team) {
      list.append(teamCard(team, editable));
    });
  }

  function renderPublicTeams() {
    const search = $("#publicTeamSearch").val().trim().toLowerCase();
    const gameId = $("#publicGameFilter").val();
    const challenge = $("#publicChallengeFilter").val().trim().toLowerCase();
    const filtered = publicTeams.filter(function (team) {
      const searchMatch = !search
        || String(team.name).toLowerCase().includes(search)
        || String(team.username).toLowerCase().includes(search);
      const gameMatch = !gameId || String(team.game_id) === gameId;
      const challengeMatch = !challenge || String(team.challenge || "").toLowerCase().includes(challenge);
      return searchMatch && gameMatch && challengeMatch;
    });
    renderTeamList("#publicTeamsList", filtered, false, "No public teams match these filters.");
  }

  function renderGameOptions() {
    const teamGame = $("#teamGame").empty().append($("<option>").val("").text("Choose a game"));
    const publicGame = $("#publicGameFilter").empty().append($("<option>").val("").text("All games"));
    games.forEach(function (game) {
      teamGame.append($("<option>").val(game.id).text(game.name));
      publicGame.append($("<option>").val(game.id).text(game.name));
    });
  }

  function loadTeams() {
    const user = window.PokePlannerAuth.getUser();
    const mineRequest = user ? window.PokePlannerTeamService.listMine() : Promise.resolve([]);
    return Promise.all([
      mineRequest,
      window.PokePlannerTeamService.listPublic(),
      window.PokePlannerGameService.getAll(),
    ]).then(function (results) {
      myTeams = results[0];
      publicTeams = results[1];
      games = results[2];
      renderGameOptions();
      renderTeamList("#yourTeamsList", myTeams, Boolean(user), "You do not have any teams yet.");
      renderPublicTeams();
    }).catch(function () {
      $("#yourTeamsList, #publicTeamsList").empty();
      $("#yourTeamsList").append($("<p>").addClass("text-danger").text("Teams could not be loaded."));
      $("#publicTeamsList").append($("<p>").addClass("text-danger").text("Public teams could not be loaded."));
    });
  }

  function openTeamForm(team) {
    const form = $("#teamForm")[0];
    form.reset();
    $("#teamId").val(team ? team.id : "");
    $("#teamModalLabel").text(team ? "Edit team" : "Create team");
    $("#teamName").val(team ? team.name : "");
    $("#teamGame").val(team ? String(team.game_id) : "");
    $("#teamChallenge").val(team ? team.challenge || "" : "");
    $("#teamDescription").val(team ? team.description || "" : "");
    $("#teamIsPublic").prop("checked", team ? Boolean(Number(team.is_public)) : false);
    bootstrap.Modal.getOrCreateInstance(document.getElementById("teamModal")).show();
  }

  function init() {
    const user = window.PokePlannerAuth.getUser();
    $("#yourTeamsTabItem").toggleClass("d-none", !user);
    $("#yourTeamsPane").toggleClass("d-none", !user);
    $("#teamsLoginPrompt").toggleClass("d-none", Boolean(user));
    $("#newTeamButton").toggleClass("d-none", !user);
    if (!user) bootstrap.Tab.getOrCreateInstance(document.getElementById("publicTeamsTab")).show();

    $("#publicTeamFilterForm").off("submit.teamsPage").on("submit.teamsPage", function (event) {
      event.preventDefault();
      renderPublicTeams();
    });
    $("#publicTeamSearch, #publicGameFilter, #publicChallengeFilter")
      .off("input.teamsPage change.teamsPage")
      .on("input.teamsPage change.teamsPage", renderPublicTeams);

    $("#newTeamButton").off("click.teamsPage").on("click.teamsPage", function () {
      openTeamForm(null);
    });

    $("#teamForm").off("submit.teamsPage").on("submit.teamsPage", function (event) {
      event.preventDefault();
      const id = $("#teamId").val();
      const payload = {
        name: $("#teamName").val(),
        game_id: Number($("#teamGame").val()),
        challenge: $("#teamChallenge").val(),
        description: $("#teamDescription").val(),
        is_public: $("#teamIsPublic").is(":checked"),
      };
      const request = id
        ? window.PokePlannerTeamService.update(id, payload)
        : window.PokePlannerTeamService.create(payload);
      $("#saveTeamButton").prop("disabled", true);
      Promise.resolve(request).then(function () {
        bootstrap.Modal.getOrCreateInstance(document.getElementById("teamModal")).hide();
        window.PokePlannerRest.showMessage(id ? "Team updated." : "Team created.", "success");
        return loadTeams();
      }).catch(function () {
        window.PokePlannerRest.showMessage("The team could not be saved.", "danger");
      }).finally(function () {
        $("#saveTeamButton").prop("disabled", false);
      });
    });

    $("#yourTeamsList, #publicTeamsList").off("click.teamsPage").on("click.teamsPage", "[data-team-action]", function () {
      const button = $(this);
      const id = button.attr("data-team-id");
      const action = button.attr("data-team-action");
      const team = myTeams.find((entry) => String(entry.id) === String(id));
      if (action === "analysis") {
        window.sessionStorage.setItem("pokeplanner_selected_team", String(id));
        window.location.hash = "#analysis";
      } else if (action === "edit" && team) {
        openTeamForm(team);
      } else if (action === "delete" && team && window.confirm("Delete this team and its members and comments?")) {
        button.prop("disabled", true);
        window.PokePlannerTeamService.remove(id).then(function () {
          window.PokePlannerRest.showMessage("Team deleted.", "success");
          return loadTeams();
        }).catch(function () {
          button.prop("disabled", false);
        });
      }
    });

    loadTeams();
  }

  window.PokePlannerTeamsPage = { init: init };
})(jQuery, window);
