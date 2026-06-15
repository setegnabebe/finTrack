<script lang="ts">
  import { onMount } from 'svelte';
  import { budgetsApi } from '$lib/api/budgets';
  import { categoriesApi } from '$lib/api/categories';
  import { reportsApi } from '$lib/api/reports';
  import type { Budget, Category } from '$lib/types';

  let budgets = $state<Budget[]>([]);
  let categories = $state<Category[]>([]);
  let categorySpend = $state<Record<number, number>>({});
  let loading = $state(true);
  let showForm = $state(false);
  let categoryId = $state('');
  let monthlyLimit = $state('');
  let submitting = $state(false);
  let error = $state('');

  onMount(async () => {
    try {
      const [b, c, summary] = await Promise.all([
        budgetsApi.list(), categoriesApi.list(), reportsApi.summary(),
      ]);
      budgets = b; categories = c;
      summary.categoryBreakdown.forEach(item => { categorySpend[item.categoryId] = item.total; });
    } finally { loading = false; }
  });

  function money(n: number | string) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(Number(n));
  }

  function barColor(pct: number, exceeded: boolean) {
    if (exceeded) return '#e8445a';
    if (pct > 75) return '#f59e0b';
    return '#10b981';
  }

  let availableCategories = $derived(
    categories.filter(c => c.type === 'expense' && !budgets.find(b => b.categoryId === c.id))
  );

  let totalBudgeted = $derived(budgets.reduce((s, b) => s + Number(b.monthlyLimit), 0));
  let totalSpent = $derived(budgets.reduce((s, b) => s + (categorySpend[b.categoryId] ?? 0), 0));
  let overBudget = $derived(budgets.filter(b => (categorySpend[b.categoryId] ?? 0) > Number(b.monthlyLimit)));

  async function handleSubmit() {
    if (!categoryId || !monthlyLimit) return;
    submitting = true; error = '';
    try {
      const b = await budgetsApi.create(parseInt(categoryId), parseFloat(monthlyLimit));
      budgets = [...budgets, b];
      categoryId = ''; monthlyLimit = ''; showForm = false;
    } catch (e: any) { error = e.message; }
    finally { submitting = false; }
  }
</script>

<div class="page">

  <div class="page-hdr">
    <div>
      <p class="eyebrow">Limits</p>
      <h1>Budgets</h1>
    </div>
    <button onclick={() => showForm = !showForm} class="btn-primary">
      {showForm ? '✕ Cancel' : '+ Set budget'}
    </button>
  </div>

  <!-- Summary cards -->
  <div class="summary-row">
    <div class="summary-card">
      <p class="sum-label">Total budgeted</p>
      <p class="sum-val">{money(totalBudgeted)}</p>
      <p class="sum-sub">this month</p>
    </div>
    <div class="summary-card">
      <p class="sum-label">Total spent</p>
      <p class="sum-val" style="color:#e8445a">{money(totalSpent)}</p>
      <p class="sum-sub">{Math.round((totalSpent / (totalBudgeted || 1)) * 100)}% of budget</p>
    </div>
    <div class="summary-card">
      <p class="sum-label">Remaining</p>
      <p class="sum-val" style="color:#10b981">{money(Math.max(totalBudgeted - totalSpent, 0))}</p>
      <p class="sum-sub">available</p>
    </div>
    <div class="summary-card {overBudget.length > 0 ? 'over' : 'ok'}">
      <p class="sum-label">Alerts</p>
      <p class="sum-val" style="color:{overBudget.length > 0 ? '#e8445a' : '#10b981'}">{overBudget.length}</p>
      <p class="sum-sub">{overBudget.length > 0 ? 'categories over limit' : 'all within budget'}</p>
    </div>
  </div>

  <!-- Add form -->
  {#if showForm}
    <div class="card">
      <p class="card-title">New budget</p>
      {#if error}<div class="error-box">{error}</div>{/if}
      <div class="form-grid">
        <div class="field">
          <label for="budgetCat">Category</label>
          <select id="budgetCat" bind:value={categoryId} class="pill-input">
            <option value="">Select category</option>
            {#each availableCategories as cat}
              <option value={String(cat.id)}>{cat.name}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="limit">Monthly limit</label>
          <input id="limit" type="number" bind:value={monthlyLimit} placeholder="0.00" min="0" step="0.01" class="pill-input" />
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:1rem">
        <button onclick={handleSubmit} disabled={submitting} class="btn-primary">
          {submitting ? 'Saving…' : 'Save budget'}
        </button>
      </div>
    </div>
  {/if}

  <!-- Budget list -->
  <div class="budgets-wrap">
    <div class="budget-list">
      {#if loading}
        {#each [1,2,3] as _}
          <div class="skeleton"></div>
        {/each}
      {:else if budgets.length === 0}
        <div class="empty-card">
          <p class="empty-icon">🎯</p>
          <p class="empty-title">No budgets set</p>
          <p class="empty-sub">Set monthly limits to stay on track</p>
          <button onclick={() => showForm = true} class="btn-primary" style="margin-top:1rem">Set your first budget</button>
        </div>
      {:else}
        {#each budgets as budget}
          {@const spent = categorySpend[budget.categoryId] ?? 0}
          {@const limit = Number(budget.monthlyLimit)}
          {@const pct = Math.min(Math.round((spent / limit) * 100), 100)}
          {@const exceeded = spent > limit}
          {@const color = barColor(pct, exceeded)}
          <div class="budget-card {exceeded ? 'exceeded' : ''}">
            <div class="budget-header">
              <div class="budget-left">
                <div class="budget-dot" style="background:{color}"></div>
                <p class="budget-name">{budget.category?.name ?? 'Unknown'}</p>
                {#if exceeded}
                  <span class="over-badge">Over limit</span>
                {:else if pct > 75}
                  <span class="warn-badge">Near limit</span>
                {/if}
              </div>
              <p class="budget-pct" style="color:{color}">{pct}%</p>
            </div>
            <div class="b-track">
              <div class="b-fill" style="width:{pct}%;background:{color}"></div>
            </div>
            <div class="budget-footer">
              <span class="budget-spent">{money(spent)} spent</span>
              <span class="budget-limit">of {money(limit)} limit</span>
              <span class="budget-remain" style="color:{exceeded ? '#e8445a' : '#10b981'}">
                {exceeded ? `${ money(spent - limit)} over` : `${money(limit - spent)} left`}
              </span>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <!-- Receipt & SMS capture panel -->
    <div class="capture-panel">
      <div class="card">
        <p class="card-title">Add expense</p>
        <div class="capture-methods">
          <a href="/transactions" class="capture-method">
            <div class="capture-icon" style="background:#fff0f1">✏️</div>
            <div>
              <p class="capture-name">Manual entry</p>
              <p class="capture-sub">Type it in</p>
            </div>
            <span class="arr">→</span>
          </a>
          <a href="/transactions" class="capture-method">
            <div class="capture-icon" style="background:#f1f0fe">📷</div>
            <div>
              <p class="capture-name">Scan receipt</p>
              <p class="capture-sub">AI extracts details</p>
            </div>
            <span class="arr">→</span>
          </a>
          <div class="capture-method disabled">
            <div class="capture-icon" style="background:#fff3cd">📱</div>
            <div>
              <p class="capture-name">Telebirr SMS</p>
              <p class="capture-sub">Auto-import · soon</p>
            </div>
            <span class="soon-tag">Soon</span>
          </div>
          <div class="capture-method disabled">
            <div class="capture-icon" style="background:#e0f2fe">🏦</div>
            <div>
              <p class="capture-name">CBE / BOA SMS</p>
              <p class="capture-sub">Auto-import · soon</p>
            </div>
            <span class="soon-tag">Soon</span>
          </div>
        </div>
      </div>

      {#if overBudget.length > 0}
        <div class="alert-card">
          <p class="alert-title">⚠️ Budget alerts</p>
          {#each overBudget as b}
            {@const spent = categorySpend[b.categoryId] ?? 0}
            {@const limit = Number(b.monthlyLimit)}
            <div class="alert-row">
              <span class="alert-cat">{b.category?.name}</span>
              <span class="alert-over">+{money(spent - limit)}</span>
            </div>
          {/each}
        </div>
      {/if}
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
  .summary-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: .85rem; }
  .summary-card { background: #fff; border-radius: 14px; padding: 1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .summary-card.over { border-color: #ffd0d5; background: #fff8f8; }
  .summary-card.ok { border-color: #d1fae5; background: #f8fffb; }
  .sum-label { font-size: .68rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #aaa; margin-bottom: .35rem; }
  .sum-val { font-size: 1.25rem; font-weight: 700; color: #1a1a2e; font-family: 'Space Grotesk', system-ui, sans-serif; margin-bottom: .2rem; }
  .sum-sub { font-size: .7rem; color: #bbb; }
  .card { background: #fff; border-radius: 14px; padding: 1.1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .card-title { font-size: .68rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #bbb; margin-bottom: .85rem; }
  .error-box { background: #fff0f1; border: 1px solid #ffd0d5; color: #c0392b; padding: .6rem 1rem; border-radius: 50px; font-size: .8rem; margin-bottom: .85rem; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
  .field { display: flex; flex-direction: column; gap: .35rem; }
  .field label { font-size: .7rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #aaa; }
  .pill-input { width: 100%; padding: .65rem 1rem; border-radius: 50px; border: 1px solid #e8e8e8; background: #f7f8fa; font-size: .85rem; color: #1a1a2e; outline: none; transition: border-color .15s, box-shadow .15s; font-family: 'Inter', system-ui, sans-serif; }
  .pill-input:focus { border-color: #e8445a; box-shadow: 0 0 0 3px rgba(232,68,90,.1); background: #fff; }
  .budgets-wrap { display: grid; grid-template-columns: 3fr 2fr; gap: 1rem; }
  .budget-list { display: flex; flex-direction: column; gap: .75rem; }
  .budget-card { background: #fff; border-radius: 14px; padding: 1.1rem; border: 1px solid #f0f0f0; box-shadow: 0 1px 4px rgba(0,0,0,.04); transition: border-color .2s; }
  .budget-card.exceeded { border-color: #ffd0d5; background: #fff8f8; }
  .budget-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: .75rem; }
  .budget-left { display: flex; align-items: center; gap: .5rem; }
  .budget-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .budget-name { font-size: .88rem; font-weight: 600; color: #1a1a2e; }
  .over-badge { padding: 2px 9px; background: #fff0f1; color: #e8445a; border-radius: 50px; font-size: .68rem; font-weight: 600; }
  .warn-badge { padding: 2px 9px; background: #fffbeb; color: #d97706; border-radius: 50px; font-size: .68rem; font-weight: 600; }
  .budget-pct { font-size: .95rem; font-weight: 700; font-family: 'Space Grotesk', system-ui, sans-serif; }
  .b-track { height: 7px; background: #f4f5f7; border-radius: 50px; overflow: hidden; margin-bottom: .6rem; }
  .b-fill { height: 100%; border-radius: 50px; transition: width .6s ease; }
  .budget-footer { display: flex; gap: .5rem; align-items: center; font-size: .75rem; }
  .budget-spent { color: #1a1a2e; font-weight: 600; }
  .budget-limit { color: #bbb; flex: 1; }
  .budget-remain { font-weight: 600; }
  .capture-panel { display: flex; flex-direction: column; gap: .75rem; }
  .capture-methods { display: flex; flex-direction: column; gap: .5rem; }
  .capture-method { display: flex; align-items: center; gap: .75rem; padding: .65rem .75rem; border-radius: 12px; background: #fafafa; text-decoration: none; transition: background .15s; cursor: pointer; border: none; width: 100%; font-family: 'Inter', system-ui, sans-serif; }
  .capture-method:hover:not(.disabled) { background: #f0f0f0; }
  .capture-method.disabled { opacity: .6; cursor: default; }
  .capture-icon { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: .9rem; flex-shrink: 0; }
  .capture-name { font-size: .8rem; font-weight: 600; color: #1a1a2e; margin-bottom: 1px; }
  .capture-sub { font-size: .7rem; color: #bbb; }
  .arr { margin-left: auto; color: #ddd; font-size: .9rem; }
  .soon-tag { margin-left: auto; padding: 2px 8px; background: #fff3cd; color: #856404; border-radius: 50px; font-size: .68rem; font-weight: 600; white-space: nowrap; }
  .alert-card { background: #fff8f8; border: 1px solid #ffd0d5; border-radius: 14px; padding: 1rem; }
  .alert-title { font-size: .78rem; font-weight: 600; color: #c0392b; margin-bottom: .6rem; }
  .alert-row { display: flex; justify-content: space-between; padding: .35rem 0; border-bottom: 1px solid #ffd0d5; }
  .alert-row:last-child { border: none; }
  .alert-cat { font-size: .8rem; font-weight: 600; color: #1a1a2e; }
  .alert-over { font-size: .8rem; font-weight: 700; color: #e8445a; }
  .skeleton { height: 80px; background: #f4f5f7; border-radius: 14px; animation: pulse 1.5s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
  .empty-card { background: #fff; border-radius: 14px; padding: 3rem; text-align: center; border: 1px solid #f0f0f0; }
  .empty-icon { font-size: 2.5rem; margin-bottom: .75rem; }
  .empty-title { font-size: 1rem; font-weight: 600; color: #1a1a2e; margin-bottom: .3rem; }
  .empty-sub { font-size: .82rem; color: #bbb; }
</style>