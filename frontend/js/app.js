$(document).ready(function () {
  const app = $.spapp({
    templateDir: "./views/",
    defaultView: "home",
    pageNotFound: "error_404",
  });

  const auth = window.PokePlannerAuth;
  const rest = window.PokePlannerRest;

  function renderTeamsAccess() {
    const yourTeamsTab = $("#yourTeamsTabItem");
    if (!yourTeamsTab.length) return;

    const isGuest = !auth.getUser();
    yourTeamsTab.toggleClass("d-none", isGuest);
    $("#yourTeamsPane").toggleClass("d-none", isGuest);
    if (isGuest) {
      bootstrap.Tab.getOrCreateInstance(document.getElementById("publicTeamsTab")).show();
    }
  }

  function renderAuthState() {
    const user = auth.getUser();
    $("#guestAuthControls").toggleClass("d-none", Boolean(user));
    $("#userAuthControls").toggleClass("d-none", !user).toggleClass("d-flex", Boolean(user));
    $("#navUserName").text(user ? user.username : "");
    $("#adminNavItem").toggleClass("d-none", !user || user.role !== "admin");
    renderTeamsAccess();
  }

  function guardView(view) {
    const user = auth.getUser();

    if (view === "administration" && !user) {
      rest.showMessage("Please log in to access the administration page.", "warning");
      window.location.hash = "#login";
      return false;
    }
    if (view === "administration" && user.role !== "admin") {
      rest.showMessage("You do not have permission to access the administration page.", "danger");
      window.location.hash = "#home";
      return false;
    }
    if ((view === "login" || view === "register") && user) {
      window.location.hash = "#home";
      return false;
    }
    return true;
  }

  function onViewChange() {
    const view = location.hash.slice(1) || "home";
    if (!guardView(view)) return;

    $("#main-nav .nav-link")
      .removeClass("active")
      .filter('[href="#' + view + '"]')
      .addClass("active");

    const title = $('#main-nav .nav-link[href="#' + view + '"]')
      .text()
      .trim();
    document.title = title ? title + " · PokéPlanner" : "PokéPlanner";

    const menu = bootstrap.Collapse.getInstance("#mainNav");
    if (menu) menu.hide();

    window.scrollTo(0, 0);
  }

  function bindLoginForm() {
    $("#login form").off("submit.pokeplanner").on("submit.pokeplanner", function (event) {
      event.preventDefault();
      const errorBox = $("#loginError").addClass("d-none").text("");

      auth.login({
        email: $("#loginEmail").val(),
        password: $("#loginPassword").val(),
      }).done(function () {
        this.reset();
        rest.clearMessage();
        window.location.hash = "#home";
      }.bind(this)).fail(function (error) {
        const message = error.status === 401 ? "Invalid email or password." : error.message;
        errorBox.text(message).removeClass("d-none");
      });
    });
  }

  function bindRegisterForm() {
    $("#register form").off("submit.pokeplanner").on("submit.pokeplanner", function (event) {
      event.preventDefault();
      const errorBox = $("#registerError").addClass("d-none").text("");
      const password = $("#regPassword").val();
      if (password !== $("#regPassword2").val()) {
        errorBox.text("Passwords do not match.").removeClass("d-none");
        return;
      }

      auth.register({
        username: $("#regUsername").val(),
        email: $("#regEmail").val(),
        password: password,
      }).done(function () {
        this.reset();
        rest.clearMessage();
        window.location.hash = "#home";
      }.bind(this)).fail(function (error) {
        errorBox.text(error.message).removeClass("d-none");
      });
    });
  }

  app.route({ view: "login", onReady: bindLoginForm });
  app.route({ view: "register", onReady: bindRegisterForm });
  app.route({ view: "teams", onReady: renderTeamsAccess });
  $(document).on("auth:changed", renderAuthState);
  $("#logoutButton").on("click", function () {
    auth.logout();
  });

  function startApp() {
    renderAuthState();
    window.addEventListener("hashchange", onViewChange);
    onViewChange();
    app.run();
  }

  auth.restore().always(startApp);
});
