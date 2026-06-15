<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { browser } from '$app/environment';
  import { auth } from '$lib/stores/auth';
  import { authApi } from '$lib/api/auth';

  let { children } = $props();
  let loading = $state(true);

  onMount(async () => {
    if (!browser) return;
    const token = localStorage.getItem('token');
    if (!token) { goto('/login'); return; }
    try {
      const user = await authApi.me();
      auth.setUser(user);
    } catch {
      auth.logout();
      goto('/login');
    } finally {
      loading = false;
    }
  });

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: '▦' },
    { href: '/transactions', label: 'Transactions', icon: '↕' },
    { href: '/budgets', label: 'Budgets', icon: '◎' },
    { href: '/accounts', label: 'Accounts', icon: '▣' },
  ];

  function isActive(href: string) {
    return $page.url.pathname === href;
  }
</script>

{#if loading}
  <div class="loading-screen">
    <div class="spinner"></div>
    <p>Loading your workspace…</p>
  </div>
{:else}
  <div class="app-shell">

    <!-- Sidebar -->
    <aside class="sidebar">

      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-icon">F</div>
        <span class="logo-text">FinTrack</span>
      </div>

      <!-- Nav links -->
     <nav class="sidebar-nav">
        {#each navLinks as link}
          <a href={link.href} class="nav-link {isActive(link.href) ? 'active' : ''}">
            <span class="nav-icon">{link.icon}</span>
            {link.label}
            {#if isActive(link.href)}<span class="nav-dot"></span>{/if}
          </a>
        {/each}
      </nav>

      <!-- Sign out -->
      <div class="sidebar-footer">
        <button
          onclick={() => { auth.logout(); goto('/login'); }}
          class="signout-btn"
        >
          <span>⎋</span>
          Sign out
        </button>
      </div>
    </aside>

    <!-- Main content -->
    <main class="main-content">
      <div class="content-inner">
        {@render children()}
      </div>
    </main>

  </div>
{/if}

<style>
  .loading-screen {
    min-height: 100vh;
    background: #f4f5f7;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .loading-screen p {
    font-size: 0.85rem;
    color: #999;
  }

  .spinner {
    width: 28px;
    height: 28px;
    border: 2.5px solid #f0c0c5;
    border-top-color: #e8445a;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .app-shell {
    min-height: 100vh;
    display: flex;
    background: #f4f5f7;
    font-family: 'Inter', system-ui, sans-serif;
  }

  /* ── Sidebar ── */
  .sidebar {
    width: 220px;
    flex-shrink: 0;
    background: #fff;
    border-right: 1px solid #f0f0f0;
    display: flex;
    flex-direction: column;
    box-shadow: 2px 0 12px rgba(0,0,0,0.04);
  }

  .sidebar-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 1.4rem 1.25rem 1.2rem;
    border-bottom: 1px solid #f5f5f5;
  }

  .logo-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: linear-gradient(135deg, #f06b7a, #e8445a);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
  }

  .logo-text {
    font-size: 1rem;
    font-weight: 700;
    color: #1a1a2e;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    letter-spacing: -0.02em;
  }

  .sidebar-nav {
    flex: 1;
    padding: 0.75rem 0.6rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .nav-link {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0.6rem 0.85rem;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    color: #888;
    text-decoration: none;
    transition: background 0.15s, color 0.15s;
    position: relative;
  }

  .nav-link:hover {
    background: #fdf0f1;
    color: #e8445a;
  }

  .nav-link.active {
    background: #fff0f1;
    color: #e8445a;
  }

  .nav-icon {
    font-size: 1rem;
    width: 18px;
    text-align: center;
    flex-shrink: 0;
  }

  .nav-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e8445a;
    margin-left: auto;
    flex-shrink: 0;
  }

  .sidebar-footer {
    padding: 0.75rem 0.6rem;
    border-top: 1px solid #f5f5f5;
  }

  .signout-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 0.6rem 0.85rem;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    color: #bbb;
    background: none;
    border: none;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .signout-btn:hover {
    background: #fff0f1;
    color: #e8445a;
  }

  /* ── Main ── */
  .main-content {
    flex: 1;
    overflow: auto;
  }

  .content-inner {
    max-width: 960px;
    margin: 0 auto;
    padding: 2rem 2.5rem;
  }
</style>