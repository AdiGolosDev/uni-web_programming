(function ($, window) {
  const stats = [
    ["HP", "hp"],
    ["Attack", "attack"],
    ["Defense", "defense"],
    ["Sp. Atk", "sp_atk"],
    ["Sp. Def", "sp_def"],
    ["Speed", "speed"],
  ];
  let pokemonList = [];
  let detailsCache = {};

  function safeSprite(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

  function badge(name) {
    const typeClass = String(name).toLowerCase().replace(/[^a-z0-9-]/g, "");
    return $("<span>").addClass("badge type-badge type-" + typeClass).text(name);
  }

  function filteredPokemon() {
    const search = $("#pokedexSearch").val().trim().toLowerCase();
    const type = $("#pokedexTypeFilter").val();
    const generation = $("#pokedexGenerationFilter").val();

    return pokemonList.filter(function (pokemon) {
      const matchesSearch = !search
        || pokemon.name.toLowerCase().includes(search)
        || String(pokemon.dex_number).includes(search);
      const matchesType = !type || pokemon.type1_name === type || pokemon.type2_name === type;
      const matchesGeneration = !generation || String(pokemon.generation) === generation;
      return matchesSearch && matchesType && matchesGeneration;
    });
  }

  function renderTable() {
    const table = $("#pokedexTable");
    if ($.fn.DataTable && $.fn.DataTable.isDataTable(table[0])) {
      table.DataTable().destroy();
    }

    const tbody = $("#pokedexRows").empty();
    filteredPokemon().forEach(function (pokemon) {
      const row = $("<tr>").attr({
        "data-pokemon-id": pokemon.id,
        tabindex: 0,
        role: "button",
        "aria-label": "Show details for " + pokemon.name,
      }).addClass("pokedex-clickable-row");
      row.append($("<td>").text(String(pokemon.dex_number).padStart(3, "0")));
      const nameCell = $("<td>");
      // lazy: only the visible rows load their sprite, not all 1025
      nameCell.append($('<img class="sprite-sm me-2" alt="" loading="lazy">').attr("src", safeSprite(pokemon)));
      nameCell.append($("<span>").addClass("btn btn-link p-0 text-reset text-decoration-none align-baseline").text(pokemon.name));
      row.append(nameCell);

      const types = $("<td>").append(badge(pokemon.type1_name));
      if (pokemon.type2_name) types.append(" ", badge(pokemon.type2_name));
      row.append(types);
      row.append($("<td>").addClass("text-end fw-bold").text(stats.reduce((sum, item) => sum + Number(pokemon[item[1]]), 0)));
      stats.forEach(function (item) {
        row.append($("<td>").addClass("text-end").text(pokemon[item[1]]));
      });
      tbody.append(row);
    });

    if ($.fn.DataTable) {
      table.DataTable({ pageLength: 25, order: [[0, "asc"]], destroy: true, dom: "lrtip" });
    }
    $("#pokedexResultCount").text(filteredPokemon().length + " Pokémon");
  }

  function renderDetails(details) {
    const area = $("#pokemonLiveDetails").empty();
    const definition = $("<dl>").addClass("row mb-0 small");
    const abilityNames = (details.abilities || []).map(function (ability) {
      return ability.name + (ability.is_hidden ? " (hidden)" : "");
    }).join(", ");
    const evolutionNames = [];

    function collectEvolution(node) {
      if (!node) return;
      evolutionNames.push(node.name);
      (node.evolves_to || []).forEach(collectEvolution);
    }
    collectEvolution(details.evolution_chain);

    [
      ["Height", details.height_m === null ? "" : details.height_m + " m"],
      ["Weight", details.weight_kg === null ? "" : details.weight_kg + " kg"],
      ["Abilities", abilityNames || "Not available"],
      ["Description", details.description || "Not available"],
      ["Evolution", evolutionNames.join(" → ") || "Not available"],
    ].forEach(function (item) {
      definition.append($("<dt>").addClass("col-sm-3").text(item[0]));
      definition.append($("<dd>").addClass("col-sm-9").text(item[1]));
    });
    area.append(definition).removeClass("d-none");
  }

  function showPokemon(pokemon) {
    $("#pokemonModalLabel").text(pokemon.name + " #" + String(pokemon.dex_number).padStart(3, "0"));
    $("#pokemonArtwork").attr("src", safeSprite(pokemon)).attr("alt", pokemon.name);
    $("#pokemonGeneration").text("Generation " + pokemon.generation);
    $("#pokemonTypes").empty().append(badge(pokemon.type1_name));
    if (pokemon.type2_name) $("#pokemonTypes").append(" ", badge(pokemon.type2_name));
    $("#pokemonLiveDetails, #pokemonDetailMessage").addClass("d-none").empty();
    $("#showPokemonDetails").prop("disabled", false).text("Show more details");

    $("#pokemonLoginPrompt").toggleClass("d-none", Boolean(window.PokePlannerAuth.getUser()));
    $("#showPokemonDetails").toggleClass("d-none", !window.PokePlannerAuth.getUser());

    $("#pokemonModal").data("pokemon", pokemon);
    bootstrap.Modal.getOrCreateInstance(document.getElementById("pokemonModal")).show();
  }

  function init() {
    const typeService = window.PokePlannerTypeService;
    Promise.all([
      window.PokePlannerPokemonService.getAll(),
      typeService.getAll(),
    ]).then(function (results) {
      pokemonList = results[0];
      const types = results[1];
      const typeSelect = $("#pokedexTypeFilter").empty().append($("<option>").val("").text("All types"));
      types.forEach(function (type) {
        typeSelect.append($("<option>").val(type.name).text(type.name));
      });

      const generations = Array.from(new Set(pokemonList.map((pokemon) => Number(pokemon.generation)))).sort((a, b) => a - b);
      const generationSelect = $("#pokedexGenerationFilter").empty().append($("<option>").val("").text("All generations"));
      generations.forEach(function (generation) {
        generationSelect.append($("<option>").val(generation).text("Generation " + generation));
      });
      renderTable();
    }).catch(function () {
      $("#pokedexRows").empty().append(
        $("<tr>").append($("<td>").attr("colspan", 10).addClass("text-danger").text("The Pokédex could not be loaded.")),
      );
    });

    $("#pokedexSearch, #pokedexTypeFilter, #pokedexGenerationFilter")
      .off("input.pokedexPage change.pokedexPage")
      .on("input.pokedexPage change.pokedexPage", renderTable);

    function openPokemonRow(row) {
      const pokemon = pokemonList.find((entry) => String(entry.id) === String(row.attr("data-pokemon-id")));
      if (pokemon) showPokemon(pokemon);
    }

    $("#pokedexTable").off(".pokedexPage")
      .on("click.pokedexPage", "tbody tr[data-pokemon-id]", function () {
        openPokemonRow($(this));
      })
      .on("keydown.pokedexPage", "tbody tr[data-pokemon-id]", function (event) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        openPokemonRow($(this));
      });

    $("#showPokemonDetails").off("click.pokedexPage").on("click.pokedexPage", function () {
      const pokemon = $("#pokemonModal").data("pokemon");
      if (!pokemon) return;
      if (!window.PokePlannerAuth.getUser()) {
        $("#pokemonDetailMessage").text("Log in to see more details.").removeClass("d-none");
        return;
      }
      if (detailsCache[pokemon.id]) {
        renderDetails(detailsCache[pokemon.id]);
        return;
      }

      const button = $(this).prop("disabled", true).text("Loading...");
      $("#pokemonDetailMessage").addClass("d-none").empty();
      Promise.resolve(window.PokePlannerPokemonService.getDetails(pokemon.id)).then(function (details) {
        detailsCache[pokemon.id] = details;
        renderDetails(details);
      }).catch(function () {
        $("#pokemonDetailMessage")
          .text("Pokémon details are temporarily unavailable. Stored stats are still available.")
          .removeClass("d-none");
      }).finally(function () {
        button.prop("disabled", false).text("Show more details");
      });
    });

    $("#pokemonModal").off("shown.bs.modal.pokedexPage").on("shown.bs.modal.pokedexPage", function () {
      const pokemon = $(this).data("pokemon");
      if (!pokemon || !window.Highcharts) return;
      window.Highcharts.chart("pokemonStatsChart", {
        chart: { type: "bar", height: 260 },
        title: { text: null },
        xAxis: { categories: stats.map((item) => item[0]), title: { text: null } },
        yAxis: { min: 0, max: 255, title: { text: "Base stat" } },
        legend: { enabled: false },
        series: [{ name: pokemon.name, data: stats.map((item) => Number(pokemon[item[1]])) }],
      });
    });
  }

  window.PokePlannerPokedexPage = { init: init };
})(jQuery, window);
