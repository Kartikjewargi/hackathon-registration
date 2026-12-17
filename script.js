/* ==========================================================================
   CodeSprint 2026 – Client-Side Logic & Validation (jQuery 3.7.1)
   ========================================================================== */

$(document).ready(function () {
    'use strict';

    const MAX_TEAMMATES = 3; // Plus 1 team leader = 4 total members
    const MAX_ABSTRACT_CHARS = 250;

    const $form = $('#registrationForm');
    const $teammatesContainer = $('#teammatesContainer');
    const $addTeammateBtn = $('#addTeammateBtn');
    const $teamSizeBadge = $('#teamSizeBadge');
    const $teammateLimitNote = $('#teammateLimitNote');
    const $abstractField = $('#project_abstract');
    const $abstractCounter = $('#abstractCounter');

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const PHONE_REGEX = /^\d{10}$/;
    const GITHUB_URL_REGEX = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\/?$/;

    let teammateUid = 0;

    /* ----------------------------------------------------------------------
       Helper Functions: Error Display & Clearing
       ---------------------------------------------------------------------- */
    function showFieldError($field, message) {
        $field.addClass('is-invalid').attr('aria-invalid', 'true');
        const $errorEl = $field.closest('.form-group').find('.error-message');
        $errorEl.text(message).addClass('visible');
    }

    function clearFieldError($field) {
        $field.removeClass('is-invalid').removeAttr('aria-invalid');
        const $errorEl = $field.closest('.form-group').find('.error-message');
        $errorEl.text('').removeClass('visible');
    }

    /* ----------------------------------------------------------------------
       Dynamic Teammate Management
       ---------------------------------------------------------------------- */
    function updateTeamState() {
        const $cards = $teammatesContainer.find('.teammate-card');
        const teammateCount = $cards.length;
        const totalSize = 1 + teammateCount;

        $teamSizeBadge.text('Team Size: ' + totalSize + ' / 4');
        $teamSizeBadge.toggleClass('is-full', totalSize === 4);

        // Renumber remaining teammate cards sequentially
        $cards.each(function (index) {
            $(this).find('.teammate-title').text('Teammate #' + (index + 1));
        });

        const remaining = MAX_TEAMMATES - teammateCount;
        if (remaining <= 0) {
            $addTeammateBtn.prop('disabled', true);
            $teammateLimitNote.text('Maximum team size of 4 members reached.');
        } else {
            $addTeammateBtn.prop('disabled', false);
            $teammateLimitNote.text(
                'You can add up to ' + remaining + ' more ' + (remaining === 1 ? 'teammate.' : 'teammates.')
            );
        }
    }

    function createTeammateCard(uid, number) {
        return $(`
            <div class="teammate-card" style="display: none;">
                <div class="teammate-card-header">
                    <h3 class="teammate-title">Teammate #${number}</h3>
                    <button type="button" class="btn btn-remove remove-teammate-btn" aria-label="Remove Teammate #${number}">
                        Remove
                    </button>
                </div>
                <div class="form-grid form-grid-three">
                    <div class="form-group">
                        <label for="member_name_${uid}">Full Name <span class="required">*</span></label>
                        <input
                            type="text"
                            id="member_name_${uid}"
                            name="member_name[]"
                            class="member-name-input"
                            placeholder="e.g., Priya Verma"
                            maxlength="100"
                            required
                        >
                        <span class="error-message" role="alert"></span>
                    </div>
                    <div class="form-group">
                        <label for="member_email_${uid}">Email Address <span class="required">*</span></label>
                        <input
                            type="email"
                            id="member_email_${uid}"
                            name="member_email[]"
                            class="member-email-input"
                            placeholder="e.g., priya@college.edu"
                            maxlength="150"
                            required
                        >
                        <span class="error-message" role="alert"></span>
                    </div>
                    <div class="form-group">
                        <label for="member_role_${uid}">Role <span class="required">*</span></label>
                        <select
                            id="member_role_${uid}"
                            name="member_role[]"
                            class="member-role-select"
                            required
                        >
                            <option value="">Select a role</option>
                            <option value="Developer">Developer</option>
                            <option value="ML / Data Engineer">ML / Data Engineer</option>
                            <option value="UI/UX Designer">UI/UX Designer</option>
                            <option value="Security / QA">Security / QA</option>
                        </select>
                        <span class="error-message" role="alert"></span>
                    </div>
                </div>
            </div>
        `);
    }

    $addTeammateBtn.on('click', function () {
        const currentCount = $teammatesContainer.find('.teammate-card').length;
        if (currentCount >= MAX_TEAMMATES) {
            return;
        }

        teammateUid += 1;
        const $card = createTeammateCard(teammateUid, currentCount + 1);
        $teammatesContainer.append($card);
        $card.slideDown(200);
        updateTeamState();
    });

    // Event delegation for removing a teammate card
    $teammatesContainer.on('click', '.remove-teammate-btn', function () {
        const $card = $(this).closest('.teammate-card');
        $card.slideUp(200, function () {
            $card.remove();
            updateTeamState();
        });
    });

    /* ----------------------------------------------------------------------
       Live Character Counter for Project Abstract
       ---------------------------------------------------------------------- */
    function updateAbstractCounter() {
        let value = $abstractField.val();
        if (value.length > MAX_ABSTRACT_CHARS) {
            value = value.slice(0, MAX_ABSTRACT_CHARS);
            $abstractField.val(value);
        }

        const len = value.length;
        $abstractCounter.text(len + ' / ' + MAX_ABSTRACT_CHARS + ' characters');
        $abstractCounter.toggleClass('near-limit', len >= 210 && len < MAX_ABSTRACT_CHARS);
        $abstractCounter.toggleClass('at-limit', len >= MAX_ABSTRACT_CHARS);
    }

    $abstractField.on('input', function () {
        updateAbstractCounter();
        if ($.trim($(this).val()).length > 0) {
            clearFieldError($(this));
        }
    });

    /* ----------------------------------------------------------------------
       Phone Input Sanitization (digits only)
       ---------------------------------------------------------------------- */
    $('#leader_phone').on('input', function () {
        const digitsOnly = $(this).val().replace(/\D/g, '').slice(0, 10);
        if ($(this).val() !== digitsOnly) {
            $(this).val(digitsOnly);
        }
        if (PHONE_REGEX.test(digitsOnly)) {
            clearFieldError($(this));
        }
    });

    /* ----------------------------------------------------------------------
       Field-Level Validation Functions
       ---------------------------------------------------------------------- */
    function validateRequiredText($field, label) {
        const val = $.trim($field.val());
        if (!val) {
            showFieldError($field, label + ' is required.');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    function validateSelect($field, label) {
        const val = $.trim($field.val());
        if (!val) {
            showFieldError($field, 'Please select a ' + label.toLowerCase() + '.');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    function validateEmail($field, label) {
        const val = $.trim($field.val());
        if (!val) {
            showFieldError($field, label + ' is required.');
            return false;
        }
        if (!EMAIL_REGEX.test(val)) {
            showFieldError($field, 'Please enter a valid email address.');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    function validatePhone($field) {
        const val = $.trim($field.val());
        if (!val) {
            showFieldError($field, 'Phone number is required.');
            return false;
        }
        if (!PHONE_REGEX.test(val)) {
            showFieldError($field, 'Phone number must contain exactly 10 digits.');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    function validateGithubUrl($field) {
        const val = $.trim($field.val());
        if (!val) {
            showFieldError($field, 'GitHub repository URL is required.');
            return false;
        }
        if (!val.startsWith('https://github.com/')) {
            showFieldError($field, 'URL must start with https://github.com/');
            return false;
        }
        if (!GITHUB_URL_REGEX.test(val)) {
            showFieldError($field, 'Please enter a valid GitHub repository URL (e.g., https://github.com/user/repo).');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    function validateAbstract($field) {
        const raw = $field.val();
        const trimmed = $.trim(raw);
        if (!trimmed) {
            showFieldError($field, 'Project idea / abstract is required.');
            return false;
        }
        if (raw.length > MAX_ABSTRACT_CHARS) {
            showFieldError($field, 'Project abstract must not exceed ' + MAX_ABSTRACT_CHARS + ' characters.');
            return false;
        }
        clearFieldError($field);
        return true;
    }

    /* ----------------------------------------------------------------------
       Live Error Clearing on Input / Change (including dynamic fields)
       ---------------------------------------------------------------------- */
    $form.on('input change', 'input, select, textarea', function () {
        const $field = $(this);
        const id = $field.attr('id') || '';

        if (id === 'team_name') {
            validateRequiredText($field, 'Team name');
        } else if (id === 'college_name') {
            validateRequiredText($field, 'College / Institution name');
        } else if (id === 'hackathon_track') {
            validateSelect($field, 'Hackathon track');
        } else if (id === 'github_url') {
            validateGithubUrl($field);
        } else if (id === 'project_abstract') {
            validateAbstract($field);
        } else if (id === 'leader_name') {
            validateRequiredText($field, 'Full name');
        } else if (id === 'leader_email') {
            validateEmail($field, 'Email address');
        } else if (id === 'leader_phone') {
            if (PHONE_REGEX.test($.trim($field.val()))) {
                clearFieldError($field);
            }
        } else if ($field.hasClass('member-name-input')) {
            validateRequiredText($field, 'Teammate name');
        } else if ($field.hasClass('member-email-input')) {
            validateEmail($field, 'Teammate email');
        } else if ($field.hasClass('member-role-select')) {
            validateSelect($field, 'Role');
        }
    });

    /* ----------------------------------------------------------------------
       Full Form Validation on Submit
       ---------------------------------------------------------------------- */
    $form.on('submit', function (event) {
        let isValid = true;
        const seenEmails = new Set();

        if (!validateRequiredText($('#team_name'), 'Team name')) {
            isValid = false;
        }
        if (!validateRequiredText($('#college_name'), 'College / Institution name')) {
            isValid = false;
        }
        if (!validateSelect($('#hackathon_track'), 'Hackathon track')) {
            isValid = false;
        }
        if (!validateGithubUrl($('#github_url'))) {
            isValid = false;
        }
        if (!validateAbstract($abstractField)) {
            isValid = false;
        }
        if (!validateRequiredText($('#leader_name'), 'Team leader name')) {
            isValid = false;
        }

        const $leaderEmail = $('#leader_email');
        if (!validateEmail($leaderEmail, 'Team leader email')) {
            isValid = false;
        } else {
            seenEmails.add($.trim($leaderEmail.val()).toLowerCase());
        }

        if (!validatePhone($('#leader_phone'))) {
            isValid = false;
        }

        // Validate all dynamically added teammates
        const $teammateCards = $teammatesContainer.find('.teammate-card');
        if ($teammateCards.length > MAX_TEAMMATES) {
            isValid = false;
        }

        $teammateCards.each(function () {
            const $card = $(this);
            const $name = $card.find('.member-name-input');
            const $email = $card.find('.member-email-input');
            const $role = $card.find('.member-role-select');

            if (!validateRequiredText($name, 'Teammate name')) {
                isValid = false;
            }

            if (!validateEmail($email, 'Teammate email')) {
                isValid = false;
            } else {
                const normalizedEmail = $.trim($email.val()).toLowerCase();
                if (seenEmails.has(normalizedEmail)) {
                    showFieldError($email, 'Duplicate email address. Each team member must have a unique email.');
                    isValid = false;
                } else {
                    seenEmails.add(normalizedEmail);
                }
            }

            if (!validateSelect($role, 'Role')) {
                isValid = false;
            }
        });

        if (!isValid) {
            event.preventDefault();
            const $firstInvalid = $form.find('.is-invalid').first();
            if ($firstInvalid.length) {
                $('html, body').animate(
                    { scrollTop: $firstInvalid.offset().top - 110 },
                    350,
                    function () {
                        $firstInvalid.trigger('focus');
                    }
                );
            }
        }
    });

    // Initialize UI counters on load
    updateTeamState();
    updateAbstractCounter();
});
