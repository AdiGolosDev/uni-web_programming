/*
 * Client-side form validation (jQuery Validation).
 *
 * The rules mirror backend/utils/Validator.php and the services. The browser check only gives fast feedback;
 * the backend repeats every check, because anybody can skip the browser and call the API directly.
 *
 * HTML attributes (required, min, max, minlength, maxlength, type) are read automatically.
 * RULES only contains what an attribute cannot express. Keys are the "name" attributes of the inputs.
 */
(function ($, window) {
  const validator = $.validator;

  validator.setDefaults({
    ignore: [],
    errorElement: "div",
    errorClass: "invalid-feedback",
    // The backend trims text before checking it, so "   " must not count as a value. Passwords are never trimmed.
    normalizer: function (value) {
      return typeof value === "string" && this.type !== "password" ? value.trim() : value;
    },
    highlight: function (element) {
      $(element).addClass("is-invalid");
    },
    unhighlight: function (element) {
      $(element).removeClass("is-invalid");
    },
    errorPlacement: function (error, element) {
      const group = element.parent(".input-group");
      error.insertAfter(group.length ? group : element);
    },
  });

  // The built-in email rule accepts "ash@example"; PHP's FILTER_VALIDATE_EMAIL does not.
  validator.methods.email = function (value, element) {
    return this.optional(element) || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value);
  };
  validator.addMethod("username", function (value, element) {
    return this.optional(element) || /^[A-Za-z0-9_.-]+$/.test(value);
  }, "Use only letters, numbers, '_', '.' and '-'.");
  validator.addMethod("strongPassword", function (value, element) {
    return this.optional(element) || (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value));
  }, "Use at least 8 characters, including a letter and a number.");
  validator.addMethod("passwordBytes", function (value, element) {
    return this.optional(element) || new TextEncoder().encode(value).length <= 72;
  }, "Password must be at most 72 characters long.");
  validator.addMethod("httpUrl", function (value, element) {
    return this.optional(element) || /^https?:\/\//i.test(value);
  }, "The URL must start with http:// or https://.");
  validator.addMethod("differentFrom", function (value, element, otherSelector) {
    return this.optional(element) || value !== $(otherSelector).val();
  }, "Choose two different values.");

  const newPassword = { strongPassword: true, passwordBytes: true };

  const RULES = {
    register: {
      regUsername: { username: true },
      regPassword: newPassword,
      regPassword2: { equalTo: "#regPassword" },
    },
    profileUsername: {
      profileNewUsername: { username: true },
    },
    profilePassword: {
      profileNewPassword: newPassword,
      profileConfirmPassword: { equalTo: "#profileNewPassword" },
    },
    swapMembers: {
      swapSlotB: { differentFrom: "#swapSlotA" },
    },
    admin: {
      adminUserUsername: { username: true },
      adminUserPassword: newPassword,
      adminGameReleaseYear: { max: new Date().getFullYear() + 1 },
      adminPokemonType2: { differentFrom: "#adminPokemonType1" },
      adminPokemonSpriteUrl: { httpUrl: true },
    },
  };

  const MESSAGES = {
    regPassword2: { equalTo: "Passwords do not match." },
    profileConfirmPassword: { equalTo: "Passwords do not match." },
    swapSlotB: { differentFrom: "Choose two different slots." },
    adminPokemonType2: { differentFrom: "The second type must be different from the first." },
  };

  // onValid(event) runs with "this" set to the form, and only when every rule passes.
  // A view's init() runs on every visit, so attaching twice must be harmless.
  function attach(formSelector, rules, onValid) {
    const form = $(formSelector);
    if (form.data("validator")) return;
    form.validate({
      rules: rules || {},
      messages: MESSAGES,
      submitHandler: function (element, event) {
        onValid.call(element, event);
        return false;
      },
    });
    // Paste and autofill send no key events. Without this the error would only disappear when the field loses
    // focus, which moves the submit button away while the user is clicking it.
    form.on("input", ".is-invalid", function () {
      $(this).valid();
    });
  }

  // Clears the values, messages and red borders, for example when a modal is opened again.
  function reset(formSelector) {
    const form = $(formSelector);
    form[0].reset();
    const instance = form.data("validator");
    if (instance) instance.resetForm();
    form.find(".is-invalid").removeClass("is-invalid");
  }

  window.PokePlannerFormValidation = { RULES: RULES, attach: attach, reset: reset };
})(jQuery, window);
