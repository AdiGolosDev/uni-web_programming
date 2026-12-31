(function ($, window) {
  function init() {
    const auth = window.PokePlannerAuth;
    const rest = window.PokePlannerRest;
    const validation = window.PokePlannerFormValidation;

    validation.attach("#registerForm", validation.RULES.register, function () {
      const form = this;
      const errorBox = $("#registerError").addClass("d-none").text("");

      auth.register({
        username: $("#regUsername").val(),
        email: $("#regEmail").val(),
        password: $("#regPassword").val(),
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
