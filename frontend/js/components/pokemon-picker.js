(function ($, window) {
  function spriteUrl(pokemon) {
    if (pokemon.sprite_url) return pokemon.sprite_url;
    return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/" + pokemon.dex_number + ".png";
  }

  function create(selectors) {
    const panel = $(selectors.panel);
    const title = $(selectors.title);
    const search = $(selectors.search);
    const message = $(selectors.message);
    const results = $(selectors.results);
    const closeButton = selectors.close ? $(selectors.close) : $();
    const namespace = ".pokemonPicker";
    let pokemonList = [];
    let generation = 9;
    let selectedId = null;
    let onSelect = null;

    function render() {
      results.empty();
      message.addClass("d-none").text("");
      const query = String(search.val() || "").trim().toLowerCase();
      const available = pokemonList.filter(function (pokemon) {
        const matchesSearch = pokemon.name.toLowerCase().includes(query)
          || String(pokemon.dex_number).includes(query);
        return Number(pokemon.generation) <= generation && matchesSearch;
      });

      if (!available.length) {
        message.text("No Pokémon match this search for the selected game.").removeClass("d-none");
        return;
      }

      available.forEach(function (pokemon) {
        const button = $('<button type="button" class="btn btn-outline-secondary w-100 h-100 text-start">')
          .attr("data-pokemon-picker-id", pokemon.id)
          .toggleClass("active", String(pokemon.id) === String(selectedId));
        button.append($('<img class="sprite-sm me-1" width="32" height="32">')
          .attr({ src: spriteUrl(pokemon), alt: "" }));
        button.append($("<span>").addClass("small")
          .text("#" + String(pokemon.dex_number).padStart(3, "0") + " " + pokemon.name));
        results.append($('<div class="col">').append(button));
      });
    }

    function close() {
      panel.addClass("d-none");
      onSelect = null;
    }

    search.off(namespace).on("input" + namespace, render);
    results.off(namespace).on("click" + namespace, "[data-pokemon-picker-id]", function () {
      const chosen = pokemonList.find((pokemon) => String(pokemon.id) === String($(this).attr("data-pokemon-picker-id")));
      if (chosen && onSelect) onSelect(chosen);
      close();
    });
    closeButton.off(namespace).on("click" + namespace, close);

    return {
      open: function (options) {
        pokemonList = options.pokemon;
        generation = Number(options.generation);
        selectedId = options.selectedId || null;
        onSelect = options.onSelect;
        title.text(options.title || "Choose a Pokémon");
        search.val("");
        panel.removeClass("d-none");
        render();
      },
      close: close,
    };
  }

  window.PokePlannerPokemonPicker = { create: create };
})(jQuery, window);
