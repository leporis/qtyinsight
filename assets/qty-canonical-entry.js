'use strict';
(() => {
  const routes = {
  "/qtyinsight/index.html": "/",
  "/qtyinsight/about.html": "/company/",
  "/qtyinsight/briefings/index.html": "/insight/briefings/",
  "/qtyinsight/research/index.html": "/research/",
  "/qtyinsight/business/insight.html": "/business/insight.html",
  "/qtyinsight/business/estate.html": "/business/estate.html",
  "/qtyinsight/business/research.html": "/business/research.html",
  "/qtyinsight/business/academy.html": "/business/academy.html",
  "/qtyinsight/workspace/accounts.html": "/insight/accounts.html",
  "/qtyinsight/workspace/account-detail.html": "/insight/account-detail.html",
  "/qtyinsight/workspace/analysis.html": "/insight/analysis.html",
  "/qtyinsight/workspace/market.html": "/insight/market.html",
  "/qtyinsight/workspace/calendar.html": "/insight/calendar.html",
  "/qtyinsight/workspace/index.html": "/insight/",
  "/qtyinsight/workspace/reference-accounts.html": "/insight/reference-accounts.html",
  "/qtyinsight/workspace/reference-market.html": "/insight/reference-market.html",
  "/qtyinsight/workspace/briefing-detail.html": "/insight/briefing-detail.html",
  "/qtyinsight/research/20261210-samsung-ma-r08/index.html": "/research/20261210-samsung-ma-r08/",
  "/qtyinsight/": "/",
  "/qtyinsight/briefings/": "/insight/briefings/",
  "/qtyinsight/research/": "/research/",
  "/qtyinsight/workspace/": "/insight/",
  "/qtyinsight/research/20261210-samsung-ma-r08/": "/research/20261210-samsung-ma-r08/"
};
  let path = routes[location.pathname];
  if (!path) return;
  const oldHome = ['/qtyinsight/','/qtyinsight/index.html'].includes(location.pathname);
  if (oldHome && new URLSearchParams(location.hash.slice(1)).get('post')) path = '/insight/';
  location.replace(path + location.search + location.hash);
})();
