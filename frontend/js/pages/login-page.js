(function ($, window) {
  function init() {
    const auth = window.PokePlannerAuth;
    const rest = window.PokePlannerRest;

    window.PokePlannerFormValidation.attach("#loginForm", {}, function () {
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
