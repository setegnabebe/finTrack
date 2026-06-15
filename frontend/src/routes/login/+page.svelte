<script lang="ts">
  import { goto } from '$app/navigation';
  import { authApi } from '$lib/api/auth';
  import { auth } from '$lib/stores/auth';

  let email = $state('');
  let password = $state('');
  let error = $state('');
  let loading = $state(false);

  async function handleLogin() {
    error = ''; loading = true;
    try {
      const { access_token } = await authApi.login(email, password);
      auth.setToken(access_token);
      goto('/dashboard');
    } catch (e: any) {
      error = e.message || 'Invalid email or password';
    } finally { loading = false; }
  }
</script>

<div class="auth-page">
  <div class="auth-card">

    <!-- Left: form -->
    <div class="auth-form">
      <h1>Sign in</h1>
      <p class="auth-sub">Welcome back to FinTrack</p>

      {#if error}
        <div class="auth-error">{error}</div>
      {/if}

      <label class="field-label" for="email">Email</label>
      <input id="email" type="email" bind:value={email} placeholder="you@example.com" class="pill-input" />

      <label class="field-label" for="password">Password</label>
      <input id="password" type="password" bind:value={password} placeholder="••••••••"
        class="pill-input" onkeydown={(e) => e.key === 'Enter' && handleLogin()} />

      <button onclick={handleLogin} disabled={loading} class="pill-btn primary">
        {loading ? 'Signing in…' : 'Sign in'}
      </button>

      <div class="auth-footer-row">
        <label class="remember">
          <input type="checkbox" /> Remember me
        </label>
        <a href="/register">Forgot password?</a>
      </div>
    </div>

    <!-- Right: colored panel -->
    <div class="auth-panel">
      <div class="auth-panel-icon">$</div>
      <h2>Welcome to FinTrack</h2>
      <p>Don't have an account?</p>
      <a href="/register" class="pill-btn outline">Sign up</a>
    </div>

  </div>
</div>

<style>
  .auth-page {
    min-height: 100vh;
    background: #f4f5f7;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .auth-card {
    display: flex;
    width: 100%;
    max-width: 720px;
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 8px 40px rgba(0,0,0,0.10);
  }

  .auth-form {
    flex: 1;
    background: #fff;
    padding: 3rem 2.5rem;
    display: flex;
    flex-direction: column;
  }

  h1 {
    font-size: 1.5rem;
    font-weight: 600;
    color: #1a1a2e;
    margin: 0 0 0.25rem;
    font-family: 'Space Grotesk', system-ui, sans-serif;
  }

  .auth-sub {
    font-size: 0.85rem;
    color: #888;
    margin: 0 0 1.75rem;
  }

  .auth-error {
    background: #fff0f0;
    border: 1px solid #ffd0d0;
    color: #c0392b;
    padding: 0.6rem 1rem;
    border-radius: 50px;
    font-size: 0.8rem;
    margin-bottom: 1rem;
  }

  .field-label {
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #999;
    margin-bottom: 0.4rem;
    margin-top: 0.75rem;
  }

  .pill-input {
    width: 100%;
    padding: 0.7rem 1.1rem;
    border-radius: 50px;
    border: 1px solid #e8e8e8;
    background: #f7f8fa;
    font-size: 0.875rem;
    color: #1a1a2e;
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
    font-family: 'Inter', system-ui, sans-serif;
    margin-bottom: 0.25rem;
    box-sizing: border-box;
  }

  .pill-input:focus {
    border-color: #e8445a;
    box-shadow: 0 0 0 3px rgba(232, 68, 90, 0.12);
    background: #fff;
  }

  .pill-btn {
    width: 100%;
    padding: 0.75rem;
    border-radius: 50px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: opacity 0.15s, transform 0.1s;
    margin-top: 1.25rem;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .pill-btn:active { transform: scale(0.98); }
  .pill-btn:disabled { opacity: 0.6; cursor: not-allowed; }

  .pill-btn.primary {
    background: linear-gradient(135deg, #f06b7a, #e8445a);
    color: #fff;
  }

  .pill-btn.outline {
    background: transparent;
    border: 1.5px solid rgba(255,255,255,0.7);
    color: #fff;
    margin-top: 0;
    width: auto;
    padding: 0.6rem 1.5rem;
  }

  .auth-footer-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 1rem;
    font-size: 0.8rem;
    color: #999;
  }

  .remember {
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }

  .auth-footer-row a {
    color: #999;
    text-decoration: none;
    font-size: 0.8rem;
  }

  .auth-footer-row a:hover { color: #e8445a; }

  /* Right panel */
  .auth-panel {
    width: 260px;
    background: linear-gradient(145deg, #f06b7a, #e8445a);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2.5rem 2rem;
    text-align: center;
    gap: 0.75rem;
  }

  .auth-panel-icon {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: rgba(255,255,255,0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.4rem;
    font-weight: 700;
    color: #fff;
    margin-bottom: 0.5rem;
  }

  .auth-panel h2 {
    font-size: 1.1rem;
    font-weight: 600;
    color: #fff;
    margin: 0;
    font-family: 'Space Grotesk', system-ui, sans-serif;
  }

  .auth-panel p {
    font-size: 0.8rem;
    color: rgba(255,255,255,0.75);
    margin: 0;
  }
</style>