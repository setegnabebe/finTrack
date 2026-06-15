<script lang="ts">
  import { onMount } from 'svelte';
  import { accountsApi } from '$lib/api/accounts';
  import type { Account } from '$lib/types';

  let accounts = $state<Account[]>([]);
  let loading = $state(true);
  let showForm = $state(false);
  let name = $state('');
  let balance = $state('');
  let submitting = $state(false);
  let error = $state('');

  const accountGradients = [
    'linear-gradient(135deg,#e8445a,#f06b7a)',
    'linear-gradient(135deg,#6366f1,#818cf8)',
    'linear-gradient(135deg,#10b981,#34d399)',
    'linear-gradient(135deg,#f59e0b,#fbbf24)',
    'linear-gradient(135deg,#8b5cf6,#a78bfa)',
    'linear-gradient(135deg,#0ea5e9,#38bdf8)',
  ];

  onMount(async () => {
    try { accounts = await accountsApi.list(); }
    finally { loading = false; }
  });

  function money(n: string | number) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(n));
  }

  let totalBalance = $derived(accounts.reduce((s, a) => s + Number(a.balance), 0));

  async function handleSubmit() {
    if (!name) return;
    submitting = true; error = '';
    try {
      const acc = await accountsApi.create(name, parseFloat(balance) || 0);
      accounts = [...accounts, acc];
      name = ''; balance = ''; showForm = false;
    } catch (e: any) { error = e.message; }
    finally { submitting = false; }
  }
</script>

<div class="page">

  <div class="page-hdr">
    <div>
      <p class="eyebrow">Money</p>
      <h1>Accounts</h1>
    </div>
    <button onclick={() => showForm = !showForm} class="btn-primary">
      {showForm ? '✕ Cancel' : '+ Add account'}
    </button>
  </div>

  <!-- Total balance hero -->
  <div class="hero-card">
    <p class="hero-label">Total across all accounts</p>
    <p class="hero-val">{money(totalBalance)}</p>
    <p class="hero-sub">{accounts.length} account{accounts.length !== 1 ? 's' : ''} · updated just now</p>
    <svg class="hero-wave" viewBox="0 0 200 60" preserveAspectRatio="none">
      <polyline points="0,50 33,35 66,42 100,18 133,28 166,8 200,14" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>

  <!-- Add form -->
  {#if showForm}
    <div class="card">
      <p class="card-title">New account</p>
      {#if error}<div class="error-box">{error}</div>{/if}
      <div class="form-grid">
        <div class="field">
          <label for="accName">Account name</label>
          <input id="accName" type="text" bind:value={name} placeholder="e.g. CBE, Telebirr, Cash" class="pill-input" />
        </div>
        <div class="field">
          <label for="initBal">Initial balance (ETB / USD)</label>
          <input id="initBal" type="number" bind:value={balance} placeholder="0.00" min="0" step="0.01" class="pill-input" />
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:1rem">
        <button onclick={handleSubmit} disabled={submitting} class="btn-primary">
          {submitting ? 'Saving…' : 'Save account'}
        </button>
      </div>
    </div>
  {/if}

  <!-- Account cards -->
  {#if loading}
    <div class="acc-grid">
      {#each [1,2,3] as _}
        <div class="skeleton-card"></div>
      {/each}
    </div>
  {:else if accounts.length === 0}
    <div class="empty-card">
      <p class="empty-icon">🏦</p>
      <p class="empty-title">No accounts yet</p>
      <p class="empty-sub">Add an account to start tracking your money</p>
      <button onclick={() => showForm = true} class="btn-primary" style="margin-top:1rem">Add your first account</button>
    </div>
  {:else}
    <div class="acc-grid">
      {#each accounts as acc, i}
        <div class="acc-card" style="background:{accountGradients[i % accountGradients.length]}">
          <div class="acc-top">
            <p class="acc-name">{acc.name}</p>
            <div class="acc-badge">active</div>
          </div>
          <p class="acc-balance">{money(acc.balance)}</p>
          <div class="acc-bottom">
            <p class="acc-since">Since {new Date(acc.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</p>
            <div class="acc-pct">
              {#if totalBalance > 0}
                {Math.round((Number(acc.balance) / totalBalance) * 100)}% of total
              {/if}
            </div>
          </div>
        </div>
      {/each}
      <!-- Add new card -->
      <button onclick={() => showForm = true} class="acc-add-card">
        <span class="add-plus">+</span>
        <span class="add-label">Add account</span>
      </button>
    </div>
  {/if}

  <!-- Linked payment hints -->
  <div class="card">
    <p class="card-title">Ethiopian payment systems</p>
    <div class="payment-grid">
      <div class="payment-item">
        <div class="payment-icon" style="background:#fff3cd;color:#856404">T</div>
        <div class="payment-info">
          <p class="payment-name">Telebirr</p>
          <p class="payment-sub">SMS auto-import · coming soon</p>
        </div>
        <span class="payment-tag soon">Soon</span>
      </div>
      <div class="payment-item">
        <div class="payment-icon" style="background:#e0f2fe;color:#075985">C</div>
        <div class="payment-info">
          <p class="payment-name">CBE Birr</p>
          <p class="payment-sub">SMS auto-import · coming soon</p>
        </div>
        <span class="payment-tag soon">Soon</span>
      </div>
      <div class="payment-item">
        <div class="payment-icon" style="background:#fce7f3;color:#9d174d">B</div>
        <div class="payment-info">
          <p class="payment-name">BOA</p>
          <p class="payment-sub">Receipt upload available now</p>
        </div>
        <span class="payment-tag ready">Ready</span>
      </div>
    </div>
  </div>

</div>

<style>
  * { box-sizing: border-box; }
  .page { display: flex; flex-direction: column; gap: 1.1rem; font-family: 'Inter', system-ui, sans-serif; }
  .page-hdr { display: flex; justify-content: space-between; align-items: flex-end; }
  .eyebrow { font-size: .68rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #e8445a; margin-bottom: .2rem; }
  h1 { font-size: 1.4rem; font-weight: 700; color: #1a1a2e; font-family: 'Space Grotesk', system-ui, sans-serif; margin: 0; }
  .btn-primary { padding: .55rem 1.1rem; background: linear-gradient(135deg, #f06b7a, #e8445a); color: #fff; border-radius: 50px; font-size: .8rem; font-weight: 600; border: none; cursor: pointer; transition: opacity .15s; font-family: 'Inter', system-ui, sans-serif; }
  .btn-primary:hover { opacity: .88; }
  .btn-primary:disabled { opacity: .55; cursor: not-allowed; }
  .hero-card { background: linear-gradient(135deg, #1a1a2e, #2d2d5e); border-radius: 16px; padding: 1.5rem; color: #fff; position: relative; overflow: hidden; }
  .hero-label { font-size: .68rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.5); margin-bottom: .4rem; }
  .hero-val { font-size: 2.2rem; font-weight: 700; color: #fff; font-family: 'Space Grotesk', system-ui, sans-serif; margin-bottom: .2rem; }
  .hero-sub { font-size: .75rem; color: rgba(255,255,255,.4); }
  .hero-wave { position: absolute; right: 0; bottom: 0; width: 200px; height: 60px; }
  .card { background: #fff; border-radius: 14px; padding: 1.1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .card-title { font-size: .68rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #bbb; margin-bottom: .85rem; }
  .error-box { background: #fff0f1; border: 1px solid #ffd0d5; color: #c0392b; padding: .6rem 1rem; border-radius: 50px; font-size: .8rem; margin-bottom: .85rem; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
  .field { display: flex; flex-direction: column; gap: .35rem; }
  .field label { font-size: .7rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #aaa; }
  .pill-input { width: 100%; padding: .65rem 1rem; border-radius: 50px; border: 1px solid #e8e8e8; background: #f7f8fa; font-size: .85rem; color: #1a1a2e; outline: none; transition: border-color .15s, box-shadow .15s; font-family: 'Inter', system-ui, sans-serif; }
  .pill-input:focus { border-color: #e8445a; box-shadow: 0 0 0 3px rgba(232,68,90,.1); background: #fff; }
  .acc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
  .acc-card { border-radius: 16px; padding: 1.25rem; color: #fff; display: flex; flex-direction: column; gap: .3rem; min-height: 130px; }
  .acc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: .25rem; }
  .acc-name { font-size: .78rem; font-weight: 600; color: rgba(255,255,255,.75); }
  .acc-badge { font-size: .65rem; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; background: rgba(255,255,255,.2); color: #fff; padding: 2px 8px; border-radius: 50px; }
  .acc-balance { font-size: 1.5rem; font-weight: 700; color: #fff; font-family: 'Space Grotesk', system-ui, sans-serif; flex: 1; }
  .acc-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: auto; }
  .acc-since { font-size: .7rem; color: rgba(255,255,255,.5); }
  .acc-pct { font-size: .7rem; color: rgba(255,255,255,.5); }
  .acc-add-card { border-radius: 16px; border: 2px dashed #e0e0e0; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4rem; cursor: pointer; min-height: 130px; transition: border-color .2s; }
  .acc-add-card:hover { border-color: #e8445a; }
  .add-plus { font-size: 1.75rem; color: #ddd; }
  .add-label { font-size: .8rem; font-weight: 600; color: #ccc; }
  .skeleton-card { border-radius: 16px; background: #f4f5f7; min-height: 130px; animation: pulse 1.5s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
  .empty-card { background: #fff; border-radius: 14px; padding: 3rem; text-align: center; border: 1px solid #f0f0f0; }
  .empty-icon { font-size: 2.5rem; margin-bottom: .75rem; }
  .empty-title { font-size: 1rem; font-weight: 600; color: #1a1a2e; margin-bottom: .3rem; }
  .empty-sub { font-size: .82rem; color: #bbb; }
  .payment-grid { display: flex; flex-direction: column; gap: .6rem; }
  .payment-item { display: flex; align-items: center; gap: .85rem; padding: .6rem; border-radius: 10px; background: #fafafa; }
  .payment-icon { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1rem; font-weight: 700; flex-shrink: 0; }
  .payment-info { flex: 1; }
  .payment-name { font-size: .82rem; font-weight: 600; color: #1a1a2e; margin-bottom: 1px; }
  .payment-sub { font-size: .7rem; color: #bbb; }
  .payment-tag { padding: 3px 10px; border-radius: 50px; font-size: .7rem; font-weight: 600; }
  .payment-tag.soon { background: #fff3cd; color: #856404; }
  .payment-tag.ready { background: #dcfce7; color: #15803d; }
</style>