(function ($, window) {
  let currentTeam = null;
  let currentMembers = [];
  let availablePokemon = [];
  let canEditTeam = false;
  let canDeleteTeam = false;
  let currentGeneration = 9;
  let pokemonPicker = null;

  function spriteUrl(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

  function typeBadge(name) {
    if (!name) return $();
    const typeClass = String(name).toLowerCase().replace(/[^a-z0-9-]/g, "");
    return $("<span>").addClass("badge type-badge type-" + typeClass + " me-1").text(name);
  }

  function renderPickedPokemon(area, pokemon) {
    area.empty();
    if (!pokemon) {
      area.append($("<span>").addClass("small text-body-secondary").text("No Pokémon selected."));
      return;
    }
    const name = pokemon.name || pokemon.pokemon_name;
    area.append($('<img class="sprite-sm" width="36" height="36">')
      .attr({ src: spriteUrl(pokemon), alt: name }));
    area.append($("<span>").addClass("small").text(name));
  }

  function memberCard(member) {
    const col = $('<div class="col">');
    const card = $('<div class="card pokemon-card text-center h-100">');
    const body = $('<div class="card-body">')
      .append($("<span>").addClass("badge text-bg-secondary mb-1").text("Slot " + member.slot))
      .append("<br>")
      .append($('<img class="sprite-md" alt="">').attr("src", spriteUrl(member)).attr("alt", member.pokemon_name))
      .append($("<h3>").addClass("h6 mb-0").text(member.nickname || member.pokemon_name))
      .append($("<small>").addClass("text-body-secondary d-block mb-2").text(member.pokemon_name));
    body.append(typeBadge(member.type1_name));
    if (member.type2_name) body.append(typeBadge(member.type2_name));

    if (canEditTeam) {
      const form = $('<form class="member-form text-start mt-3">').attr({
        "data-member-id": member.id,
        "data-slot": member.slot,
        "data-selected-pokemon-id": member.pokemon_id,
      });
      form.append($("<label>").addClass("form-label small").text("Pokémon"));
      const preview = $('<div class="d-flex align-items-center gap-2 mb-2" data-picked-pokemon>');
      renderPickedPokemon(preview, {
        id: member.pokemon_id,
        name: member.pokemon_name,
        dex_number: member.dex_number,
        sprite_url: member.sprite_url,
      });
      form.append(preview);
      form.append($('<button type="button" class="btn btn-sm btn-outline-light mt-2" data-pokemon-picker-open>')
        .text("Change Pokémon"));
      const nicknameLabel = $("<label>").addClass("form-label small mt-3 d-block").attr("for", "memberNickname" + member.id).text("Nickname");
      form.append(nicknameLabel, $("<input>").attr({ id: "memberNickname" + member.id, type: "text", maxlength: 50 })
        .addClass("form-control bg-dark text-light border-secondary w-100").val(member.nickname || ""));
      form.append($('<div class="d-flex gap-2 mt-3">')
        .append($('<button type="submit" class="btn btn-sm btn-primary">').text("Save"))
        .append($('<button type="button" class="btn btn-sm btn-outline-danger" data-member-action="delete">')
          .attr("data-member-id", member.id)
          .prop("disabled", currentMembers.length <= 1)
          .text("Remove")));
      body.append(form);
    }

    return col.append(card.append(body));
  }

  function emptySlotCard(slot) {
    const col = $('<div class="col">');
    const card = $('<div class="card h-100">');
    const body = $('<div class="card-body">')
      .append($("<span>").addClass("badge text-bg-secondary mb-2").text("Slot " + slot))
      .append($("<p>").addClass("text-body-secondary small").text("Empty slot"));
    if (canEditTeam) {
      const form = $('<form class="add-member-form">').attr({
        "data-slot": slot,
        "data-selected-pokemon-id": "",
      });
      form.append($("<label>").addClass("form-label small").text("Pokémon"));
      const preview = $('<div class="d-flex align-items-center gap-2 mb-2" data-picked-pokemon>');
      renderPickedPokemon(preview, null);
      form.append(preview);
      form.append($('<button type="button" class="btn btn-sm btn-outline-light mt-2" data-pokemon-picker-open>')
        .text("Choose Pokémon"));
      form.append($("<label>").addClass("form-label small mt-3 d-block").attr("for", "newMemberNickname" + slot).text("Nickname"));
      form.append($("<input>").attr({ id: "newMemberNickname" + slot, type: "text", maxlength: 50 })
        .addClass("form-control bg-dark text-light border-secondary w-100").val(""));
      form.append($('<button type="submit" class="btn btn-sm btn-primary mt-2">').text("Add"));
      body.append(form);
    }
    return col.append(card.append(body));
  }

  function renderMembers() {
    const area = $("#analysisMembers").empty();
    const occupied = new Set(currentMembers.map((member) => Number(member.slot)));
    currentMembers.forEach(function (member) {
      area.append(memberCard(member));
    });
    if (canEditTeam) {
      for (let slot = 1; slot <= 6; slot++) {
        if (!occupied.has(slot)) area.append(emptySlotCard(slot));
      }
    }

    const slots = currentMembers.map((member) => member.slot);
    $("#swapMembersForm").toggleClass("d-none", !canEditTeam || slots.length < 2);
    ["#swapSlotA", "#swapSlotB"].forEach(function (selector) {
      const select = $(selector).empty();
      slots.forEach((slot) => select.append($("<option>").val(slot).text("Slot " + slot)));
    });
    $("#analysisMemberCount").text(currentMembers.length + " / 6");
    $("#analysisMemberRuleMessage")
      .text("A team must contain at least one Pokémon. Add another before removing this one.")
      .toggleClass("d-none", !canEditTeam || currentMembers.length !== 1);
  }

  function renderAnalysis(analysis) {
    const rows = $("#analysisTypeRows").empty();
    analysis.types.forEach(function (result) {
      const row = $("<tr>");
      row.append($("<td>").addClass("text-start").append(typeBadge(result.type)));
      row.append($("<td>").text(result.weak_count));
      row.append($("<td>").text(result.resist_count));
      row.append($("<td>").text(result.immune_count));
      row.append($("<td>").text(result.neutral_count));
      row.append($("<td>").text(result.strongest_multiplier === null ? "—" : result.strongest_multiplier + "×"));
      rows.append(row);
    });

    const warnings = $("#analysisWarnings").empty();
    analysis.warnings.forEach(function (warning) {
      warnings.append($("<div>").addClass("alert alert-warning py-2").text(warning.message));
    });
    if (!analysis.warnings.length) {
      warnings.append($("<p>").addClass("text-body-secondary small").text("No team-wide warnings."));
    }
    $("#analysisWarningCount").text(analysis.warnings.length);

    if (window.Highcharts) {
      window.Highcharts.chart("analysisChart", {
        chart: { type: "bar", height: 480 },
        title: { text: null },
        xAxis: { categories: analysis.types.map((result) => result.type), title: { text: null } },
        yAxis: { min: 0, title: { text: "Team members" }, allowDecimals: false },
        tooltip: { shared: true },
        credits: { enabled: false },
        series: [
          { name: "Weak", data: analysis.types.map((result) => result.weak_count), color: "#e74c3c" },
          { name: "Resist", data: analysis.types.map((result) => result.resist_count), color: "#3498db" },
          { name: "Immune", data: analysis.types.map((result) => result.immune_count), color: "#2ecc71" },
        ],
      });
    }
  }

  function commentItem(comment) {
    const user = window.PokePlannerAuth.getUser();
    const isAuthor = Boolean(user) && Number(user.id) === Number(comment.user_id);
    const canDelete = isAuthor || Boolean(user && user.role === "admin");
    const item = $('<li class="d-flex gap-3 mb-3">').attr("data-comment-id", comment.id);
    const content = $('<div class="flex-grow-1">');
    content.append($("<div>").append($("<strong>").text(comment.username || "Trainer"))
      .append($("<small>").addClass("text-body-secondary").text(" · " + (comment.created_at || ""))));
    content.append($("<p>").addClass("comment-body mb-1").text(comment.body));
    if (isAuthor || canDelete) {
      const actions = $('<div class="d-flex gap-2">');
      if (isAuthor) {
        actions.append($('<button type="button" class="btn btn-sm btn-outline-secondary" data-comment-action="edit">').text("Edit"));
      }
      if (canDelete) {
        actions.append($('<button type="button" class="btn btn-sm btn-outline-danger" data-comment-action="delete">').text("Delete"));
      }
      content.append(actions);
    }
    return item.append(content);
  }

  function renderComments(comments) {
    const list = $("#teamComments").empty();
    if (!comments.length) {
      list.append($("<li>").addClass("text-body-secondary mb-3").text("No comments yet."));
    } else {
      comments.forEach((comment) => list.append(commentItem(comment)));
    }
    const signedIn = Boolean(window.PokePlannerAuth.getUser());
    const isPublic = Number(currentTeam.is_public) === 1;
    $("#commentForm").toggleClass("d-none", !signedIn || !isPublic);
    $("#commentLoginPrompt").toggleClass("d-none", signedIn || !isPublic);
    $("#commentPrivatePrompt").toggleClass("d-none", !signedIn || isPublic);
  }

  function loadAnalysis() {
    currentTeam = null;
    currentMembers = [];
    canEditTeam = false;
    canDeleteTeam = false;
    $("#analysisDeleteTeamButton, #analysisPokemonPickerPanel").addClass("d-none");
    const teamId = window.sessionStorage.getItem("pokeplanner_selected_team");
    if (!teamId) {
      $("#analysisLoading").addClass("d-none");
      $("#analysisError").text("Choose a team from the Teams page to view its analysis.").removeClass("d-none");
      return;
    }

    $("#analysisLoading").removeClass("d-none").text("Loading team...");
    $("#analysisError").addClass("d-none").empty();
    $("#analysisContent").addClass("d-none");
    Promise.all([
      window.PokePlannerTeamService.getById(teamId),
      window.PokePlannerTeamMemberService.getByTeam(teamId),
      window.PokePlannerTeamService.getAnalysis(teamId),
      window.PokePlannerCommentService.getByTeam(teamId),
      window.PokePlannerPokemonService.getAll(),
      window.PokePlannerGameService.getAll(),
    ]).then(function (results) {
      const team = results[0];
      currentTeam = team;
      currentMembers = results[1];
      availablePokemon = results[4];
      const game = results[5].find((entry) => String(entry.id) === String(team.game_id));
      currentGeneration = game ? Number(game.generation) : 9;
      const user = window.PokePlannerAuth.getUser();
      canEditTeam = Boolean(user) && Number(user.id) === Number(team.user_id);
      canDeleteTeam = Boolean(user) && user.role === "admin" && Number(user.id) !== Number(team.user_id);

      $("#analysisTeamName").text(team.name);
      $("#analysisTrainer").text(team.username || "Trainer");
      $("#analysisGame").text(team.game_name || "");
      $("#analysisChallenge").text(team.challenge || "—");
      $("#analysisVisibility").text(Number(team.is_public) ? "Public" : "Private");
      $("#analysisDescription").text(team.description || "—");
      $("#analysisChallengeBadge").toggleClass("d-none", !team.challenge).text(team.challenge || "");
      $("#analysisDeleteTeamButton").toggleClass("d-none", !canDeleteTeam);
      $("#analysisLoading").addClass("d-none");
      $("#analysisContent").removeClass("d-none");
      renderMembers();
      renderAnalysis(results[2]);
      renderComments(results[3]);
    }).catch(function (error) {
      $("#analysisLoading").addClass("d-none");
      $("#analysisError").text(error && error.message
        ? error.message
        : "This team could not be loaded. It may be private or unavailable.").removeClass("d-none");
    });
  }

  function refresh() {
    loadAnalysis();
  }

  function init() {
    pokemonPicker = window.PokePlannerPokemonPicker.create({
      panel: "#analysisPokemonPickerPanel",
      title: "#analysisPokemonPickerTitle",
      search: "#analysisPokemonPickerSearch",
      message: "#analysisPokemonPickerMessage",
      results: "#analysisPokemonPickerResults",
      close: "#analysisPokemonPickerClose",
    });
    $("#analysisMembers").off(".analysisPage")
      .on("click.analysisPage", "[data-pokemon-picker-open]", function () {
        if (!canEditTeam) return;
        const form = $(this).closest("form");
        pokemonPicker.open({
          pokemon: availablePokemon,
          generation: currentGeneration,
          selectedId: form.attr("data-selected-pokemon-id"),
          title: "Choose Pokémon for slot " + form.attr("data-slot"),
          onSelect: function (pokemon) {
            form.attr("data-selected-pokemon-id", pokemon.id);
            renderPickedPokemon(form.find("[data-picked-pokemon]"), pokemon);
          },
        });
      })
      .on("submit.analysisPage", ".member-form", function (event) {
        event.preventDefault();
        const form = $(this);
        const id = form.attr("data-member-id");
        const member = currentMembers.find((entry) => String(entry.id) === String(id));
        const pokemonId = form.attr("data-selected-pokemon-id");
        if (!member || !pokemonId) {
          window.PokePlannerRest.showMessage("Choose a Pokémon before saving.", "warning");
          return;
        }
        window.PokePlannerTeamMemberService.update(id, {
          team_id: currentTeam.id,
          pokemon_id: Number(pokemonId),
          slot: Number(member.slot),
          nickname: form.find("input").val(),
        }).then(refresh);
      })
      .on("submit.analysisPage", ".add-member-form", function (event) {
        event.preventDefault();
        const form = $(this);
        const pokemonId = form.attr("data-selected-pokemon-id");
        if (!pokemonId) {
          window.PokePlannerRest.showMessage("Choose a Pokémon before adding it.", "warning");
          return;
        }
        window.PokePlannerTeamMemberService.add({
          team_id: currentTeam.id,
          pokemon_id: Number(pokemonId),
          slot: Number(form.attr("data-slot")),
          nickname: form.find("input").val(),
        }).then(refresh);
      })
      .on("click.analysisPage", "[data-member-action='delete']", function () {
        if (currentMembers.length <= 1) {
          window.PokePlannerRest.showMessage("A team must contain at least one Pokémon.", "warning");
          return;
        }
        const id = $(this).attr("data-member-id");
        if (!window.confirm("Remove this Pokémon from the team?")) return;
        window.PokePlannerTeamMemberService.remove(id).then(refresh);
      });

    $("#analysisDeleteTeamButton").off("click.analysisPage").on("click.analysisPage", function () {
      if (!currentTeam || !canDeleteTeam || !window.confirm("Delete this team and its members and comments?")) return;
      const button = $(this).prop("disabled", true);
      window.PokePlannerTeamService.remove(currentTeam.id).then(function () {
        window.sessionStorage.removeItem("pokeplanner_selected_team");
        window.PokePlannerRest.showMessage("Team deleted.", "success");
        window.location.hash = "#teams";
      }).catch(function (error) {
        window.PokePlannerRest.showMessage(error.message || "The team could not be deleted.", "danger");
        button.prop("disabled", false);
      });
    });

    $("#swapMembersForm").off("submit.analysisPage").on("submit.analysisPage", function (event) {
      event.preventDefault();
      window.PokePlannerTeamMemberService.swap(
        currentTeam.id,
        Number($("#swapSlotA").val()),
        Number($("#swapSlotB").val()),
      ).then(refresh);
    });

    $("#commentForm").off("submit.analysisPage").on("submit.analysisPage", function (event) {
      event.preventDefault();
      const body = $("#commentBody").val();
      window.PokePlannerCommentService.create({ team_id: currentTeam.id, body: body })
        .then(function () {
          $("#commentBody").val("");
          return window.PokePlannerCommentService.getByTeam(currentTeam.id);
        }).then(renderComments);
    });

    $("#teamComments").off(".analysisPage")
      .on("click.analysisPage", "[data-comment-action='edit']", function () {
        const item = $(this).closest("[data-comment-id]");
        const id = item.attr("data-comment-id");
        const comment = item.find(".comment-body").text();
        const form = $("<form>").addClass("comment-edit-form");
        form.append($("<textarea>").addClass("form-control mb-2").attr({ rows: 3, maxlength: 1000 }).val(comment));
        form.append($('<button type="submit" class="btn btn-sm btn-primary me-2">').text("Save"));
        form.append($('<button type="button" class="btn btn-sm btn-secondary" data-comment-action="cancel">').text("Cancel"));
        item.find(".comment-body, [data-comment-action]").addClass("d-none");
        item.find(".flex-grow-1").append(form);
        form.data("commentId", id);
      })
      .on("click.analysisPage", "[data-comment-action='cancel']", function () {
        const item = $(this).closest("[data-comment-id]");
        item.find(".comment-body, [data-comment-action]").removeClass("d-none");
        item.find(".comment-edit-form").remove();
      })
      .on("submit.analysisPage", ".comment-edit-form", function (event) {
        event.preventDefault();
        const form = $(this);
        const item = form.closest("[data-comment-id]");
        window.PokePlannerCommentService.update(form.data("commentId"), {
          body: form.find("textarea").val(),
        }).then(function () {
          return window.PokePlannerCommentService.getByTeam(currentTeam.id);
        }).then(renderComments);
      })
      .on("click.analysisPage", "[data-comment-action='delete']", function () {
        const id = $(this).closest("[data-comment-id]").attr("data-comment-id");
        if (!window.confirm("Delete this comment?")) return;
        window.PokePlannerCommentService.remove(id).then(function () {
          return window.PokePlannerCommentService.getByTeam(currentTeam.id);
        }).then(renderComments);
      });

    loadAnalysis();
  }

  window.PokePlannerAnalysisPage = { init: init };
})(jQuery, window);
