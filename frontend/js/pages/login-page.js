(function ($, window) {
  function init() {
    const auth = window.PokePlannerAuth;
    const rest = window.PokePlannerRest;

    $("#login form").off("submit.loginPage").on("submit.loginPage", function (event) {
      event.preventDefault();
      const form = this;
      const errorBox = $("#loginError").addClass("d-none").text("");

      auth.login({
        email: $("#loginEmail").val(),
        password: $("#loginPassword").val(),
      }).done(function () {
        form.reset();
        rest.clearMessage();
        window.location.hash = "#home";
      }).fail(function (error) {
        const message = error.status === 401 ? "Invalid email or password." : error.message;
        errorBox.text(message).removeClass("d-none");
      });
    });
  }

  window.PokePlannerLoginPage = { init: init };
})(jQuery, window);
