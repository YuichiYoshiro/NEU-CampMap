// ==========================================
// SUPABASE AUTHENTICATION & SESSION MANAGEMENT
// ==========================================
const supabaseClient = window.supabase.createClient(
  'https://vgfbsvkhpvrcaymwwpqo.supabase.co',
  'sb_publishable_W6h8U0z7dTjvfvRry5thiA_Xbil-73o'
);
let currentUserSession = null;

/**
 * Signs in with an institutional email and navigates to dashboard.html.
 * @param {Event} e - Form submit event
 */
async function handleAuthSubmit(e) {
  e.preventDefault();
  const emailInput = document.getElementById('authEmail');
  const passwordInput = document.getElementById('authPassword');
  const submitButton = document.getElementById('authSubmitBtn');
  const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
  const password = passwordInput ? passwordInput.value : '';

  if (!email.endsWith('@neu.edu.ph')) {
    showAuthError('Please use your institutional email ending in @neu.edu.ph.');
    return;
  }

  hideAuthError();
  if (submitButton) submitButton.disabled = true;

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      console.error('Supabase sign-in error:', error);
      showAuthError('Sign in failed. Check your institutional email and password.');
      return;
    }

    if (!data.user) {
      showAuthError('Sign in failed. Please try again.');
      return;
    }

    currentUserSession = data.user;
    window.location.href = 'dashboard.html';
  } catch (err) {
    console.error('Authentication submit error:', err);
    showAuthError('Unable to connect to sign-in. Check your connection and try again.');
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

async function handlePasswordResetRequest() {
  const emailInput = document.getElementById('authEmail');
  const resetButton = document.getElementById('passwordResetBtn');
  const email = emailInput ? emailInput.value.trim().toLowerCase() : '';

  hideAuthError();
  hideAuthStatus();
  if (!emailInput || !emailInput.validity.valid || !email.endsWith('@neu.edu.ph')) {
    showAuthError('Enter a valid institutional email before requesting a reset.');
    return;
  }
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
    showAuthError('Open this site through localhost or HTTPS before requesting a reset.');
    return;
  }

  if (resetButton) resetButton.disabled = true;

  try {
    const redirectTo = new URL('reset-password.html', window.location.href).href;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;

    showAuthStatus(`If an account exists for ${email}, a password reset email has been sent. Check your inbox and spam folder.`);
  } catch (err) {
    console.error('Password reset request error:', err);
    const message = err && typeof err.message === 'string' ? err.message : 'Unexpected error';
    if (/rate.?limit/i.test(message)) {
      showAuthError('Supabase is temporarily limiting password reset emails. Wait before trying again; repeated clicks will not bypass the limit.');
    } else {
      showAuthError(`Password reset failed: ${message}`);
    }
  } finally {
    if (resetButton) resetButton.disabled = false;
  }
}

async function handlePasswordUpdate(e) {
  e.preventDefault();
  const passwordInput = document.getElementById('resetNewPassword');
  const confirmationInput = document.getElementById('resetConfirmPassword');
  const submitButton = document.getElementById('resetPasswordSubmitBtn');
  const password = passwordInput ? passwordInput.value : '';
  const confirmation = confirmationInput ? confirmationInput.value : '';

  if (password.length < 6) {
    showAuthError('Password must be at least 6 characters long.');
    return;
  }
  if (password !== confirmation) {
    showAuthError('The passwords do not match.');
    return;
  }

  hideAuthError();
  hideAuthStatus();
  if (submitButton) submitButton.disabled = true;

  try {
    const { error } = await supabaseClient.auth.updateUser({ password });
    if (error) throw error;

    showAuthStatus('Password updated. You can now use your new password.');
    const form = document.getElementById('resetPasswordForm');
    if (form) form.reset();
  } catch (err) {
    console.error('Password update error:', err);
    showAuthError('Unable to update your password. Request a new reset link and try again.');
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

function openChangePasswordModal() {
  const modal = document.getElementById('changePasswordModal');
  const passwordInput = document.getElementById('changeNewPassword');
  hideAuthError();
  hideAuthStatus();
  if (modal) modal.classList.remove('hidden');
  if (passwordInput) passwordInput.focus();
}

function closeChangePasswordModal() {
  const modal = document.getElementById('changePasswordModal');
  const form = document.getElementById('changePasswordForm');
  if (modal) modal.classList.add('hidden');
  if (form) form.reset();
  hideAuthError();
  hideAuthStatus();
}

async function handleChangePassword(e) {
  e.preventDefault();
  const passwordInput = document.getElementById('changeNewPassword');
  const confirmationInput = document.getElementById('changeConfirmPassword');
  const submitButton = document.getElementById('changePasswordSubmitBtn');
  const password = passwordInput ? passwordInput.value : '';
  const confirmation = confirmationInput ? confirmationInput.value : '';

  if (password.length < 6) {
    showAuthError('Password must be at least 6 characters long.');
    return;
  }
  if (password !== confirmation) {
    showAuthError('The passwords do not match.');
    return;
  }

  hideAuthError();
  hideAuthStatus();
  if (submitButton) submitButton.disabled = true;

  try {
    const { error } = await supabaseClient.auth.updateUser({ password });
    if (error) throw error;

    showAuthStatus('Password updated successfully.');
    if (passwordInput) passwordInput.value = '';
    if (confirmationInput) confirmationInput.value = '';
  } catch (err) {
    console.error('Password change error:', err);
    showAuthError('Unable to change your password. Please try again.');
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

/**
 * Updates desktop and mobile user email labels.
 * @param {string} email
 */
function updateUserUI(email) {
  const desktopEmail = document.getElementById('userProfileEmail');
  const mobileEmail = document.getElementById('mobileUserEmail');
  if (desktopEmail) desktopEmail.textContent = email;
  if (mobileEmail) mobileEmail.textContent = email;
}

/**
 * Signs out and returns the user to login.html.
 */
async function logoutUser() {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      console.error('Supabase sign-out error:', error);
      window.alert('Unable to sign out. Please try again.');
      return;
    }

    currentUserSession = null;
    window.location.href = 'login.html';
  } catch (err) {
    console.error('Logout error:', err);
    window.alert('Unable to sign out. Please try again.');
  }
}

/**
 * Displays an authentication error message banner.
 * @param {string} msg
 */
function showAuthError(msg) {
  const errBox = document.getElementById('authErrorMsg');
  const errText = document.getElementById('authErrorText');
  if (errText) errText.textContent = msg;
  if (errBox) errBox.classList.remove('hidden');
}

function showAuthStatus(msg) {
  const statusBox = document.getElementById('authStatusMsg');
  const statusText = document.getElementById('authStatusText');
  if (statusText) statusText.textContent = msg;
  if (statusBox) statusBox.classList.remove('hidden');
}

/**
 * Hides the authentication error banner.
 */
function hideAuthError() {
  const errBox = document.getElementById('authErrorMsg');
  if (errBox) errBox.classList.add('hidden');
}

function hideAuthStatus() {
  const statusBox = document.getElementById('authStatusMsg');
  if (statusBox) statusBox.classList.add('hidden');
}

window.addEventListener('DOMContentLoaded', async () => {
  const isDashboard = window.location.pathname.toLowerCase().endsWith('dashboard.html');
  const isResetPasswordPage = window.location.pathname.toLowerCase().endsWith('reset-password.html');

  try {
    if (isResetPasswordPage) {
      const recoveryError = new URLSearchParams(window.location.hash.slice(1)).get('error_code');
      if (recoveryError === 'otp_expired') {
        const pendingMessage = document.getElementById('resetLinkPending');
        if (pendingMessage) pendingMessage.classList.add('hidden');
        showAuthError('This reset link has expired or was already used. Request a new email and use the latest link once.');
        return;
      }
    }

    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;

    const session = data.session;
    if (isDashboard && !session) {
      window.location.replace('login.html');
      return;
    }

    if (isResetPasswordPage) {
      const pendingMessage = document.getElementById('resetLinkPending');
      if (pendingMessage) pendingMessage.classList.add('hidden');
      if (!session) {
        showAuthError('This reset link is invalid or expired. Request a new one from the login page.');
        return;
      }

      const resetForm = document.getElementById('resetPasswordForm');
      if (resetForm) resetForm.classList.remove('hidden');
    }

    if (session && session.user) {
      currentUserSession = session.user;
      updateUserUI(session.user.email || 'Student');
    }

  } catch (err) {
    console.error('Session check error:', err);
    if (isDashboard) {
      window.alert('Unable to verify your sign-in. Please sign in again.');
      window.location.replace('login.html');
    } else if (isResetPasswordPage) {
      const pendingMessage = document.getElementById('resetLinkPending');
      if (pendingMessage) pendingMessage.classList.add('hidden');
      showAuthError('Unable to verify this reset link. Request a new one and try again.');
    } else {
      showAuthError('Unable to connect to sign-in. Check your connection and try again.');
    }
  }
});
