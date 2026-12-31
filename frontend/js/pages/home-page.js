(function ($, window) {
  function spriteUrl(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

  function pokemonCard(pokemon) {
    const col = $('<div class="col">');
    const card = $('<div class="card pokemon-card text-center h-100">');
    const image = $('<img class="sprite-md mx-auto mt-3" alt="">')
      .attr("src", spriteUrl(pokemon))
      .attr("alt", pokemon.name);
    const body = $('<div class="card-body">')
      .append($("<small>").addClass("text-body-secondary").text("#" + String(pokemon.dex_number).padStart(3, "0")))
      .append($("<h3>").addClass("h6 card-title mb-2").text(pokemon.name));
    body.append(typeBadge(pokemon.type1_name));
    if (pokemon.type2_name) body.append(" ", typeBadge(pokemon.type2_name));
    return col.append(card.append(image, body));
  }

  function typeBadge(name) {
    const className = String(name).toLowerCase().replace(/[^a-z0-9-]/g, "");
    return $("<span>").addClass("badge type-badge type-" + className).text(name);
  }

  function teamCard(team) {
    const col = $('<div class="col">');
    const card = $('<div class="card team-card h-100 shadow-sm">');
    const body = $('<div class="card-body">')
      .append($("<div>").addClass("small text-body-secondary text-uppercase").text("Trainer"))
      .append($("<div>").addClass("h5 mb-3").text(team.username))
      .append($("<h3>").addClass("h5 mb-1").text(team.name))
      .append($("<p>").addClass("small text-body-secondary mb-2").text(team.game_name || ""));
    if (team.challenge) body.append($("<span>").addClass("badge bg-info mb-2").text(team.challenge));
    const sprites = $('<div class="d-flex flex-wrap gap-1 mb-2">');
    team.members.forEach(function (member) {
      sprites.append($('<img class="sprite-sm">').attr({ src: spriteUrl(member), alt: member.pokemon_name, title: member.pokemon_name }));
    });
    body.append(sprites);
    if (team.description) body.append($("<p>").addClass("card-text small").text(team.description));

    const open = $('<button type="button" class="btn btn-sm btn-primary">View team</button>')
      .attr("data-team-id", team.id)
      .on("click", function () {
        window.sessionStorage.setItem("pokeplanner_selected_team", String(team.id));
        window.location.hash = "#analysis";
      });
    return col.append(card.append(body, $('<div class="card-footer">').append(open)));
  }

  function init() {
    const pokemonArea = $("#homeFeaturedPokemon").empty().append(
      $("<p>").addClass("text-body-secondary").text("Loading Pokémon..."),
    );
    const teamsArea = $("#homePublicTeams").empty().append(
      $("<p>").addClass("text-body-secondary").text("Loading public teams..."),
    );

    Promise.all([
      window.PokePlannerPokemonService.getFirst(6),
      window.PokePlannerTeamService.getPublic(3, 0),
    ]).then(function (results) {
      const pokemon = results[0];
      const teams = results[1];
      pokemonArea.empty();
      if (pokemon.length) {
        pokemon.forEach(function (entry) {
          pokemonArea.append(pokemonCard(entry));
        });
      } else {
        pokemonArea.append($("<p>").addClass("text-body-secondary").text("No Pokémon are available yet."));
      }

      teamsArea.empty();
      if (teams.length) {
        teams.forEach(function (team) {
          teamsArea.append(teamCard(team));
        });
      } else {
        teamsArea.append($("<p>").addClass("text-body-secondary").text("There are no public teams yet."));
      }
    }).catch(function () {
      pokemonArea.empty().append($("<p>").addClass("text-danger").text("Pokémon could not be loaded."));
      teamsArea.empty().append($("<p>").addClass("text-danger").text("Public teams could not be loaded."));
    });
  }

  window.PokePlannerHomePage = { init: init };
})(jQuery, window);
