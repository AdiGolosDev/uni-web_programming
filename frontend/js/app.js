$(document).ready(function () {
  const app = $.spapp({
    templateDir: "./views/",
    defaultView: "home",
    pageNotFound: "error_404",
  });
  const auth = window.PokePlannerAuth;
  const rest = window.PokePlannerRest;
  const pages = {
    home: window.PokePlannerHomePage,
    login: window.PokePlannerLoginPage,
    register: window.PokePlannerRegisterPage,
    pokedex: window.PokePlannerPokedexPage,
    teams: window.PokePlannerTeamsPage,
    analysis: window.PokePlannerAnalysisPage,
    profile: window.PokePlannerProfilePage,
    admin: window.PokePlannerAdminPage,
  };

  Object.keys(pages).forEach(function (view) {
    app.route({
      view: view,
      onReady: function () {
        pages[view].init();
      },
    });
  });

  function renderNavbar() {
    const user = auth.getUser();
    $("#guestAuthControls").toggleClass("d-none", Boolean(user));
    $("#userAuthControls").toggleClass("d-none", !user).toggleClass("d-flex", Boolean(user));
    $("#navUserName").text(user ? "Logged in as " + user.username : "");
    $("#adminNavItem").toggleClass("d-none", !user || user.role !== "admin");
    $("#profileNavItem").toggleClass("d-none", !user);
  }

  function guardView(view) {
    const user = auth.getUser();
    if (view === "administration") {
      window.location.hash = "#admin";
      return false;
    }
    if (view === "admin" && !user) {
      rest.showMessage("Please log in to access the administration page.", "warning");
      window.location.hash = "#login";
      return false;
    }
    if (view === "admin" && user.role !== "admin") {
      rest.showMessage("You do not have permission to access the administration page.", "danger");
      window.location.hash = "#home";
      return false;
    }
    if (view === "profile" && !user) {
      rest.showMessage("Please log in to view your profile.", "warning");
      window.location.hash = "#login";
      return false;
    }
    if ((view === "login" || view === "register") && user) {
      window.location.hash = "#home";
      return false;
    }
    return true;
  }

  // spapp only hides the old view. An open modal would leave its dark backdrop on the page and block every click.
  function closeModal(element) {
    const modal = bootstrap.Modal.getInstance(element);
    if (modal) modal.hide();
  }

  function onViewChange() {
    $("main#spapp .modal").each(function () {
      closeModal(this);
    });

    const view = location.hash.slice(1) || "home";
    if (!guardView(view)) return;

    $("#main-nav .nav-link")
      .removeClass("active")
      .filter('[href="#' + view + '"]')
      .addClass("active");

    const title = $('#main-nav .nav-link[href="#' + view + '"]').text().trim();
    document.title = title ? title + " · PokéPlanner" : "PokéPlanner";

    const menu = bootstrap.Collapse.getInstance("#mainNav");
    if (menu) menu.hide();
    window.scrollTo(0, 0);
  }

  function startApp() {
    renderNavbar();
    window.addEventListener("hashchange", onViewChange);
    onViewChange();
    app.run();
  }

  // Bootstrap ignores hide() while a modal is still opening, so one whose view was left meanwhile is closed here.
  $(document).on("shown.bs.modal", function (event) {
    if (!$(event.target).is(":visible")) closeModal(event.target);
  });
  $(document).on("auth:changed", renderNavbar);
  $(document).on("click.appMessage", 'a[href^="#"]', function () {
    if (this.hash && this.hash !== window.location.hash) {
      rest.clearMessage();
    }
  });
  $("#logoutButton").on("click", function () {
    auth.logout();
  });
  auth.restore().always(startApp);
});
