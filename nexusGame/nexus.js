document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("sign-up-form");
    if (!form) return;

    const callsignInput = document.getElementById("callsign");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmInput = document.getElementById("confirm-password");
    const termsInput = document.getElementById("terms");
    const submitButton = document.getElementById("submit-btn");
    const liveRegion = document.getElementById("live-region");
    const slashEl = document.querySelector(".slash");

    const counterEl = document.getElementById("counter");
    const previewEl = document.getElementById("operator-callsign-preview");

    const statusEls = {
        callsign: document.querySelector(".callsign-status"),
        email: document.querySelector(".email-status"),
        password: document.querySelector(".password-status"),
        confirm: document.querySelector(".confirm-password-status"),
        terms: document.querySelector(".terms-status"),
    };

    const fieldUI = {
        callsign: {
            input: callsignInput,
            control: document.getElementById("callsign-control"),
            check: document.getElementById("callsign-check"),
            error: document.getElementById("callsign-error"),
        },
        email: {
            input: emailInput,
            control: document.getElementById("email-control"),
            check: document.getElementById("email-check"),
            error: document.getElementById("email-error"),
        },
        password: {
            input: passwordInput,
            control: document.getElementById("password-control"),
            check: document.getElementById("password-check"),
            error: document.getElementById("password-error"),
            toggleBtn: document.getElementById("toggle-password"),
            labelName: "password",
            segments: Array.from(document.querySelectorAll("#password-strength .strength-segment")),
            labelEl: document.getElementById("strength-label"),
        },
        confirm: {
            input: confirmInput,
            control: document.getElementById("confirm-control"),
            check: document.getElementById("confirm-check"),
            error: document.getElementById("confirm-error"),
            toggleBtn: document.getElementById("toggle-confirm-password"),
            labelName: "confirm password",
        },
    };

    const termsErrorEl = document.getElementById("terms-error");
    const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

    const state = {
        callsign: { checked: false },
        email: { checked: false },
        password: { checked: false },
        confirm: { checked: false },
        terms: { checked: false },
        isSubmitting: false,
    };

    function announce(message) {
        if (!liveRegion) return;
        liveRegion.textContent = "";
        requestAnimationFrame(() => {
            liveRegion.textContent = message;
        });
    }

    function setToggleIcon(toggleBtn, showing, labelName) {
        if (!toggleBtn) return;
        toggleBtn.setAttribute("aria-pressed", String(showing));
        toggleBtn.setAttribute(
            "aria-label",
            `${showing ? "Hide" : "Show"} ${labelName}`
        );
        const img = toggleBtn.querySelector("img");
        if (img) {
            img.src = showing
                ? "../assets/images/icon-eye-off.svg"
                : "../assets/images/icon-eye.svg";
        }
    }

    function setupPasswordToggle(input, toggleBtn, labelName) {
        if (!toggleBtn) return;
        toggleBtn.addEventListener("click", () => {
            const nextShowing = input.type === "password";
            input.type = nextShowing ? "text" : "password";
            setToggleIcon(toggleBtn, nextShowing, labelName);
            announce(`${labelName} ${nextShowing ? "shown" : "hidden"}`);
        });
    }

    setupPasswordToggle(passwordInput, fieldUI.password.toggleBtn, "password");
    setupPasswordToggle(confirmInput, fieldUI.confirm.toggleBtn, "confirm password");

    function hideAllRevealedPasswords() {
        [
            { input: passwordInput, btn: fieldUI.password.toggleBtn, label: "password" },
            { input: confirmInput, btn: fieldUI.confirm.toggleBtn, label: "confirm password" },
        ].forEach(({ input, btn, label }) => {
            if (input.type !== "password") {
                input.type = "password";
            }
            setToggleIcon(btn, false, label);
        });
    }

    function calculatePasswordStrength(value) {
        if (!value) {
            return { score: 0, label: "" };
        }
        if (value.length < 8) {
            return { score: 1, label: "Weak" };
        }

        let points = 1; // 8+ characters
        if (value.length >= 12) points += 1;
        if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
        if (/\d/.test(value)) points += 1;
        if (/[^A-Za-z0-9]/.test(value)) points += 1;

        const capped = Math.min(4, points);
        return { score: capped, label: strengthLabels[capped] };
    }

    function updateStrengthMeter() {
        const { score, label } = calculatePasswordStrength(passwordInput.value);
        const { segments, labelEl } = fieldUI.password;
        if (!segments || !labelEl) return;

        if (!passwordInput.value) {
            segments.forEach((seg) => {
                seg.removeAttribute("data-strength");
            });
            labelEl.textContent = "";
            labelEl.removeAttribute("data-strength");
            return;
        }

        const token = label.toLowerCase();
        segments.forEach((seg, index) => {
            if (index < score) {
                seg.setAttribute("data-strength", token);
            } else {
                seg.removeAttribute("data-strength");
            }
        });

        labelEl.textContent = label;
        labelEl.setAttribute("data-strength", token);
    }

    function validateCallsign(includeEmpty) {
        const trimmed = callsignInput.value.trim();
        if (!trimmed) {
            return includeEmpty ? "Callsign is required." : "";
        }
        if (trimmed.length < 3 || trimmed.length > 20) {
            return "Callsign must be between 3 and 20 characters.";
        }
        if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
            return "Callsign can only use letters, numbers, _ or -.";
        }
        return "";
    }

    function validateEmail(includeEmpty) {
        const trimmed = emailInput.value.trim();
        if (!trimmed) {
            return includeEmpty ? "Email is required." : "";
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            return "Enter a valid email address.";
        }
        return "";
    }

    function validatePassword(includeEmpty) {
        const value = passwordInput.value;
        if (!value) {
            return includeEmpty ? "Password is required." : "";
        }
        if (value.length < 8) {
            return "Password must be at least 8 characters.";
        }
        return "";
    }

    function validateConfirm(includeEmpty) {
        const value = confirmInput.value;
        if (!value) {
            return includeEmpty ? "Please confirm your password." : "";
        }
        if (value !== passwordInput.value) {
            return "Passwords do not match.";
        }
        return "";
    }

    function validateTerms(includeError) {
        if (!termsInput.checked) {
            return includeError ? "You must accept the terms and privacy policy." : "";
        }
        return "";
    }

    function isFieldValueValid(fieldKey) {
        if (fieldKey === "callsign") return validateCallsign(true) === "";
        if (fieldKey === "email") return validateEmail(true) === "";
        if (fieldKey === "password") return validatePassword(true) === "";
        if (fieldKey === "confirm") return validateConfirm(true) === "";
        return false;
    }

    function updateOperatorPreview() {
        if (!previewEl) return;
        const trimmed = callsignInput.value.trim();
        if (trimmed && validateCallsign(true) === "") {
            previewEl.textContent = trimmed;
            previewEl.classList.remove("is-unassigned");
        } else {
            previewEl.textContent = "unassigned";
            previewEl.classList.add("is-unassigned");
        }
    }

    function setStatusBadge(el, text, variant) {
        if (!el) return;
        el.textContent = text;
        el.classList.remove("status-ready", "status-invalid");
        if (variant === "ready") el.classList.add("status-ready");
        if (variant === "invalid") el.classList.add("status-invalid");
    }

    function renderTextField(fieldKey, showEmptyMessage) {
        const ui = fieldUI[fieldKey];
        const isChecked = state[fieldKey].checked;
        const valid = isFieldValueValid(fieldKey);

        let message = "";
        if (isChecked) {
            if (fieldKey === "callsign") message = validateCallsign(showEmptyMessage);
            if (fieldKey === "email") message = validateEmail(showEmptyMessage);
            if (fieldKey === "password") message = validatePassword(showEmptyMessage);
            if (fieldKey === "confirm") message = validateConfirm(showEmptyMessage);
        }

        const hasError = Boolean(message);
        ui.error.textContent = message;
        ui.error.hidden = !hasError;
        ui.input.setAttribute("aria-invalid", String(hasError));
        ui.control.classList.toggle("is-invalid", hasError);

        const showCheck = isChecked && valid;
        ui.check.hidden = !showCheck;
        ui.control.classList.toggle("is-valid", showCheck);

        if (showCheck) {
            setStatusBadge(statusEls[fieldKey], "ready", "ready");
        } else if (hasError) {
            setStatusBadge(statusEls[fieldKey], "invalid", "invalid");
        } else {
            setStatusBadge(statusEls[fieldKey], "pending", "");
        }

        return valid;
    }

    function renderTerms(showError) {
        const message = showError ? validateTerms(true) : "";
        const hasError = Boolean(message);
        termsErrorEl.textContent = message;
        termsErrorEl.hidden = !hasError;
        termsInput.setAttribute("aria-invalid", String(hasError));

        if (termsInput.checked) {
            setStatusBadge(statusEls.terms, "ready", "ready");
        } else if (hasError) {
            setStatusBadge(statusEls.terms, "invalid", "invalid");
        } else {
            setStatusBadge(statusEls.terms, "required", "");
        }

        return termsInput.checked;
    }

    function updateReadyCounter() {
        const readyCount = [
            state.callsign.checked && isFieldValueValid("callsign"),
            state.email.checked && isFieldValueValid("email"),
            state.password.checked && isFieldValueValid("password"),
            state.confirm.checked && isFieldValueValid("confirm"),
            termsInput.checked,
        ].filter(Boolean).length;

        if (counterEl) {
            counterEl.textContent = `${readyCount}/5 ready`;
        }
    }

    function handleBlur(fieldKey, inputEl) {
        if (state.isSubmitting) return;
        const hasContent =
            fieldKey === "callsign"
                ? inputEl.value.trim().length > 0
                : inputEl.value.length > 0;

        if (hasContent) {
            state[fieldKey].checked = true;
            renderTextField(fieldKey, false);
            if (fieldKey === "callsign") updateOperatorPreview();
            updateReadyCounter();
        }
    }

    function handleInput(fieldKey) {
        if (state.isSubmitting) return;

        if (fieldKey === "password") {
            updateStrengthMeter();
        }
        if (fieldKey === "callsign") {
            updateOperatorPreview();
        }

        if (state[fieldKey].checked) {
            renderTextField(fieldKey, false);
        }

        if (fieldKey === "password" && state.confirm.checked) {
            renderTextField("confirm", false);
        }

        updateReadyCounter();
    }

    callsignInput.addEventListener("blur", () => handleBlur("callsign", callsignInput));
    emailInput.addEventListener("blur", () => handleBlur("email", emailInput));
    passwordInput.addEventListener("blur", () => handleBlur("password", passwordInput));
    confirmInput.addEventListener("blur", () => handleBlur("confirm", confirmInput));

    callsignInput.addEventListener("input", () => handleInput("callsign"));
    emailInput.addEventListener("input", () => handleInput("email"));
    passwordInput.addEventListener("input", () => handleInput("password"));
    confirmInput.addEventListener("input", () => handleInput("confirm"));

    termsInput.addEventListener("change", () => {
        if (state.isSubmitting) return;
        if (termsInput.checked) {
            state.terms.checked = true;
            renderTerms(false);
        } else if (state.terms.checked) {
            renderTerms(true);
        }
        updateReadyCounter();
    });

    function lockForm() {
        form.querySelectorAll("input, button").forEach((el) => {
            el.disabled = true;
        });
        form.querySelectorAll("a").forEach((link) => {
            link.setAttribute("aria-disabled", "true");
            link.setAttribute("tabindex", "-1");
        });
    }

    function escapeHtml(str) {
        return str
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
    }

    function showSuccessState() {
        const callsignValue = callsignInput.value.trim();
        form.innerHTML = `
            <div class="success-panel" role="status" aria-live="polite">
                <img src="../assets/images/icon-hex-check.svg" alt="" aria-hidden="true" class="success-icon">
                <h2 class="success-heading" tabindex="-1">Identity Initialized</h2>
                <p class="success-copy">
                    Welcome to NEONCORE, <strong>${escapeHtml(callsignValue)}</strong>.
                    Your operator credentials are active.
                </p>
            </div>
        `;
        const heading = form.querySelector(".success-heading");
        if (heading) {
            heading.focus();
            announce(`${slashEl.textContent} Handshake Complete for ${callsignValue}. Welcome to NEONCORE.`);
        }
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (state.isSubmitting) return;

        state.callsign.checked = true;
        state.email.checked = true;
        state.password.checked = true;
        state.confirm.checked = true;
        state.terms.checked = true;

        const checks = [
            { valid: renderTextField("callsign", true), el: callsignInput },
            { valid: renderTextField("email", true), el: emailInput },
            { valid: renderTextField("password", true), el: passwordInput },
            { valid: renderTextField("confirm", true), el: confirmInput },
            { valid: renderTerms(true), el: termsInput },
        ];

        updateOperatorPreview();
        updateReadyCounter();

        const invalid = checks.filter((item) => !item.valid);
        if (invalid.length > 0) {
            const count = invalid.length;
            const message = `${count} ${count === 1 ? "field needs" : "fields need"} attention`;
            invalid[0].el.focus();
            announce(message);
            return;
        }

        state.isSubmitting = true;
        hideAllRevealedPasswords();
        lockForm();

        if (submitButton) {
            submitButton.textContent = "Transmitting_";
        }
        announce("Transmitting account initialization.");

        setTimeout(() => {
            showSuccessState();
        }, 1200);
    });

    updateStrengthMeter();
    updateOperatorPreview();
    updateReadyCounter();
});