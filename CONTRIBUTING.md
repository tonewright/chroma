# Contributing

Use Node.js 22.18 or later on Windows or Linux. Run `npm ci`, `npm test` and
`npm run browser` from the repository root. The browser test requires Chrome.

Keep the public API independent of either application. Include a small synthetic
test with each selector or shading change. Describe changes in terms of visible surfaces,
the evidence behind them and the conditions under which they still need checking.
Keep private assets, captures and installation paths out of fixtures and examples.
