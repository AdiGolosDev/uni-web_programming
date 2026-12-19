(function ($, window) {
  let games = [];
  let pokemonList = [];
  let myTeams = [];
  let publicTeams = [];
  let membersByTeam = {};
  let slotPokemon = Array(6).fill(null);
  let editingMembers = [];
  let pickerSlot = null;
  let pokemonPicker = null;

  function spriteUrl(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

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
    if (team.description) body.append($("<p>").addClass("card-text small mb-2").text(team.description));

    const spriteRow = $('<div class="d-flex flex-wrap gap-1 mb-2" aria-label="Team Pokémon">');
    (membersByTeam[String(team.id)] || []).forEach(function (member) {
      const pokemonName = member.nickname || member.pokemon_name;
      spriteRow.append($('<img class="sprite-sm" width="36" height="36">')
        .attr({ src: spriteUrl(member), alt: pokemonName, title: pokemonName }));
    });
    body.append(spriteRow);

    const footer = $('<div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">');
    footer.append($("<button type='button'>").addClass("btn btn-sm btn-primary")
      .attr("data-team-action", "analysis").attr("data-team-id", team.id).text("Analyze"));
    if (editable) {
      const actions = $('<div class="d-flex flex-wrap justify-content-end gap-1">');
      actions.append($("<button type='button'>").addClass("btn btn-sm btn-outline-secondary")
        .attr("data-team-action", "edit").attr("data-team-id", team.id).text("Edit"));
      actions.append($("<button type='button'>").addClass("btn btn-sm btn-outline-info")
        .attr("data-team-action", "toggle-visibility").attr("data-team-id", team.id)
        .text(Number(team.is_public) ? "Make private" : "Make public"));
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

  function loadTeamMembers(teams) {
    const uniqueTeams = Array.from(new Map(teams.map((team) => [String(team.id), team])).values());
    return Promise.all(uniqueTeams.map(function (team) {
      return window.PokePlannerTeamMemberService.getByTeam(team.id)
        .then((members) => [String(team.id), members]);
    })).then(function (entries) {
      membersByTeam = Object.fromEntries(entries);
    });
  }

  function loadTeams() {
    const user = window.PokePlannerAuth.getUser();
    const mineRequest = user ? window.PokePlannerTeamService.listMine() : Promise.resolve([]);
    return Promise.all([
      mineRequest,
      window.PokePlannerTeamService.listPublic(),
      window.PokePlannerGameService.getAll(),
      window.PokePlannerPokemonService.getAll(),
    ]).then(function (results) {
      myTeams = results[0];
      publicTeams = results[1];
      games = results[2];
      pokemonList = results[3];
      renderGameOptions();
      return loadTeamMembers(myTeams.concat(publicTeams));
    }).then(function () {
      renderTeamList("#yourTeamsList", myTeams, Boolean(user), "You do not have any teams yet.");
      renderPublicTeams();
    }).catch(function () {
      $("#yourTeamsList, #publicTeamsList").empty();
      $("#yourTeamsList").append($("<p>").addClass("text-danger").text("Teams could not be loaded."));
      $("#publicTeamsList").append($("<p>").addClass("text-danger").text("Public teams could not be loaded."));
    });
  }

  function renderSlots() {
    const slots = $("#teamPokemonSlots").empty();
    slotPokemon.forEach(function (pokemon, index) {
      const card = $('<div class="col">');
      const content = $('<div class="border rounded p-2 h-100">')
        .append($("<div>").addClass("small text-body-secondary mb-1").text("Slot " + (index + 1)));
      if (pokemon) {
        content.append($('<img class="sprite-sm me-1" width="36" height="36">')
          .attr({ src: spriteUrl(pokemon), alt: pokemon.name }));
        content.append($("<span>").addClass("small").text(pokemon.name));
      } else {
        content.append($("<span>").addClass("small text-body-secondary").text("Empty"));
      }
      content.append($('<div class="d-flex gap-1 mt-2">')
        .append($("<button type='button'>").addClass("btn btn-sm btn-outline-primary")
          .attr("data-slot-choose", index).text(pokemon ? "Change" : "Choose Pokémon"))
        .append(pokemon ? $("<button type='button'>").addClass("btn btn-sm btn-outline-secondary")
          .attr("data-slot-clear", index).text("Clear") : $()));
      slots.append(card.append(content));
    });
  }

  function selectedGame() {
    return games.find((game) => String(game.id) === String($("#teamGame").val()));
  }

  function showPokemonPicker(slotIndex) {
    pickerSlot = Number(slotIndex);
    const game = selectedGame();
    if (!game) {
      $("#teamPokemonNotice").text("Choose a game before picking Pokémon.").removeClass("d-none");
      return;
    }
    $("#teamFormFields").addClass("d-none");
    $("#saveTeamButton").addClass("d-none");
    pokemonPicker.open({
      pokemon: pokemonList,
      generation: game.generation,
      title: "Choose Pokémon for slot " + (pickerSlot + 1),
      onSelect: function (pokemon) {
        slotPokemon[pickerSlot] = pokemon;
        renderSlots();
        showTeamFields();
      },
    });
  }

  function showTeamFields() {
    pickerSlot = null;
    if (pokemonPicker) pokemonPicker.close();
    $("#teamFormFields").removeClass("d-none");
    $("#saveTeamButton").removeClass("d-none");
  }

  function handleGameChange() {
    const game = selectedGame();
    if (!game) return;
    const removed = [];
    slotPokemon = slotPokemon.map(function (pokemon, index) {
      if (pokemon && Number(pokemon.generation) > Number(game.generation)) {
        removed.push("slot " + (index + 1) + ": " + pokemon.name);
        return null;
      }
      return pokemon;
    });
    if (removed.length) {
      $("#teamPokemonNotice").text(
        "Changing to " + game.name + " removed Pokémon that are not available in that game: " + removed.join(", ") + ".",
      ).removeClass("d-none");
    } else {
      $("#teamPokemonNotice").addClass("d-none").text("");
    }
    renderSlots();
  }

  function openTeamForm(team) {
    const form = $("#teamForm")[0];
    form.reset();
    showTeamFields();
    $("#teamId").val(team ? team.id : "");
    $("#teamModalLabel").text(team ? "Edit team" : "Create team");
    $("#teamName").val(team ? team.name : "");
    $("#teamGame").val(team ? String(team.game_id) : "");
    $("#teamChallenge").val(team ? team.challenge || "" : "");
    $("#teamIsPublic").prop("checked", team ? Boolean(Number(team.is_public)) : false);
    $("#teamPokemonNotice, #teamFormError").addClass("d-none").text("");

    editingMembers = team ? (membersByTeam[String(team.id)] || []).slice() : [];
    slotPokemon = Array(6).fill(null);
    editingMembers.forEach(function (member) {
      const pokemon = pokemonList.find((entry) => String(entry.id) === String(member.pokemon_id));
      if (pokemon && Number(member.slot) >= 1 && Number(member.slot) <= 6) {
        slotPokemon[Number(member.slot) - 1] = pokemon;
      }
    });
    renderSlots();
    bootstrap.Modal.getOrCreateInstance(document.getElementById("teamModal")).show();
  }

  function showFormError(message) {
    const text = message || "The team could not be saved.";
    $("#teamFormError").text(text).removeClass("d-none");
    window.PokePlannerRest.showMessage(text, "danger");
  }

  function toggleTeamVisibility(team, button) {
    const makePublic = Number(team.is_public) !== 1;
    button.prop("disabled", true);
    window.PokePlannerTeamService.update(team.id, {
      user_id: Number(team.user_id),
      game_id: Number(team.game_id),
      name: team.name,
      is_public: makePublic,
    }).then(function () {
      window.PokePlannerRest.showMessage("Team is now " + (makePublic ? "public." : "private."), "success");
      return loadTeams();
    }).catch(function (error) {
      button.prop("disabled", false);
      window.PokePlannerRest.showMessage(error.message || "Team visibility could not be changed.", "danger");
    });
  }

  function runOperations(operations) {
    return operations.reduce((promise, operation) => promise.then(operation), Promise.resolve());
  }

  function saveEditedMembers(teamId, oldGeneration, newGeneration) {
    const existingBySlot = new Map(editingMembers.map((member) => [Number(member.slot), member]));
    const updates = [];
    const additions = [];
    const removals = [];

    slotPokemon.forEach(function (pokemon, index) {
      const slot = index + 1;
      const current = existingBySlot.get(slot);
      if (current && pokemon && String(current.pokemon_id) !== String(pokemon.id)) {
        updates.push(() => window.PokePlannerTeamMemberService.update(current.id, {
          team_id: Number(teamId),
          pokemon_id: Number(pokemon.id),
          slot: slot,
          nickname: null,
        }));
      } else if (!current && pokemon) {
        additions.push(() => window.PokePlannerTeamMemberService.add({
          team_id: Number(teamId),
          pokemon_id: Number(pokemon.id),
          slot: slot,
          nickname: null,
        }));
      } else if (current && !pokemon) {
        removals.push(() => window.PokePlannerTeamMemberService.remove(current.id));
      }
    });

    const updateTeam = () => window.PokePlannerTeamService.update(teamId, {
      name: $("#teamName").val(),
      game_id: Number($("#teamGame").val()),
      challenge: $("#teamChallenge").val(),
      is_public: $("#teamIsPublic").is(":checked"),
    });
    const memberOperations = updates.concat(additions, removals);
    if (newGeneration < oldGeneration) {
      return runOperations(memberOperations).then(updateTeam);
    }
    return updateTeam().then(() => runOperations(memberOperations));
  }

  function saveTeam(event) {
    event.preventDefault();
    $("#teamFormError").addClass("d-none").text("");
    if (!slotPokemon.some(Boolean)) {
      showFormError("A team must contain at least one Pokémon.");
      return;
    }

    const id = $("#teamId").val();
    const payload = {
      name: $("#teamName").val(),
      game_id: Number($("#teamGame").val()),
      challenge: $("#teamChallenge").val(),
      is_public: $("#teamIsPublic").is(":checked"),
    };
    const button = $("#saveTeamButton").prop("disabled", true);
    let request;

    if (id) {
      const oldGame = games.find((game) => String(game.id) === String(myTeams.find((team) => String(team.id) === String(id))?.game_id));
      const newGame = selectedGame();
      request = saveEditedMembers(id, Number(oldGame?.generation || 1), Number(newGame?.generation || 1));
    } else {
      payload.members = slotPokemon.reduce(function (members, pokemon, index) {
        if (pokemon) members.push({ pokemon_id: Number(pokemon.id), slot: index + 1, nickname: null });
        return members;
      }, []);
      request = window.PokePlannerTeamService.create(payload);
    }

    Promise.resolve(request).then(function () {
      bootstrap.Modal.getOrCreateInstance(document.getElementById("teamModal")).hide();
      window.PokePlannerRest.clearMessage();
      window.PokePlannerRest.showMessage(id ? "Team updated." : "Team created.", "success");
      return loadTeams();
    }).catch(function (error) {
      showFormError(error && error.message);
      if (id) loadTeams();
    }).finally(function () {
      button.prop("disabled", false);
    });
  }

  function init() {
    const user = window.PokePlannerAuth.getUser();
    pokemonPicker = window.PokePlannerPokemonPicker.create({
      panel: "#pokemonPickerPanel",
      title: "#pokemonPickerTitle",
      search: "#pokemonPickerSearch",
      message: "#pokemonPickerMessage",
      results: "#pokemonPickerResults",
    });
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
    $("#teamGame").off("change.teamsPage").on("change.teamsPage", handleGameChange);
    $("#teamPokemonSlots").off(".teamsPage")
      .on("click.teamsPage", "[data-slot-choose]", function () {
        showPokemonPicker($(this).attr("data-slot-choose"));
      })
      .on("click.teamsPage", "[data-slot-clear]", function () {
        slotPokemon[Number($(this).attr("data-slot-clear"))] = null;
        renderSlots();
      });
    $("#teamPickerBackButton").off("click.teamsPage").on("click.teamsPage", showTeamFields);
    $("#teamForm").off("submit.teamsPage").on("submit.teamsPage", saveTeam);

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
      } else if (action === "toggle-visibility" && team) {
        toggleTeamVisibility(team, button);
      } else if (action === "delete" && team && window.confirm("Delete this team and its members and comments?")) {
        button.prop("disabled", true);
        window.PokePlannerTeamService.remove(id).then(function () {
          window.PokePlannerRest.showMessage("Team deleted.", "success");
          return loadTeams();
        }).catch(function (error) {
          button.prop("disabled", false);
          window.PokePlannerRest.showMessage(error.message || "The team could not be deleted.", "danger");
        });
      }
    });

    loadTeams();
  }

  window.PokePlannerTeamsPage = { init: init };
})(jQuery, window);
