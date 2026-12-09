# Investment Tracker

A multi-account portfolio ledger for stocks, options, cash, crypto and precious metals across brokers, exchanges and currencies — plus a Chinese-language handbook on cross-border accounts. Runs entirely on Cloudflare Workers and D1.

**Live:** [www.aitrd.xyz/tools/investment-tracker](https://www.aitrd.xyz/tools/investment-tracker/portfolio) · English / 中文 · free to use, sign up with any username

[中文说明](#中文说明)

![Portfolio overview with sample data](docs/screenshot.png)

## Features

**Portfolio ledger**
- Holdings across any platform (IBKR, Futu, Tiger, OKX, …), each in its own currency, rolled up into a USD total
- Stocks, options (calls/puts, long/short, multiplier), cash, crypto, metals and FX
- Trades — add, trim, close — with fees and taxes; lots and realized P&L are tracked automatically
- Cash movements: transfers between platforms and currency exchange within a platform
- Option settlement: exercise, assignment (delivers shares and cash) and expiry
- Undo for the latest transaction on a holding

**Prices**
- One-click T-1 closing prices from Yahoo Finance, cached in D1 so repeated lookups are instant
- Metals mapped to spot symbols (XAUUSD, XAGUSD)

**Review**
- Allocation by asset class and platform, drift from target weights
- Realized P&L ledger, closed-position history, win rate, best and worst trades
- Daily net value snapshots, max drawdown, best/worst day and P&L by asset type

**Accounts & data**
- Username + password sign-up; every account sees only its own data
- Sample data, JSON export / import, clear all

**Handbook (Chinese only)**
- 39 guides on Hong Kong / US / Singapore bank and brokerage accounts, funding and withdrawals, crypto on/off-ramps, crypto cards, on-chain transfers and SIM cards

## Architecture

```
Browser ──► Cloudflare Worker (src/worker.mjs) ──► D1 (SQLite)
              │                                    users, sessions, holdings,
              │                                    transactions, lots, realized P&L,
              │                                    quotes, NAV snapshots …
              ├─ /api/*   JSON API (auth, holdings, trades, cash, options, prices, review)
              └─ pages    static HTML from dist/en or dist/zh, picked per request
                          from the "lang" cookie (or ?lang=), default English
```

- **Pages** are EJS templates (`views/`) filled from JSON content (`data/`) and Markdown articles (`content/`), pre-rendered at build time by `scripts/build-static-site.mjs`. No server-side rendering at request time.
- **English** covers the portfolio tool only. It is produced at build time from `i18n/en.json` (Chinese → English), and the same dictionary is injected into the page so `portfolio-app.js` can translate runtime messages with `t()`. The handbook is written for Chinese readers and is always served in Chinese, without a language switch.
- **Sub-path hosting:** the app is served under `/tools/investment-tracker` on aitrd.xyz. The Worker strips `BASE_PATH` from incoming requests and adds it back to links, redirects and API calls (`src/worker/lib/base-path.mjs`), so the code itself is written as if it lived at `/`.
- **Security:** passwords are hashed with scrypt; session tokens are random and stored only as SHA-256 hashes; cookies are `HttpOnly` and `SameSite=Lax`.

## Project structure

```
src/worker.mjs                 Worker entry: routing, static pages, language selection
src/worker/routes/             API handlers
src/worker/repositories/       D1 queries (ledger writes, reads, review metrics, quotes)
src/worker/lib/                auth, sessions, passwords, base path, responses
cloudflare/d1/schema.sql       Database schema
views/  data/  content/        Templates, page content (JSON), handbook articles (Markdown)
portfolio-app.js  app.js       Front-end for the portfolio tool and the handbook pages
styles.css  portfolio-*.css    Base styles
theme.css                      aitrd.xyz design system layer, loaded last
lang.js                        Language switch shared with the rest of aitrd.xyz
i18n/en.json                   English UI strings
scripts/                       Static build, i18n extraction
docs/                          Ledger schema notes, migration notes
```

`server.js`, `quote_proxy.py` and the `*.html` files in the root belong to the earlier Express + MySQL version (see [CHANGELOG](CHANGELOG.md)). They are kept for reference and are not deployed.

## Run locally

Requires Node.js 20+.

```bash
npm install
npx wrangler d1 execute global-wealth-routes --local --file=cloudflare/d1/schema.sql
npm run cf:dev
```

Open <http://localhost:8787/tools/investment-tracker/portfolio>, sign up with any username and click **Load sample data**. Add `?lang=zh` to switch to Chinese.

## Translations

UI text is written in Chinese in the templates and in `t("…")` calls. After changing any of it:

```bash
node scripts/i18n-extract.mjs   # lists strings without English in i18n/missing.json
```

Add the missing entries to `i18n/en.json` (placeholders like `{symbol}` must be kept) and rebuild.

## Deploy

```bash
npx wrangler login
npm run cf:deploy               # builds dist/ and deploys the Worker
```

`wrangler.jsonc` binds the D1 database and the routes `aitrd.xyz/tools/investment-tracker*` and `www.aitrd.xyz/tools/investment-tracker*`. The homepage at the domain root is a separate Worker ([aitrd-home](https://github.com/HouserChiu/aitrd-home)).

Database exports (`cloudflare/d1/seed*.sql`) contain real user data and are git-ignored — never commit them.

---

## 中文说明

一个多账户、多币种的投资账本：股票、期权、现金、加密货币和贵金属分布在不同券商和交易所，统一汇总成以美元计的资产视图。另附一套面向中文用户的跨境账户手册。全部运行在 Cloudflare Workers + D1 上。

**在线使用：** [www.aitrd.xyz/tools/investment-tracker](https://www.aitrd.xyz/tools/investment-tracker/portfolio?lang=zh)，输入任意用户名和密码即可注册，每个账户的数据相互独立。

- **持仓账本**：跨平台、跨币种持仓；加仓、减仓、清仓自动维护 lots 和已实现盈亏；账户间转账、同平台换汇；期权行权、指派和到期作废；支持撤销最近一笔流水
- **行情**：一键获取 T-1 收盘价（Yahoo Finance，D1 缓存）
- **复盘**：资产类别与平台分布、目标仓位偏差、已实现盈亏台账、历史已清仓、胜率、最佳 / 最差交易、每日净值快照与最大回撤
- **数据**：示例数据、JSON 导出 / 导入、一键清空
- **手册**：39 篇中文教程，覆盖港美新银行卡与券商开户、出入金、加密货币出入金与 U 卡、链上转账、电话卡

本地运行、翻译和部署步骤见上文英文部分。界面默认英文，加 `?lang=zh` 或点右上角「中文」切换，选择会保存在 cookie 里。
