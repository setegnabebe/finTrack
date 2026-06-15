<script lang="ts">
  import { onMount } from 'svelte';
  import { reportsApi } from '$lib/api/reports';
  import { transactionsApi } from '$lib/api/transactions';
  import type { MonthlySummary, Transaction } from '$lib/types';

  let summary = $state<MonthlySummary | null>(null);
  let recentTx = $state<Transaction[]>([]);
  let loading = $state(true);
  let error = $state('');
  let chartCanvas: HTMLCanvasElement;
  let chartInstance: any = null;

  const categoryColors: Record<string, string> = {
    Food:          '#e8445a',
    Transport:     '#6366f1',
    Rent:          '#f59e0b',
    Entertainment: '#8b5cf6',
    Utilities:     '#0ea5e9',
    Shopping:      '#ec4899',
    Health:        '#10b981',
    Other:         '#94a3b8',
  };

  function getCategoryColor(name: string) {
    return categoryColors[name] ?? '#94a3b8';
  }

  function money(n: number | string) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD', minimumFractionDigits: 2
    }).format(Number(n));
  }

  function monthName(m: number) {
    return new Date(2000, m - 1).toLocaleString('default', { month: 'long' });
  }

  function txIcon(tx: Transaction) {
    if (tx.type === 'income') return '💼';
    const cat = tx.category?.name ?? '';
    const map: Record<string, string> = {
      Food: '🍔', Transport: '🚗', Rent: '🏠',
      Entertainment: '🎬', Utilities: '⚡', Shopping: '🛍️',
      Health: '💊',
    };
    return map[cat] ?? '💳';
  }

  function txIconBg(tx: Transaction) {
    if (tx.type === 'income') return '#f0fdf4';
    return '#fff0f1';
  }

  function budgetPct(spent: number, limit: number) {
    return Math.min(Math.round((spent / limit) * 100), 100);
  }

  function budgetBarColor(pct: number, exceeded: boolean) {
    if (exceeded) return '#e8445a';
    if (pct > 75) return '#f59e0b';
    return '#10b981';
  }

  function savingsChange(rate: number) {
    return rate >= 0 ? `↑ ${rate.toFixed(1)}%` : `↓ ${Math.abs(rate).toFixed(1)}%`;
  }

  onMount(async () => {
    try {
      const [s, txs] = await Promise.all([
        reportsApi.summary(),
        transactionsApi.list(),
      ]);
      summary = s;
      recentTx = txs.slice(0, 5);
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }

    await tick();
    if (chartCanvas && summary) drawChart();
  });

  import { tick } from 'svelte';

  function drawChart() {
    if (!chartCanvas) return;
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }

    const ctx = chartCanvas.getContext('2d');
    if (!ctx) return;

    const month = summary!.period.month;
    const labels = Array.from({ length: 6 }, (_, i) => {
      const m = ((month - 6 + i + 12) % 12) + 1;
      return new Date(2000, m - 1).toLocaleString('default', { month: 'short' });
    });

    chartInstance = new (window as any).Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Expenses',
            data: [0, 0, 0, 0, 0, summary!.totalExpense],
            borderColor: '#e8445a',
            backgroundColor: 'rgba(232,68,90,0.08)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#e8445a',
            pointRadius: 3,
            pointHoverRadius: 5,
          },
          {
            label: 'Income',
            data: [0, 0, 0, 0, 0, summary!.totalIncome],
            borderColor: '#10b981',
            backgroundColor: 'rgba(16,185,129,0.06)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#10b981',
            pointRadius: 3,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 }, color: '#bbb' },
          },
          y: {
            grid: { color: '#f4f5f7' },
            ticks: {
              font: { size: 11 },
              color: '#bbb',
              callback: (v: number) => '$' + v.toLocaleString(),
            },
          },
        },
      },
    });
  }
</script>

<svelte:head>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js"></script>
</svelte:head>

{#if loading}
  <div class="loading">
    <div class="spinner"></div>
    <p>Loading your dashboard…</p>
  </div>
{:else if error}
  <div class="error-box">{error}</div>
{:else if summary}
  <div class="db">

    <!-- Header -->
    <div class="db-header">
      <div>
        <p class="eyebrow">Overview</p>
        <h1>{monthName(summary.period.month)} {summary.period.year}</h1>
      </div>
      <a href="/transactions" class="btn-primary">+ Add transaction</a>
    </div>

    <!-- Row 1: hero + 2 KPI cards -->
    <div class="row r3kpi">
      <div class="hero-card">
        <p class="hero-label">Net balance this month</p>
        <p class="hero-val">{money(summary.saved)}</p>
        <div class="hero-meta">
          <span class="hero-sub">Income minus expenses</span>
          <span class="pill {summary.saved >= 0 ? 'pill-green' : 'pill-red'}">
            {summary.saved >= 0 ? '↑' : '↓'} {money(Math.abs(summary.saved))}
          </span>
        </div>
        <svg class="hero-wave" viewBox="0 0 160 60" preserveAspectRatio="none">
          <polyline points="0,50 26,38 53,44 80,18 106,28 133,8 160,14" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>

      <div class="kpi-card">
        <p class="kpi-label">Total income</p>
        <p class="kpi-val income">{money(summary.totalIncome)}</p>
        <p class="kpi-sub">This month</p>
      </div>

      <div class="kpi-card">
        <p class="kpi-label">Total expenses</p>
        <p class="kpi-val expense">{money(summary.totalExpense)}</p>
        <p class="kpi-sub">{summary.categoryBreakdown.length} categories</p>
      </div>
    </div>

    <!-- Row 2: chart + right column -->
    <div class="row r-main">

      <!-- Spending chart + category bars -->
      <div class="card">
        <p class="card-title">Spending breakdown</p>

        {#if summary.categoryBreakdown.length === 0}
          <div class="empty">
            <p>No expenses recorded yet</p>
            <a href="/transactions">Add your first transaction →</a>
          </div>
        {:else}
          <div class="cat-bars">
            {#each summary.categoryBreakdown as item}
              {@const pct = Math.round((item.total / summary.totalExpense) * 100)}
              <div class="cat-row">
                <span class="cat-name">{item.categoryName}</span>
                <div class="cat-track">
                  <div class="cat-fill" style="width:{pct}%;background:{getCategoryColor(item.categoryName)}"></div>
                </div>
                <span class="cat-amt">{money(item.total)}</span>
              </div>
            {/each}
          </div>
        {/if}

        <!-- Chart -->
        <div class="chart-wrap">
          <canvas bind:this={chartCanvas} role="img" aria-label="Income vs expenses trend for the past 6 months">Income and expense trend chart.</canvas>
        </div>

        <!-- Chart legend -->
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot" style="background:#e8445a"></span>Expenses</span>
          <span class="legend-item"><span class="legend-dot" style="background:#10b981"></span>Income</span>
        </div>
      </div>

      <!-- Right column -->
      <div class="right-col">

        <!-- Budget health -->
        {#if summary.categoryBreakdown.length > 0}
          <div class="card">
            <p class="card-title">Budget health</p>
            <div class="budget-list">
              {#each summary.categoryBreakdown as item}
                {@const spent = item.total}
                {@const limit = 50}
                {@const pct = budgetPct(spent, limit)}
                {@const exceeded = spent > limit}
                <div class="budget-row">
                  <div class="budget-top">
                    <span class="budget-name">{item.categoryName}</span>
                    <span class="budget-pct" style="color:{budgetBarColor(pct, exceeded)}">{pct}%</span>
                  </div>
                  <div class="budget-track">
                    <div class="budget-bar" style="width:{pct}%;background:{budgetBarColor(pct, exceeded)}"></div>
                  </div>
                </div>
              {/each}
            </div>
            <a href="/budgets" class="card-link">Manage budgets →</a>
          </div>
        {/if}

        <!-- Recent transactions -->
        <div class="card">
          <p class="card-title">Recent transactions</p>
          {#if recentTx.length === 0}
            <p class="empty-sm">No transactions yet</p>
          {:else}
            <div class="tx-list">
              {#each recentTx as tx}
                <div class="tx-row">
                  <div class="tx-icon" style="background:{txIconBg(tx)}">{txIcon(tx)}</div>
                  <div class="tx-info">
                    <p class="tx-name">{tx.description ?? '—'}</p>
                    <p class="tx-cat">{tx.category?.name ?? tx.type} · {new Date(tx.transactionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <span class="tx-amt {tx.type === 'income' ? 'pos' : 'neg'}">
                    {tx.type === 'expense' ? '-' : '+'}{money(tx.amount)}
                  </span>
                </div>
              {/each}
            </div>
          {/if}
          <a href="/transactions" class="card-link">View all →</a>
        </div>

        <!-- Savings rate card -->
        <div class="savings-card">
          <p class="savings-label">Savings rate</p>
          <p class="savings-val">{summary.savingsRatePercent}%</p>
          <p class="savings-sub">{money(summary.saved)} saved this month</p>
        </div>

      </div>
    </div>

    <!-- Row 3: largest expense if present -->
    {#if summary.largestExpense}
      <div class="card largest-card">
        <p class="card-title">Largest expense this month</p>
        <div class="largest-inner">
          <div class="largest-icon">🧾</div>
          <div class="largest-info">
            <p class="largest-name">{summary.largestExpense.description ?? 'No description'}</p>
            <p class="largest-meta">
              {summary.largestExpense.category ?? 'Uncategorized'} ·
              {new Date(summary.largestExpense.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <p class="largest-amt">{money(summary.largestExpense.amount)}</p>
        </div>
      </div>
    {/if}

  </div>
{/if}

<style>
  * { box-sizing: border-box; }

  .loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 60vh;
    gap: .75rem;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .loading p { font-size: .85rem; color: #bbb; }

  .spinner {
    width: 28px;
    height: 28px;
    border: 2.5px solid #f0c0c5;
    border-top-color: #e8445a;
    border-radius: 50%;
    animation: spin .7s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .error-box {
    background: #fff0f1;
    border: 1px solid #ffd0d5;
    color: #c0392b;
    padding: .75rem 1rem;
    border-radius: 12px;
    font-size: .85rem;
  }

  .db {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    font-family: 'Inter', system-ui, sans-serif;
  }

  .db-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }

  .eyebrow {
    font-size: .7rem;
    font-weight: 600;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: #e8445a;
    margin-bottom: .2rem;
  }

  h1 {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1a1a2e;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    margin: 0;
  }

  .btn-primary {
    padding: .6rem 1.25rem;
    background: linear-gradient(135deg, #f06b7a, #e8445a);
    color: #fff;
    border-radius: 50px;
    font-size: .82rem;
    font-weight: 600;
    text-decoration: none;
    transition: opacity .15s;
  }

  .btn-primary:hover { opacity: .88; }

  .row { display: grid; gap: 1rem; }
  .r3kpi { grid-template-columns: 2fr 1fr 1fr; }
  .r-main { grid-template-columns: 3fr 2fr; }

  /* Hero */
  .hero-card {
    background: linear-gradient(135deg, #1a1a2e, #2d2d5e);
    border-radius: 16px;
    padding: 1.5rem;
    color: #fff;
    position: relative;
    overflow: hidden;
  }

  .hero-label {
    font-size: .7rem;
    font-weight: 600;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: rgba(255,255,255,.5);
    margin-bottom: .4rem;
  }

  .hero-val {
    font-size: 1.9rem;
    font-weight: 700;
    color: #fff;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    margin-bottom: .4rem;
  }

  .hero-meta { display: flex; align-items: center; gap: .6rem; }
  .hero-sub { font-size: .75rem; color: rgba(255,255,255,.45); }

  .hero-wave {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 160px;
    height: 60px;
    opacity: .15;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: 50px;
    font-size: .72rem;
    font-weight: 600;
  }

  .pill-green { background: #dcfce7; color: #15803d; }
  .pill-red { background: #fee2e2; color: #b91c1c; }

  /* KPI cards */
  .kpi-card {
    background: #fff;
    border-radius: 16px;
    padding: 1.25rem;
    border: 1px solid #f0f0f0;
    box-shadow: 0 1px 4px rgba(0,0,0,.04);
  }

  .kpi-label {
    font-size: .7rem;
    font-weight: 600;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: #aaa;
    margin-bottom: .5rem;
  }

  .kpi-val {
    font-size: 1.45rem;
    font-weight: 700;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    margin-bottom: .25rem;
  }

  .kpi-val.income { color: #10b981; }
  .kpi-val.expense { color: #e8445a; }
  .kpi-sub { font-size: .72rem; color: #bbb; }

  /* Generic card */
  .card {
    background: #fff;
    border-radius: 16px;
    padding: 1.25rem;
    border: 1px solid #f0f0f0;
    box-shadow: 0 1px 4px rgba(0,0,0,.04);
  }

  .card-title {
    font-size: .7rem;
    font-weight: 600;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: #bbb;
    margin-bottom: 1rem;
  }

  .card-link {
    display: block;
    font-size: .78rem;
    color: #e8445a;
    text-decoration: none;
    margin-top: .85rem;
    font-weight: 500;
  }

  .card-link:hover { text-decoration: underline; }

  /* Category bars */
  .cat-bars { display: flex; flex-direction: column; gap: .6rem; margin-bottom: 1rem; }

  .cat-row {
    display: flex;
    align-items: center;
    gap: .75rem;
  }

  .cat-name {
    font-size: .78rem;
    color: #555;
    width: 90px;
    flex-shrink: 0;
  }

  .cat-track {
    flex: 1;
    height: 7px;
    background: #f4f5f7;
    border-radius: 50px;
    overflow: hidden;
  }

  .cat-fill {
    height: 100%;
    border-radius: 50px;
    transition: width .6s ease;
  }

  .cat-amt {
    font-size: .78rem;
    font-weight: 600;
    color: #1a1a2e;
    width: 60px;
    text-align: right;
    flex-shrink: 0;
  }

  /* Chart */
  .chart-wrap {
    position: relative;
    height: 180px;
    margin-top: 1rem;
  }

  .chart-legend {
    display: flex;
    gap: 1rem;
    margin-top: .6rem;
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: .75rem;
    color: #888;
  }

  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    flex-shrink: 0;
  }

  /* Right column */
  .right-col { display: flex; flex-direction: column; gap: 1rem; }

  /* Budgets */
  .budget-list { display: flex; flex-direction: column; gap: .85rem; }

  .budget-row {}

  .budget-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: .35rem;
  }

  .budget-name { font-size: .82rem; font-weight: 600; color: #1a1a2e; }

  .budget-pct { font-size: .75rem; font-weight: 700; }

  .budget-track {
    height: 6px;
    background: #f4f5f7;
    border-radius: 50px;
    overflow: hidden;
  }

  .budget-bar {
    height: 100%;
    border-radius: 50px;
    transition: width .6s ease;
  }

  /* Recent transactions */
  .tx-list { display: flex; flex-direction: column; gap: 0; }

  .tx-row {
    display: flex;
    align-items: center;
    gap: .75rem;
    padding: .55rem 0;
    border-bottom: 1px solid #f8f8f8;
  }

  .tx-row:last-child { border: none; }

  .tx-icon {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: .85rem;
    flex-shrink: 0;
  }

  .tx-info { flex: 1; min-width: 0; }

  .tx-name {
    font-size: .82rem;
    font-weight: 600;
    color: #1a1a2e;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 1px;
  }

  .tx-cat { font-size: .72rem; color: #bbb; }

  .tx-amt {
    font-size: .85rem;
    font-weight: 700;
    flex-shrink: 0;
  }

  .tx-amt.pos { color: #10b981; }
  .tx-amt.neg { color: #e8445a; }

  /* Savings card */
  .savings-card {
    background: linear-gradient(135deg, #f06b7a, #e8445a);
    border-radius: 16px;
    padding: 1.25rem;
  }

  .savings-label {
    font-size: .7rem;
    font-weight: 600;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: rgba(255,255,255,.65);
    margin-bottom: .4rem;
  }

  .savings-val {
    font-size: 2rem;
    font-weight: 700;
    color: #fff;
    font-family: 'Space Grotesk', system-ui, sans-serif;
    margin-bottom: .2rem;
  }

  .savings-sub { font-size: .78rem; color: rgba(255,255,255,.65); }

  /* Largest expense */
  .largest-card {}

  .largest-inner {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .largest-icon {
    width: 44px;
    height: 44px;
    background: #fff0f1;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
  }

  .largest-info { flex: 1; }

  .largest-name {
    font-size: .9rem;
    font-weight: 600;
    color: #1a1a2e;
    margin-bottom: 2px;
  }

  .largest-meta { font-size: .78rem; color: #bbb; }

  .largest-amt {
    font-size: 1.25rem;
    font-weight: 700;
    color: #e8445a;
    font-family: 'Space Grotesk', system-ui, sans-serif;
  }

  /* Empty states */
  .empty {
    text-align: center;
    padding: 1.5rem 0;
  }

  .empty p { font-size: .85rem; color: #bbb; margin-bottom: .4rem; }
  .empty a { font-size: .82rem; color: #e8445a; text-decoration: none; font-weight: 500; }
  .empty-sm { font-size: .82rem; color: #bbb; padding: .5rem 0; }
</style>