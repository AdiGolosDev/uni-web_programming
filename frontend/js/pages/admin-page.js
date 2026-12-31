(function ($, window) {
  const services = {
    users: window.PokePlannerUserService,
    games: window.PokePlannerGameService,
    types: window.PokePlannerTypeService,
    pokemon: window.PokePlannerPokemonService,
    effectiveness: window.PokePlannerTypeEffectivenessService,
    teams: window.PokePlannerTeamService,
    comments: window.PokePlannerCommentService,
    teamMembers: window.PokePlannerTeamMemberService,
  };
  const tableConfig = {
    users: { table: "#adminUsersTable", rows: "#adminUsersRows", error: "#usersError", columns: 5, empty: "No users found." },
    games: { table: "#adminGamesTable", rows: "#adminGamesRows", error: "#gamesError", columns: 4, empty: "No games found." },
    types: { table: "#adminTypesTable", rows: "#adminTypesRows", error: "#typesError", columns: 2, empty: "No types found." },
    pokemon: { table: "#adminPokemonTable", rows: "#adminPokemonRows", error: "#pokemonError", columns: 12, empty: "No Pokémon found." },
    effectiveness: { table: "#adminEffectivenessTable", rows: "#adminEffectivenessRows", error: "#effectivenessError", columns: 4, empty: "No type matchups found." },
    teams: { table: "#adminTeamsTable", rows: "#adminTeamsRows", error: "#teamsError", columns: 6, empty: "No teams found." },
    comments: { table: "#adminCommentsTable", rows: "#adminCommentsRows", error: "#commentsError", columns: 6, empty: "No comments found." },
    teamMembers: { table: "#adminTeamMembersTable", rows: "#adminTeamMembersRows", error: "#teamMembersError", columns: 4, empty: "No team members found." },
  };
  const labels = {
    users: "user",
    games: "game",
    types: "type",
    pokemon: "Pokémon",
    effectiveness: "type matchup",
    teams: "team",
    comments: "comment",
    teamMembers: "team member",
  };
  const loaded = {};
  Object.keys(tableConfig).forEach(function (kind) {
    loaded[kind] = false;
  });
  let records = {};
  let typeOptions = null;
  let activeKind = null;
  let activeRecord = null;
  let entityModal = null;

  function showMessage(message, type) {
    if (window.toastr && typeof window.toastr[type] === "function") {
      window.toastr[type](message);
    } else {
      window.PokePlannerRest.showMessage(message, type === "error" ? "danger" : type);
    }
  }

  function errorMessage(error) {
    if (error && error.status === 403) {
      return "You are not allowed to perform this action.";
    }
    return error && error.message ? error.message : "The request could not be completed.";
  }

  function showPanelError(kind, error) {
    $(tableConfig[kind].error).text(errorMessage(error)).removeClass("d-none");
  }

  function clearPanelError(kind) {
    $(tableConfig[kind].error).addClass("d-none").text("");
  }

  function prepareTable(kind) {
    const config = tableConfig[kind];
    const table = $(config.table);
    const initialized = Boolean($.fn.DataTable && $.fn.DataTable.isDataTable(table[0]));
    if (initialized) {
      table.DataTable().clear();
    } else {
      $(config.rows).empty();
    }
    return initialized;
  }

  function startTable(kind, initialized, rows) {
    const config = tableConfig[kind];
    const table = $(config.table);
    if (!$.fn.DataTable) {
      $(config.rows).empty().append(rows);
      return;
    }
    if (initialized) {
      table.DataTable().rows.add(rows).draw();
      return;
    }
    $(config.rows).empty().append(rows);
    table.DataTable({
      pageLength: 10,
      order: [[0, "asc"]],
      language: { emptyTable: config.empty },
    });
  }

  function actionButton(kind, record, action, label) {
    const button = $("<button>")
      .attr({
        type: "button",
        "data-admin-kind": kind,
        "data-record-id": record.id,
      })
      .addClass("btn btn-sm " + (action === "delete" ? "btn-outline-danger" : "btn-outline-secondary") + " admin-row-" + action)
      .text(label);
    if (kind === "effectiveness") {
      button.attr({
        "data-attacker-id": record.attacker_type_id,
        "data-defender-id": record.defender_type_id,
      });
    }
    return button;
  }

  function actionCell(kind, record, options) {
    options = options || {};
    const cell = $("<td>").addClass("text-nowrap");
    if (options.edit) cell.append(actionButton(kind, record, "edit", "Edit"));
    if (options.delete) {
      if (options.edit) cell.append(" ");
      cell.append(actionButton(kind, record, "delete", "Delete"));
    }
    return cell;
  }

  function renderUsers(users) {
    const initialized = prepareTable("users");
    const rows = [];
    users.forEach(function (user) {
      const row = $("<tr>");
      row.append($("<td>").text(user.username || ""));
      row.append($("<td>").text(user.email || ""));
      row.append($("<td>").text(user.role || ""));
      row.append($("<td>").text(user.created_at || ""));
      const isCurrentUser = Number(user.id) === Number(window.PokePlannerAuth.getUser().id);
      row.append(actionCell("users", user, { edit: true, delete: !isCurrentUser }));
      rows.push(row[0]);
    });
    startTable("users", initialized, rows);
  }

  function renderGames(games) {
    const initialized = prepareTable("games");
    const rows = [];
    games.forEach(function (game) {
      const row = $("<tr>");
      row.append($("<td>").text(game.name || ""));
      row.append($("<td>").text(String(game.generation)));
      row.append($("<td>").text(game.release_year || ""));
      row.append(actionCell("games", game, { edit: true, delete: true }));
      rows.push(row[0]);
    });
    startTable("games", initialized, rows);
  }

  function renderTypes(types) {
    const initialized = prepareTable("types");
    const rows = [];
    types.forEach(function (type) {
      const row = $("<tr>");
      row.append($("<td>").text(type.name || ""));
      row.append(actionCell("types", type, { edit: true, delete: true }));
      rows.push(row[0]);
    });
    startTable("types", initialized, rows);
  }

  function renderPokemon(pokemonList) {
    const initialized = prepareTable("pokemon");
    const rows = [];
    pokemonList.forEach(function (pokemon) {
      const row = $("<tr>");
      row.append($("<td>").text(String(pokemon.dex_number)));
      row.append($("<td>").text(pokemon.name || ""));
      row.append($("<td>").text(String(pokemon.generation)));
      row.append($("<td>").text(pokemon.type1_name || ""));
      row.append($("<td>").text(pokemon.type2_name || ""));
      ["hp", "attack", "defense", "sp_atk", "sp_def", "speed"].forEach(function (stat) {
        row.append($("<td>").text(String(pokemon[stat])));
      });
      row.append(actionCell("pokemon", pokemon, { edit: true, delete: true }));
      rows.push(row[0]);
    });
    startTable("pokemon", initialized, rows);
  }

  function getTypeName(typeId) {
    const type = (typeOptions || records.types || []).find(function (entry) {
      return Number(entry.id) === Number(typeId);
    });
    return type ? type.name : "Type #" + typeId;
  }

  function renderEffectiveness(matchups) {
    const initialized = prepareTable("effectiveness");
    const rows = [];
    matchups.forEach(function (matchup) {
      const row = $("<tr>");
      row.append($("<td>").text(getTypeName(matchup.attacker_type_id)));
      row.append($("<td>").text(getTypeName(matchup.defender_type_id)));
      row.append($("<td>").text(String(Number(matchup.multiplier)) + "x"));
      row.append(actionCell("effectiveness", matchup, { edit: true, delete: true }));
      rows.push(row[0]);
    });
    startTable("effectiveness", initialized, rows);
  }

  function renderTeams(teams) {
    const initialized = prepareTable("teams");
    const rows = [];
    teams.forEach(function (team) {
      const row = $("<tr>");
      row.append($("<td>").text(team.name || ""));
      row.append($("<td>").text(String(team.user_id)));
      row.append($("<td>").text(String(team.game_id)));
      row.append($("<td>").text(team.challenge || ""));
      row.append($("<td>").text(Number(team.is_public) === 1 ? "Public" : "Private"));
      row.append(actionCell("teams", team, { delete: true }));
      rows.push(row[0]);
    });
    startTable("teams", initialized, rows);
  }

  function renderComments(comments) {
    const initialized = prepareTable("comments");
    const rows = [];
    comments.forEach(function (comment) {
      const row = $("<tr>");
      row.append($("<td>").text(String(comment.id)));
      row.append($("<td>").text(String(comment.team_id)));
      row.append($("<td>").text(String(comment.user_id)));
      row.append($("<td>").text(comment.body || ""));
      row.append($("<td>").text(comment.created_at || ""));
      row.append(actionCell("comments", comment, { delete: true }));
      rows.push(row[0]);
    });
    startTable("comments", initialized, rows);
  }

  function renderTeamMembers(members) {
    const initialized = prepareTable("teamMembers");
    const rows = [];
    members.forEach(function (member) {
      const row = $("<tr>");
      row.append($("<td>").text(String(member.team_id)));
      row.append($("<td>").text(String(member.slot)));
      row.append($("<td>").text(String(member.pokemon_id)));
      row.append($("<td>").text(member.nickname || ""));
      rows.push(row[0]);
    });
    startTable("teamMembers", initialized, rows);
  }

  function renderEntity(kind, items) {
    if (kind === "users") renderUsers(items);
    if (kind === "games") renderGames(items);
    if (kind === "types") renderTypes(items);
    if (kind === "pokemon") renderPokemon(items);
    if (kind === "effectiveness") renderEffectiveness(items);
    if (kind === "teams") renderTeams(items);
    if (kind === "comments") renderComments(items);
    if (kind === "teamMembers") renderTeamMembers(items);
  }

  function loadEntity(kind, force) {
    if (loaded[kind] && !force) {
      return $.Deferred().resolve(records[kind]).promise();
    }
    clearPanelError(kind);
    const request = kind === "effectiveness"
      ? getTypeOptions().then(function () {
        return services[kind].getAll();
      })
      : services[kind].getAll();
    return request.then(function (items) {
      records[kind] = items;
      loaded[kind] = true;
      if (kind === "types") typeOptions = items;
      renderEntity(kind, items);
      return items;
    }).catch(function (error) {
      loaded[kind] = false;
      showPanelError(kind, error);
    });
  }

  function getTypeOptions() {
    if (typeOptions) return $.Deferred().resolve(typeOptions).promise();
    return services.types.getAll().then(function (types) {
      typeOptions = types;
      return types;
    });
  }

  function populateTypeSelect(selector, types, allowEmpty) {
    const select = $(selector).empty();
    if (allowEmpty) {
      select.append($("<option>").val("").text("No second type"));
    } else {
      select.append($("<option>").val("").text("Select a type"));
    }
    types.forEach(function (type) {
      select.append($("<option>").val(type.id).text(type.name));
    });
  }

  function openForm(kind, record, types) {
    activeKind = kind;
    activeRecord = record || null;
    const isEdit = Boolean(record);
    window.PokePlannerFormValidation.reset("#adminEntityForm");
    $("#adminFormError").addClass("d-none").text("");
    $("#adminPokemonImportMessage").addClass("d-none").text("");
    $("#adminUserFields, #adminGameFields, #adminTypeFields, #adminPokemonFields, #adminEffectivenessFields")
      .addClass("d-none")
      .find(":input")
      .prop("disabled", true);
    $("#adminEntityModalTitle").text((isEdit ? "Edit " : "Add ") + labels[kind]);
    $("#adminEntitySave").text(isEdit ? "Save changes" : "Create");

    if (kind === "users") {
      const ownAccount = isEdit && Number(record.id) === Number(window.PokePlannerAuth.getUser().id);
      $("#adminUserFields").removeClass("d-none").find(":input").prop("disabled", false);
      $("#adminUserPasswordGroup").toggleClass("d-none", isEdit);
      $("#adminUserPassword").prop("required", !isEdit);
      $("#adminUserRoleGroup").toggleClass("d-none", ownAccount);
      $("#adminUserRoleReadonlyGroup").toggleClass("d-none", !ownAccount);
      if (record) {
        $("#adminUserUsername").val(record.username || "");
        $("#adminUserEmail").val(record.email || "");
        $("#adminUserRole").val(record.role || "trainer");
        $("#adminUserRoleReadonly").text(record.role || "");
      } else {
        $("#adminUserRole").val("trainer");
      }
    } else if (kind === "games") {
      $("#adminGameFields").removeClass("d-none").find(":input").prop("disabled", false);
      if (record) {
        $("#adminGameName").val(record.name || "");
        $("#adminGameGeneration").val(record.generation);
        $("#adminGameReleaseYear").val(record.release_year || "");
      }
    } else if (kind === "types") {
      $("#adminTypeFields").removeClass("d-none").find(":input").prop("disabled", false);
      if (record) $("#adminTypeName").val(record.name || "");
    } else if (kind === "pokemon") {
      populateTypeSelect("#adminPokemonType1", types, false);
      populateTypeSelect("#adminPokemonType2", types, true);
      $("#adminPokemonFields").removeClass("d-none").find(":input").prop("disabled", false);
      if (record) {
        $("#adminPokemonDexNumber").val(record.dex_number);
        $("#adminPokemonName").val(record.name || "");
        $("#adminPokemonGeneration").val(record.generation);
        $("#adminPokemonType1").val(record.type1_id);
        $("#adminPokemonType2").val(record.type2_id || "");
        $("#adminPokemonSpriteUrl").val(record.sprite_url || "");
        $("#adminPokemonHp").val(record.hp);
        $("#adminPokemonAttack").val(record.attack);
        $("#adminPokemonDefense").val(record.defense);
        $("#adminPokemonSpAtk").val(record.sp_atk);
        $("#adminPokemonSpDef").val(record.sp_def);
        $("#adminPokemonSpeed").val(record.speed);
      }
    } else if (kind === "effectiveness") {
      populateTypeSelect("#adminEffectivenessAttacker", types, false);
      populateTypeSelect("#adminEffectivenessDefender", types, false);
      $("#adminEffectivenessFields").removeClass("d-none").find(":input").prop("disabled", false);
      if (record) {
        $("#adminEffectivenessAttacker").val(record.attacker_type_id).prop("disabled", true);
        $("#adminEffectivenessDefender").val(record.defender_type_id).prop("disabled", true);
        $("#adminEffectivenessMultiplier").val(String(Number(record.multiplier)));
      }
    }

    entityModal.show();
  }

  function openEntityForm(kind, record) {
    if (kind === "pokemon" || kind === "effectiveness") {
      getTypeOptions().then(function (types) {
        openForm(kind, record, types);
      }).catch(function (error) {
        showPanelError("types", error);
      });
      return;
    }
    openForm(kind, record);
  }

  function saveUser() {
    const username = $("#adminUserUsername").val().trim();
    const email = $("#adminUserEmail").val().trim();
    const role = $("#adminUserRole").val();
    if (!activeRecord) {
      return services.users.create({
        username: username,
        email: email,
        password: $("#adminUserPassword").val(),
        role: role,
      });
    }
    return services.users.update(activeRecord.id, { username: username, email: email })
      .then(function (updatedUser) {
        if (role !== activeRecord.role) {
          return services.users.changeRole(activeRecord.id, role);
        }
        return updatedUser;
      });
  }

  function saveGame() {
    const game = {
      name: $("#adminGameName").val().trim(),
      generation: Number($("#adminGameGeneration").val()),
      release_year: $("#adminGameReleaseYear").val() ? Number($("#adminGameReleaseYear").val()) : null,
    };
    return activeRecord
      ? services.games.update(activeRecord.id, game)
      : services.games.create(game);
  }

  function saveType() {
    const type = { name: $("#adminTypeName").val().trim() };
    return activeRecord
      ? services.types.update(activeRecord.id, type)
      : services.types.create(type);
  }

  function savePokemon() {
    const pokemon = {
      dex_number: Number($("#adminPokemonDexNumber").val()),
      name: $("#adminPokemonName").val().trim(),
      generation: Number($("#adminPokemonGeneration").val()),
      type1_id: Number($("#adminPokemonType1").val()),
      type2_id: $("#adminPokemonType2").val() || null,
      sprite_url: $("#adminPokemonSpriteUrl").val().trim() || null,
      hp: Number($("#adminPokemonHp").val()),
      attack: Number($("#adminPokemonAttack").val()),
      defense: Number($("#adminPokemonDefense").val()),
      sp_atk: Number($("#adminPokemonSpAtk").val()),
      sp_def: Number($("#adminPokemonSpDef").val()),
      speed: Number($("#adminPokemonSpeed").val()),
    };
    return activeRecord
      ? services.pokemon.update(activeRecord.id, pokemon)
      : services.pokemon.create(pokemon);
  }

  function saveEffectiveness() {
    const multiplier = Number($("#adminEffectivenessMultiplier").val());
    if (activeRecord) {
      return services.effectiveness.update(activeRecord.attacker_type_id, activeRecord.defender_type_id, {
        multiplier: multiplier,
      });
    }
    return services.effectiveness.create({
      attacker_type_id: Number($("#adminEffectivenessAttacker").val()),
      defender_type_id: Number($("#adminEffectivenessDefender").val()),
      multiplier: multiplier,
    });
  }

  function saveForm() {
    if (!activeKind) return;
    $("#adminEntitySave").prop("disabled", true);
    const saveMethods = {
      users: saveUser,
      games: saveGame,
      types: saveType,
      pokemon: savePokemon,
      effectiveness: saveEffectiveness,
    };
    saveMethods[activeKind]().then(function () {
      const savedKind = activeKind;
      entityModal.hide();
      showMessage("Changes saved.", "success");
      if (savedKind === "types") typeOptions = null;
      loadEntity(savedKind, true);
    }).catch(function (error) {
      const message = errorMessage(error);
      $("#adminFormError").text(message).removeClass("d-none");
      if (error && error.status === 403) {
        window.PokePlannerRest.showMessage(message, "danger");
      }
    }).always(function () {
      $("#adminEntitySave").prop("disabled", false);
    });
  }

  function removalRequest(kind, record) {
    if (kind === "effectiveness") {
      return services.effectiveness.remove(record.attacker_type_id, record.defender_type_id);
    }
    return services[kind].remove(record.id);
  }

  function removeRecord(kind, record) {
    const message = kind === "teams"
      ? "Delete this team and all its members and comments? This cannot be undone."
      : "Delete this " + labels[kind] + "? This cannot be undone.";
    if (!window.confirm(message)) return;
    removalRequest(kind, record).then(function () {
      showMessage("Deleted successfully.", "success");
      if (kind === "types") typeOptions = null;
      if (kind === "teams") {
        loadEntity("teams", true);
        if (loaded.comments) loadEntity("comments", true);
        if (loaded.teamMembers) loadEntity("teamMembers", true);
      } else {
        loadEntity(kind, true);
      }
    }).catch(function (error) {
      showPanelError(kind, error);
      if (error && error.status === 403) {
        window.PokePlannerRest.showMessage(errorMessage(error), "danger");
      }
    });
  }

  function showImportMessage(message, isError) {
    $("#adminPokemonImportMessage")
      .toggleClass("alert-danger", Boolean(isError))
      .toggleClass("alert-info", !isError)
      .text(message)
      .removeClass("d-none");
  }

  function importPokemon() {
    const dexNumber = $("#adminPokemonDexNumber").val();
    if (!dexNumber) {
      showImportMessage("Enter a Pokédex number first.", true);
      return;
    }
    $("#adminPokemonFields input:not(#adminPokemonDexNumber)").val("");
    $("#adminPokemonType1, #adminPokemonType2").val("");
    const button = $("#adminPokemonImport").prop("disabled", true);
    showImportMessage("Loading Pokémon details…", false);
    services.pokemon.previewByDexNumber(dexNumber).then(function (pokemon) {
      $("#adminPokemonDexNumber").val(pokemon.dex_number);
      $("#adminPokemonName").val(pokemon.name);
      $("#adminPokemonGeneration").val(pokemon.generation);
      $("#adminPokemonType1").val(pokemon.type1_id);
      $("#adminPokemonType2").val(pokemon.type2_id || "");
      $("#adminPokemonSpriteUrl").val(pokemon.sprite_url || "");
      $("#adminPokemonHp").val(pokemon.hp);
      $("#adminPokemonAttack").val(pokemon.attack);
      $("#adminPokemonDefense").val(pokemon.defense);
      $("#adminPokemonSpAtk").val(pokemon.sp_atk);
      $("#adminPokemonSpDef").val(pokemon.sp_def);
      $("#adminPokemonSpeed").val(pokemon.speed);
      showImportMessage("Fields filled from PokéAPI. Review them, then use Create to save.", false);
    }).catch(function (error) {
      showImportMessage(errorMessage(error), true);
    }).always(function () {
      button.prop("disabled", false);
    });
  }

  function findRecord(kind, id, attackerId, defenderId) {
    const items = records[kind] || [];
    if (kind === "effectiveness") {
      return items.find(function (item) {
        return Number(item.attacker_type_id) === Number(attackerId)
          && Number(item.defender_type_id) === Number(defenderId);
      });
    }
    return items.find(function (item) {
      return Number(item.id) === Number(id);
    });
  }

  function init() {
    entityModal = bootstrap.Modal.getOrCreateInstance(document.getElementById("adminEntityModal"));
    $("#adminTabs").off(".adminPage").on("shown.bs.tab.adminPage", "[data-admin-entity]", function () {
      loadEntity($(this).attr("data-admin-entity"), true);
    });
    $("#addAdminUser").off("click.adminPage").on("click.adminPage", function () {
      openEntityForm("users");
    });
    $("#addAdminGame").off("click.adminPage").on("click.adminPage", function () {
      openEntityForm("games");
    });
    $("#addAdminType").off("click.adminPage").on("click.adminPage", function () {
      openEntityForm("types");
    });
    $("#addAdminPokemon").off("click.adminPage").on("click.adminPage", function () {
      openEntityForm("pokemon");
    });
    $("#addAdminEffectiveness").off("click.adminPage").on("click.adminPage", function () {
      openEntityForm("effectiveness");
    });
    $("#adminPokemonImport").off("click.adminPage").on("click.adminPage", importPokemon);
    window.PokePlannerFormValidation.attach("#adminEntityForm", window.PokePlannerFormValidation.RULES.admin, saveForm);

    $("#adminTabContent").off(".adminPage")
      .on("click.adminPage", ".admin-row-edit", function () {
        const kind = $(this).attr("data-admin-kind");
        const record = findRecord(
          kind,
          Number($(this).attr("data-record-id")),
          Number($(this).attr("data-attacker-id")),
          Number($(this).attr("data-defender-id")),
        );
        if (record) openEntityForm(kind, record);
      })
      .on("click.adminPage", ".admin-row-delete", function () {
        const kind = $(this).attr("data-admin-kind");
        const record = findRecord(
          kind,
          Number($(this).attr("data-record-id")),
          Number($(this).attr("data-attacker-id")),
          Number($(this).attr("data-defender-id")),
        );
        if (record) removeRecord(kind, record);
      });

    const activeEntity = $("#adminTabs [data-admin-entity].active").attr("data-admin-entity") || "users";
    loadEntity(activeEntity, true);
  }

  window.PokePlannerAdminPage = { init: init };
})(jQuery, window);
