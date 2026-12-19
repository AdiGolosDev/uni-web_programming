(function ($, window) {
  const services = {
    users: window.PokePlannerUserService,
    games: window.PokePlannerGameService,
    types: window.PokePlannerTypeService,
  };
  const tableConfig = {
    users: {
      table: "#adminUsersTable",
      rows: "#adminUsersRows",
      error: "#usersError",
      columns: 5,
      empty: "No users found.",
    },
    games: {
      table: "#adminGamesTable",
      rows: "#adminGamesRows",
      error: "#gamesError",
      columns: 4,
      empty: "No games found.",
    },
    types: {
      table: "#adminTypesTable",
      rows: "#adminTypesRows",
      error: "#typesError",
      columns: 2,
      empty: "No types found.",
    },
  };
  const loaded = { users: false, games: false, types: false };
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
    const config = tableConfig[kind];
    $(config.error).text(errorMessage(error)).removeClass("d-none");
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

  function startTable(kind, emptyMessage, initialized, rows) {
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
      language: { emptyTable: emptyMessage },
    });
  }

  function actionButton(kind, id, action, label) {
    return $("<button>")
      .attr({
        type: "button",
        "data-admin-kind": kind,
        "data-record-id": id,
      })
      .addClass("btn btn-sm " + (action === "delete" ? "btn-outline-danger" : "btn-outline-secondary") + " admin-row-" + action)
      .text(label);
  }

  function actionCell(kind, record) {
    const cell = $("<td>").addClass("text-nowrap");
    cell.append(actionButton(kind, record.id, "edit", "Edit"));
    if (kind === "users" && Number(record.id) === Number(window.PokePlannerAuth.getUser().id)) {
      cell.append($("<span>").addClass("small text-body-secondary ms-2").text("Current admin"));
    } else {
      cell.append(" ", actionButton(kind, record.id, "delete", "Delete"));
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
      row.append(actionCell("users", user));
      rows.push(row[0]);
    });
    startTable("users", tableConfig.users.empty, initialized, rows);
  }

  function renderGames(games) {
    const initialized = prepareTable("games");
    const rows = [];
    games.forEach(function (game) {
      const row = $("<tr>");
      row.append($("<td>").text(game.name || ""));
      row.append($("<td>").text(String(game.generation)));
      row.append($("<td>").text(game.release_year || ""));
      row.append(actionCell("games", game));
      rows.push(row[0]);
    });
    startTable("games", tableConfig.games.empty, initialized, rows);
  }

  function renderTypes(types) {
    const initialized = prepareTable("types");
    const rows = [];
    types.forEach(function (type) {
      const row = $("<tr>");
      row.append($("<td>").text(type.name || ""));
      row.append(actionCell("types", type));
      rows.push(row[0]);
    });
    startTable("types", tableConfig.types.empty, initialized, rows);
  }

  function loadEntity(kind, force) {
    if (loaded[kind] && !force) return;
    clearPanelError(kind);
    services[kind].getAll().then(function (items) {
      if (kind === "users") renderUsers(items);
      if (kind === "games") renderGames(items);
      if (kind === "types") renderTypes(items);
      loaded[kind] = true;
    }).catch(function (error) {
      loaded[kind] = false;
      showPanelError(kind, error);
    });
  }

  function openForm(kind, record) {
    activeKind = kind;
    activeRecord = record || null;
    const isEdit = Boolean(record);
    $("#adminEntityForm")[0].reset();
    $("#adminFormError").addClass("d-none").text("");
    $("#adminUserFields, #adminGameFields, #adminTypeFields")
      .addClass("d-none")
      .find(":input")
      .prop("disabled", true);
    $("#adminEntityModalTitle").text((isEdit ? "Edit " : "Add ") + kind.slice(0, -1));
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
    } else {
      $("#adminTypeFields").removeClass("d-none").find(":input").prop("disabled", false);
      if (record) $("#adminTypeName").val(record.name || "");
    }

    entityModal.show();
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

  function saveForm(event) {
    event.preventDefault();
    if (!activeKind) return;
    $("#adminEntitySave").prop("disabled", true);
    const saveRequest = activeKind === "users"
      ? saveUser()
      : activeKind === "games"
        ? saveGame()
        : saveType();

    saveRequest.then(function () {
      entityModal.hide();
      showMessage("Changes saved.", "success");
      loadEntity(activeKind, true);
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

  function removeRecord(kind, id, label) {
    if (!window.confirm("Delete " + label + "? This cannot be undone.")) return;
    services[kind].remove(id).then(function () {
      showMessage("Deleted successfully.", "success");
      loadEntity(kind, true);
    }).catch(function (error) {
      showPanelError(kind, error);
      if (error && error.status === 403) {
        window.PokePlannerRest.showMessage(errorMessage(error), "danger");
      }
    });
  }

  function init() {
    entityModal = bootstrap.Modal.getOrCreateInstance(document.getElementById("adminEntityModal"));
    $("#adminTabs").off(".adminPage").on("shown.bs.tab.adminPage", "[data-admin-entity]", function () {
      loadEntity($(this).attr("data-admin-entity"));
    });
    $("#addAdminUser").off("click.adminPage").on("click.adminPage", function () {
      openForm("users");
    });
    $("#addAdminGame").off("click.adminPage").on("click.adminPage", function () {
      openForm("games");
    });
    $("#addAdminType").off("click.adminPage").on("click.adminPage", function () {
      openForm("types");
    });
    $("#adminEntityForm").off("submit.adminPage").on("submit.adminPage", saveForm);

    $("#adminTabContent").off(".adminPage")
      .on("click.adminPage", ".admin-row-edit", function () {
        const kind = $(this).attr("data-admin-kind");
        const id = Number($(this).attr("data-record-id"));
        services[kind].getAll().then(function (records) {
          const record = records.find(function (item) {
            return Number(item.id) === id;
          });
          if (record) openForm(kind, record);
        }).catch(function (error) {
          showPanelError(kind, error);
        });
      })
      .on("click.adminPage", ".admin-row-delete", function () {
        const kind = $(this).attr("data-admin-kind");
        const id = Number($(this).attr("data-record-id"));
        const row = $(this).closest("tr");
        const label = row.children("td").first().text();
        removeRecord(kind, id, label);
      });

    loadEntity("users");
  }

  window.PokePlannerAdminPage = { init: init };
})(jQuery, window);
