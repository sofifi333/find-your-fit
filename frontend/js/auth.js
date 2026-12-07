// Makes the Login and Sign Up forms work.
// Used on login.html and signup.html (after api.js).

const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault(); // stop the browser from reloading the page
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage(loginForm, '');

    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        json: {
          email: loginForm.email.value,
          password: loginForm.password.value,
        },
      });
      saveToken(data.token);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showMessage(loginForm, err.message);
      button.disabled = false;
    }
  });
}

if (signupForm) {
  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = signupForm.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage(signupForm, '');

    try {
      const data = await api('/api/auth/signup', {
        method: 'POST',
        json: {
          username: signupForm.username.value,
          email: signupForm.email.value,
          password: signupForm.password.value,
        },
      });
      saveToken(data.token); // signing up also logs you in
      window.location.href = 'dashboard.html';
    } catch (err) {
      showMessage(signupForm, err.message);
      button.disabled = false;
    }
  });
}
