(function ($, window) {
  function init() {
    const auth = window.PokePlannerAuth;
    const rest = window.PokePlannerRest;

    $("#register form").off("submit.registerPage").on("submit.registerPage", function (event) {
      event.preventDefault();
      const form = this;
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
        form.reset();
        rest.clearMessage();
        window.location.hash = "#home";
      }).fail(function (error) {
        errorBox.text(error.message).removeClass("d-none");
      });
    });
  }

  window.PokePlannerRegisterPage = { init: init };
})(jQuery, window);
