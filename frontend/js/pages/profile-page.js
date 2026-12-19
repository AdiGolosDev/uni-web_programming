(function ($, window) {
  let profile = null;
  let pokemonList = [];
  let games = [];
  let selectedPokemon = null;
  let pokemonPicker = null;

  function spriteUrl(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

  function renderFavorite() {
    const preview = $("#profileFavoritePreview").empty();
    const avatar = $("#profileAvatar");
    if (!selectedPokemon) {
      preview.append($("<span>").addClass("text-body-secondary").text("No favorite Pokémon selected."));
      avatar.addClass("d-none").attr("src", "");
      return;
    }

    const pokemonName = selectedPokemon.name;
    const source = spriteUrl(selectedPokemon);
    avatar.attr({ src: source, alt: pokemonName }).removeClass("d-none");
    preview.append($('<img class="sprite-md" width="72" height="72">')
      .attr({ src: source, alt: pokemonName }));
    preview.append($("<span>").addClass("ms-2").text(pokemonName));
  }

  function renderProfile(user) {
    profile = user;
    selectedPokemon = pokemonList.find((pokemon) => String(pokemon.id) === String(user.favorite_pokemon_id)) || null;

    $("#profileUsername").text(user.username || "");
    $("#profileNewUsername").val(user.username || "");
    $("#profileEmail").val(user.email || "");
    $("#profileRole").val(user.role || "");
    $("#profileBio").val(user.bio || "");
    $("#profileBioPreview").text(user.bio || "No bio yet.");
    $("#deleteAccountButton").toggleClass("d-none", user.role === "admin");
    $("#adminDeleteNotice").toggleClass("d-none", user.role !== "admin");

    const gameSelect = $("#profileGame").empty().append($("<option>").val("").text("Not selected"));
    games.forEach(function (game) {
      gameSelect.append($("<option>").val(game.id).text(game.name));
    });
    gameSelect.val(user.currently_playing_game_id ? String(user.currently_playing_game_id) : "");

    renderFavorite();
    $("#profileLoading").addClass("d-none");
    $("#profileContent").removeClass("d-none");
  }

  function loadProfile() {
    const user = window.PokePlannerAuth.getUser();
    if (!user) {
      window.location.hash = "#login";
      return;
    }

    $("#profileLoading").removeClass("d-none");
    $("#profileContent, #profileError").addClass("d-none");
    Promise.all([
      window.PokePlannerUserService.getById(user.id),
      window.PokePlannerPokemonService.getAll(),
      window.PokePlannerGameService.getAll(),
    ]).then(function (results) {
      pokemonList = results[1];
      games = results[2];
      renderProfile(results[0]);
    }).catch(function (error) {
      $("#profileLoading").addClass("d-none");
      $("#profileError").text(error && error.message
        ? error.message
        : "Your profile could not be loaded.").removeClass("d-none");
    });
  }

  function saveProfile(event) {
    event.preventDefault();
    if (!profile) return;

    const saveButton = $("#saveProfileButton").prop("disabled", true);
    const gameId = $("#profileGame").val();
    window.PokePlannerUserService.update(profile.id, {
      username: profile.username,
      email: profile.email,
      bio: $("#profileBio").val(),
      favorite_pokemon_id: selectedPokemon ? Number(selectedPokemon.id) : null,
      currently_playing_game_id: gameId ? Number(gameId) : null,
    }).then(function (updatedProfile) {
      renderProfile(updatedProfile);
      window.PokePlannerRest.showMessage("Profile saved.", "success");
    }).catch(function (error) {
      window.PokePlannerRest.showMessage(error && error.message
        ? error.message
        : "Your profile could not be saved.", "danger");
    }).always(function () {
      saveButton.prop("disabled", false);
    });
  }

  function saveUsername(event) {
    event.preventDefault();
    if (!profile) return;

    const errorBox = $("#profileUsernameError").addClass("d-none").text("");
    const username = $("#profileNewUsername").val().trim();
    if (username === profile.username) {
      errorBox.text("Choose a different username.").removeClass("d-none");
      return;
    }

    const button = $("#saveUsernameButton").prop("disabled", true);
    window.PokePlannerUserService.update(profile.id, {
      username: username,
      email: profile.email,
      bio: profile.bio,
      favorite_pokemon_id: profile.favorite_pokemon_id,
      currently_playing_game_id: profile.currently_playing_game_id,
      current_password: $("#profileUsernameCurrentPassword").val(),
    }).then(function (updatedProfile) {
      profile = updatedProfile;
      window.PokePlannerAuth.updateUser(updatedProfile);
      renderProfile(updatedProfile);
      $("#profileUsernameCurrentPassword").val("");
      window.PokePlannerRest.showMessage("Username changed.", "success");
    }).catch(function (error) {
      errorBox.text(error && error.message ? error.message : "Your username could not be changed.")
        .removeClass("d-none");
    }).always(function () {
      button.prop("disabled", false);
    });
  }

  function changePassword(event) {
    event.preventDefault();
    if (!profile) return;

    const errorBox = $("#profilePasswordError").addClass("d-none").text("");
    const newPassword = $("#profileNewPassword").val();
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      errorBox.text("Password must have at least 8 characters, including a letter and a number.")
        .removeClass("d-none");
      return;
    }
    if (newPassword.length > 72) {
      errorBox.text("Password must be at most 72 characters long.").removeClass("d-none");
      return;
    }
    if (newPassword !== $("#profileConfirmPassword").val()) {
      errorBox.text("Passwords do not match.").removeClass("d-none");
      return;
    }

    const form = this;
    const button = $("#changePasswordButton").prop("disabled", true);
    window.PokePlannerUserService.changePassword(profile.id, {
      current_password: $("#profileCurrentPassword").val(),
      new_password: newPassword,
    }).then(function () {
      form.reset();
      window.PokePlannerRest.showMessage("Password changed.", "success");
    }).catch(function (error) {
      errorBox.text(error && error.message ? error.message : "Your password could not be changed.")
        .removeClass("d-none");
    }).always(function () {
      button.prop("disabled", false);
      $("#profileCurrentPassword").val("");
    });
  }

  function deleteAccount() {
    if (!profile || !window.confirm("Delete your account? This also deletes your teams, members and comments.")) return;

    const deleteButton = $("#deleteAccountButton").prop("disabled", true);
    window.PokePlannerUserService.remove(profile.id).then(function () {
      window.PokePlannerAuth.clearSession();
      window.location.hash = "#home";
      if (window.toastr) {
        window.toastr.success("Your account was deleted.");
      } else {
        window.PokePlannerRest.showMessage("Your account was deleted.", "success");
      }
    }).catch(function (error) {
      window.PokePlannerRest.showMessage(error && error.message
        ? error.message
        : "Your account could not be deleted.", "danger");
      deleteButton.prop("disabled", false);
    });
  }

  function init() {
    pokemonPicker = window.PokePlannerPokemonPicker.create({
      panel: "#profilePokemonPickerPanel",
      title: "#profilePokemonPickerTitle",
      search: "#profilePokemonPickerSearch",
      message: "#profilePokemonPickerMessage",
      results: "#profilePokemonPickerResults",
      close: "#profilePokemonPickerClose",
    });

    $("#profileFavoritePickerButton").off("click.profilePage").on("click.profilePage", function () {
      const maxGeneration = pokemonList.reduce((generation, pokemon) => Math.max(generation, Number(pokemon.generation)), 1);
      pokemonPicker.open({
        pokemon: pokemonList,
        generation: maxGeneration,
        selectedId: selectedPokemon && selectedPokemon.id,
        title: "Choose your favorite Pokémon",
        onSelect: function (pokemon) {
          selectedPokemon = pokemon;
          renderFavorite();
        },
      });
    });
    $("#profileForm").off("submit.profilePage").on("submit.profilePage", saveProfile);
    $("#profileUsernameForm").off("submit.profilePage").on("submit.profilePage", saveUsername);
    $("#profilePasswordForm").off("submit.profilePage").on("submit.profilePage", changePassword);
    $("#deleteAccountButton").off("click.profilePage").on("click.profilePage", deleteAccount);
    $("#profileBio").off("input.profilePage").on("input.profilePage", function () {
      $("#profileBioPreview").text($(this).val() || "No bio yet.");
    });
    loadProfile();
  }

  window.PokePlannerProfilePage = { init: init };
})(jQuery, window);
