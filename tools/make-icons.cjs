const { chromium } = require('/usr/local/lib/node_modules/playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 2200 }, deviceScaleFactor: 1 });
  await page.goto('file:///workspace/aktior-pikabu/tools/icons.html');
  await page.waitForTimeout(600);
  await page.locator('#i1024').screenshot({ path: '/workspace/aktior-pikabu/icons/icon-1024.png' });
  await page.locator('#i1920').screenshot({ path: '/workspace/aktior-pikabu/icons/icon-1920x1080.png' });
  await browser.close();
  console.log('icons ok');
})();
