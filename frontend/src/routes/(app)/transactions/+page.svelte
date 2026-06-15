<script lang="ts">
  import { onMount } from 'svelte';
  import { transactionsApi } from '$lib/api/transactions';
  import { accountsApi } from '$lib/api/accounts';
  import { categoriesApi } from '$lib/api/categories';
  import { aiApi } from '$lib/api/ai';
  import type { Transaction, Account, Category } from '$lib/types';

  let transactions = $state<Transaction[]>([]);
  let accounts = $state<Account[]>([]);
  let categories = $state<Category[]>([]);
  let loading = $state(true);
  let showForm = $state(false);
  let showReceiptModal = $state(false);
  let aiLoading = $state(false);
  let receiptLoading = $state(false);
  let submitting = $state(false);
  let error = $state('');
  let budgetAlert = $state('');
  let filter = $state<'all' | 'income' | 'expense'>('all');

  let amount = $state('');
  let type = $state<'income' | 'expense' | 'transfer'>('expense');
  let accountId = $state('');
  let categoryId = $state('');
  let description = $state('');
  let receiptFile = $state<File | null>(null);

  onMount(async () => {
    try {
      const [t, a, c] = await Promise.all([
        transactionsApi.list(), accountsApi.list(), categoriesApi.list(),
      ]);
      transactions = t; accounts = a; categories = c;
      if (a.length) accountId = String(a[0].id);
    } finally { loading = false; }
  });

  function money(n: string | number) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(n));
  }

  function txIcon(tx: Transaction) {
    if (tx.type === 'income') return '💼';
    const icons: Record<string, string> = { Food: '🍔', Transport: '🚗', Rent: '🏠', Entertainment: '🎬', Utilities: '⚡', Shopping: '🛍️', Health: '💊' };
    return icons[tx.category?.name ?? ''] ?? '💳';
  }

  let totalExpense = $derived(transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0));
  let totalIncome = $derived(transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0));
  let filtered = $derived(filter === 'all' ? transactions : transactions.filter(t => t.type === filter));

  async function aiCategorize() {
    if (!description.trim()) return;
    aiLoading = true;
    try {
      const result = await aiApi.categorize(description);
      const match = categories.find(c => c.name.toLowerCase() === result.category.toLowerCase());
      if (match) categoryId = String(match.id);
    } catch {} finally { aiLoading = false; }
  }

  async function handleReceiptUpload(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    receiptLoading = true;
    try {
      const result = await aiApi.parseReceipt(file);
      if (result.amount) amount = String(result.amount);
      if (result.merchant) description = result.merchant;
      if (result.category) {
        const match = categories.find(c => c.name.toLowerCase() === result.category!.toLowerCase());
        if (match) categoryId = String(match.id);
      }
      type = 'expense';
      showReceiptModal = false;
      showForm = true;
    } catch (e: any) {
      error = 'Receipt parsing failed: ' + e.message;
    } finally { receiptLoading = false; }
  }

  async function handleSubmit() {
    if (!amount || !accountId) return;
    submitting = true; error = ''; budgetAlert = '';
    try {
      const tx = await transactionsApi.create({
        amount: parseFloat(amount), type,
        accountId: parseInt(accountId),
        categoryId: categoryId ? parseInt(categoryId) : undefined,
        description: description || undefined,
      });
      transactions = [tx, ...transactions];
      if (tx.budgetWarning) {
        budgetAlert = `⚠️ Budget warning: ${tx.budgetWarning.categoryName} exceeded — spent $${tx.budgetWarning.spent} of $${tx.budgetWarning.budgetLimit} limit`;
      }
      amount = ''; description = ''; categoryId = ''; showForm = false;
    } catch (e: any) { error = e.message; }
    finally { submitting = false; }
  }
</script>

<div class="page">

  <!-- Header -->
  <div class="page-hdr">
    <div>
      <p class="eyebrow">Money moving</p>
      <h1>Transactions</h1>
    </div>
    <div class="hdr-actions">
      <button onclick={() => showReceiptModal = true} class="btn-ghost">📷 Scan receipt</button>
      <button onclick={() => { showForm = !showForm; showReceiptModal = false; }} class="btn-primary">
        {showForm ? '✕ Cancel' : '+ Add'}
      </button>
    </div>
  </div>

  <!-- KPI row -->
  <div class="kpi-row">
    <div class="kpi-card" style="border-top:3px solid #e8445a">
      <p class="kpi-label">Expenses</p>
      <p class="kpi-val" style="color:#e8445a">{money(totalExpense)}</p>
      <p class="kpi-sub">{transactions.filter(t => t.type === 'expense').length} transactions</p>
    </div>
    <div class="kpi-card" style="border-top:3px solid #10b981">
      <p class="kpi-label">Income</p>
      <p class="kpi-val" style="color:#10b981">{money(totalIncome)}</p>
      <p class="kpi-sub">{transactions.filter(t => t.type === 'income').length} transactions</p>
    </div>
    <div class="kpi-card" style="border-top:3px solid #6366f1">
      <p class="kpi-label">Net</p>
      <p class="kpi-val" style="color:#1a1a2e">{money(totalIncome - totalExpense)}</p>
      <p class="kpi-sub">this month</p>
    </div>
  </div>

  <!-- Alerts -->
  {#if budgetAlert}
    <div class="alert-warn">
      {budgetAlert}
      <button onclick={() => budgetAlert = ''} class="alert-close">✕</button>
    </div>
  {/if}

  <!-- Receipt modal -->
  {#if showReceiptModal}
    <div class="card">
      <p class="card-title">Upload receipt — AI will extract the details</p>
      <label class="upload-zone">
        {#if receiptLoading}
          <div class="upload-loading">
            <div class="spinner"></div>
            <p>Extracting receipt data…</p>
          </div>
        {:else}
          <div class="upload-icon">📷</div>
          <p class="upload-title">Click to select a receipt</p>
          <p class="upload-sub">JPG, PNG or PDF · max 10MB</p>
          <p class="upload-sub" style="margin-top:.5rem;color:#e8445a">AI extracts amount, merchant & category automatically</p>
        {/if}
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onchange={handleReceiptUpload} style="display:none" />
      </label>
      <div class="sms-hint">
        <span class="sms-badge">📱 Coming soon</span>
        <span>Telebirr / CBE SMS auto-import — paste your payment SMS below</span>
      </div>
    </div>
  {/if}

  <!-- Add form -->
  {#if showForm}
    <div class="card">
      <p class="card-title">New transaction</p>
      {#if error}<div class="error-box">{error}</div>{/if}
      <div class="form-grid">
        <div class="field">
          <label for="amount">Amount</label>
          <input id="amount" type="number" bind:value={amount} placeholder="0.00" min="0" step="0.01" class="pill-input" />
        </div>
        <div class="field">
          <label for="type">Type</label>
          <select id="type" bind:value={type} class="pill-input">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
        <div class="field">
          <label for="account">Account</label>
          <select id="account" bind:value={accountId} class="pill-input">
            {#each accounts as acc}
              <option value={String(acc.id)}>{acc.name} ({money(acc.balance)})</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="category">Category</label>
          <select id="category" bind:value={categoryId} class="pill-input">
            <option value="">— None —</option>
            {#each categories as cat}
              <option value={String(cat.id)}>{cat.name}</option>
            {/each}
          </select>
        </div>
        <div class="field full">
          <label for="desc">Description</label>
          <div class="desc-row">
            <input id="desc" type="text" bind:value={description} placeholder="e.g. Uber ride to airport" class="pill-input" />
            <button onclick={aiCategorize} disabled={aiLoading || !description.trim()} class="btn-ai">
              {aiLoading ? '…' : '✦ AI'}
            </button>
          </div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:1rem">
        <button onclick={handleSubmit} disabled={submitting} class="btn-primary">
          {submitting ? 'Saving…' : 'Save transaction'}
        </button>
      </div>
    </div>
  {/if}

  <!-- Transaction list -->
  <div class="card">
    <div class="list-header">
      <p class="card-title" style="margin:0">All transactions</p>
      <div class="filter-tabs">
        <button onclick={() => filter = 'all'} class="filter-tab {filter === 'all' ? 'active' : ''}">All</button>
        <button onclick={() => filter = 'income'} class="filter-tab {filter === 'income' ? 'active income' : ''}">Income</button>
        <button onclick={() => filter = 'expense'} class="filter-tab {filter === 'expense' ? 'active expense' : ''}">Expense</button>
      </div>
    </div>

    {#if loading}
      {#each [1,2,3] as _}
        <div class="skeleton"></div>
      {/each}
    {:else if filtered.length === 0}
      <div class="empty">
        <p>No transactions yet</p>
        <button onclick={() => showForm = true} class="btn-primary" style="margin-top:.75rem">Add your first transaction</button>
      </div>
    {:else}
      {#each filtered as tx}
        <div class="tx-row">
          <div class="tx-icon" style="background:{tx.type === 'income' ? '#f0fdf4' : '#fff0f1'}">{txIcon(tx)}</div>
          <div class="tx-info">
            <p class="tx-name">{tx.description ?? '—'}</p>
            <p class="tx-sub">
              {tx.category?.name ?? tx.type} · {new Date(tx.transactionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {tx.account?.name ?? ''}
            </p>
          </div>
          <span class="type-tag {tx.type === 'income' ? 'tag-income' : 'tag-expense'}">{tx.type}</span>
          <span class="tx-amt {tx.type === 'income' ? 'pos' : 'neg'}">
            {tx.type === 'expense' ? '-' : '+'}{money(tx.amount)}
          </span>
        </div>
        <div class="divider"></div>
      {/each}
    {/if}
  </div>
</div>

<style>
  * { box-sizing: border-box; }
  .page { display: flex; flex-direction: column; gap: 1.1rem; font-family: 'Inter', system-ui, sans-serif; }
  .page-hdr { display: flex; justify-content: space-between; align-items: flex-end; }
  .eyebrow { font-size: .68rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #e8445a; margin-bottom: .2rem; }
  h1 { font-size: 1.4rem; font-weight: 700; color: #1a1a2e; font-family: 'Space Grotesk', system-ui, sans-serif; margin: 0; }
  .hdr-actions { display: flex; gap: .5rem; }
  .btn-primary { padding: .55rem 1.1rem; background: linear-gradient(135deg, #f06b7a, #e8445a); color: #fff; border-radius: 50px; font-size: .8rem; font-weight: 600; border: none; cursor: pointer; transition: opacity .15s; font-family: 'Inter', system-ui, sans-serif; }
  .btn-primary:hover { opacity: .88; }
  .btn-primary:disabled { opacity: .55; cursor: not-allowed; }
  .btn-ghost { padding: .55rem 1.1rem; background: #fff; color: #e8445a; border: 1.5px solid #f0c0c5; border-radius: 50px; font-size: .8rem; font-weight: 600; cursor: pointer; transition: border-color .15s; font-family: 'Inter', system-ui, sans-serif; }
  .btn-ghost:hover { border-color: #e8445a; }
  .btn-ai { padding: .55rem 1rem; background: #6366f1; color: #fff; border-radius: 50px; font-size: .78rem; font-weight: 600; border: none; cursor: pointer; white-space: nowrap; font-family: 'Inter', system-ui, sans-serif; }
  .btn-ai:disabled { opacity: .5; cursor: not-allowed; }
  .kpi-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; }
  .kpi-card { background: #fff; border-radius: 14px; padding: 1.1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .kpi-label { font-size: .68rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #aaa; margin-bottom: .4rem; }
  .kpi-val { font-size: 1.3rem; font-weight: 700; font-family: 'Space Grotesk', system-ui, sans-serif; margin-bottom: .2rem; }
  .kpi-sub { font-size: .7rem; color: #bbb; }
  .card { background: #fff; border-radius: 14px; padding: 1.1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .card-title { font-size: .68rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #bbb; margin-bottom: .85rem; }
  .alert-warn { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; padding: .7rem 1rem; border-radius: 12px; font-size: .8rem; font-weight: 500; display: flex; justify-content: space-between; align-items: center; }
  .alert-close { background: none; border: none; cursor: pointer; color: #b45309; font-size: .9rem; }
  .error-box { background: #fff0f1; border: 1px solid #ffd0d5; color: #c0392b; padding: .6rem 1rem; border-radius: 50px; font-size: .8rem; margin-bottom: .85rem; }
  .upload-zone { display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #f0c0c5; border-radius: 14px; padding: 2rem; text-align: center; background: #fff9f9; cursor: pointer; transition: border-color .2s; }
  .upload-zone:hover { border-color: #e8445a; }
  .upload-icon { font-size: 2rem; margin-bottom: .5rem; }
  .upload-title { font-size: .88rem; font-weight: 600; color: #1a1a2e; margin-bottom: .25rem; }
  .upload-sub { font-size: .75rem; color: #bbb; }
  .upload-loading { display: flex; flex-direction: column; align-items: center; gap: .6rem; padding: 1rem 0; }
  .upload-loading p { font-size: .82rem; color: #e8445a; font-weight: 500; }
  .spinner { width: 24px; height: 24px; border: 2px solid #f0c0c5; border-top-color: #e8445a; border-radius: 50%; animation: spin .7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .sms-hint { display: flex; align-items: center; gap: .6rem; margin-top: .85rem; flex-wrap: wrap; }
  .sms-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; background: #fff3cd; color: #856404; border-radius: 50px; font-size: .72rem; font-weight: 600; white-space: nowrap; }
  .sms-hint span:last-child { font-size: .75rem; color: #bbb; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
  .field { display: flex; flex-direction: column; gap: .35rem; }
  .field.full { grid-column: span 2; }
  .field label { font-size: .7rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #aaa; }
  .pill-input { width: 100%; padding: .65rem 1rem; border-radius: 50px; border: 1px solid #e8e8e8; background: #f7f8fa; font-size: .85rem; color: #1a1a2e; outline: none; transition: border-color .15s, box-shadow .15s; font-family: 'Inter', system-ui, sans-serif; }
  .pill-input:focus { border-color: #e8445a; box-shadow: 0 0 0 3px rgba(232,68,90,.1); background: #fff; }
  .desc-row { display: flex; gap: .5rem; }
  .desc-row .pill-input { flex: 1; }
  .list-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: .85rem; }
  .filter-tabs { display: flex; gap: .3rem; }
  .filter-tab { padding: 3px 12px; border-radius: 50px; font-size: .72rem; font-weight: 600; border: 1.5px solid #eee; background: #fff; color: #aaa; cursor: pointer; transition: all .15s; font-family: 'Inter', system-ui, sans-serif; }
  .filter-tab.active { border-color: #1a1a2e; color: #1a1a2e; }
  .filter-tab.active.income { border-color: #10b981; color: #10b981; }
  .filter-tab.active.expense { border-color: #e8445a; color: #e8445a; }
  .tx-row { display: flex; align-items: center; gap: .7rem; padding: .55rem 0; }
  .tx-icon { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: .85rem; flex-shrink: 0; }
  .tx-info { flex: 1; min-width: 0; }
  .tx-name { font-size: .82rem; font-weight: 600; color: #1a1a2e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 1px; }
  .tx-sub { font-size: .7rem; color: #bbb; }
  .type-tag { padding: 2px 9px; border-radius: 50px; font-size: .7rem; font-weight: 600; flex-shrink: 0; }
  .tag-expense { background: #fff0f1; color: #e8445a; }
  .tag-income { background: #f0fdf4; color: #15803d; }
  .tx-amt { font-size: .85rem; font-weight: 700; flex-shrink: 0; }
  .tx-amt.pos { color: #10b981; }
  .tx-amt.neg { color: #e8445a; }
  .divider { height: 1px; background: #f8f8f8; }
  .skeleton { height: 48px; background: #f4f5f7; border-radius: 10px; margin: .4rem 0; animation: pulse 1.5s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
  .empty { text-align: center; padding: 2rem 0; }
  .empty p { font-size: .85rem; color: #bbb; }
</style>