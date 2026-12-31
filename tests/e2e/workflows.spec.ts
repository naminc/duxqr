import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

test('generates, verifies, exports and scans without transmitting content',async ({page})=>{
  const requests:string[]=[];
  page.on('request',request=>requests.push(request.url()+' '+(request.postData()??'')+' '+request.method()));
  await page.goto('/');
  await page.getByLabel('Destination URL').fill('https://example.com/duxqr-local-123');
  await expect(page.getByText('Verified readable')).toBeVisible();
  const [png]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download QR code'}).click()]);
  expect(png.suggestedFilename()).toBe('duxqr-code.png');
  const buffer=await readFile((await png.path())!);
  expect(buffer.subarray(1,4).toString()).toBe('PNG');
  for(const format of ['svg','pdf']){
    await page.getByLabel('Export format').selectOption(format);
    const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download QR code'}).click()]);
    expect(file.suggestedFilename()).toBe('duxqr-code.'+format);
    expect((await readFile((await file.path())!,'utf8')).slice(0,4)).toBe(format==='svg'?'<svg':'%PDF');
  }
  await page.goto('/scanner/');
  await page.locator('input[type=file]').setInputFiles({name:'duxqr-local-secret.png',mimeType:'image/png',buffer});
  await expect(page.locator('.scan-result pre')).toHaveText('https://example.com/duxqr-local-123');
  await expect(page.getByText('example.com',{exact:true})).toBeVisible();
  expect(requests.filter(request=>/^https?:/.test(request)&&(!request.startsWith('http://127.0.0.1:4173/')||request.includes('duxqr-local')))).toEqual([]);
});
test('mobile workspace, theme and Vietnamese routing',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByRole('img',{name:'Generated QR code'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button',{name:'Theme: system'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await expect(page.locator('footer').getByText('Built by naminc',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'naminc',exact:true})).toHaveAttribute('href','https://naminc.dev');
  const localizedPage=await page.request.get('/vi/');
  expect(await localizedPage.text()).toMatch(/<html lang="vi"/);
  await page.evaluate(()=>{document.documentElement.dataset.navigationProbe='same-document';});
  await page.getByRole('link',{name:'Switch to Vietnamese'}).click();
  await expect(page.locator('html')).toHaveAttribute('lang','vi');
  await expect(page.getByRole('heading',{name:'Mã QR đẹp. Hoàn toàn miễn phí.'})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-navigation-probe','same-document');
  await page.getByRole('link',{name:'Quét mã QR',exact:true}).click();
  await expect(page).toHaveURL('/vi/scanner/');
  await expect(page.locator('html')).toHaveAttribute('data-navigation-probe','same-document');
});
test('keeps the header in place on navigation and serves a favicon',async ({page})=>{
  await page.goto('/');
  await expect(page.getByText('Verified readable')).toBeVisible();
  await expect(page.locator('head link[rel=icon]')).toHaveAttribute('href','/icons/icon-192.png');
  const icon=await page.request.get('/icons/icon-192.png');
  expect(icon.ok()).toBe(true);
  expect(icon.headers()['content-type']).toContain('image/png');
  const png=await icon.body();
  expect(png.subarray(0,8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([192,192]);
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  for(const [label,destination] of [['Scanner','/scanner/'],['Templates','/templates/'],['Batch','/batch/']]){
    await nav.getByRole('link',{name:label,exact:true}).click();
    await expect(page).toHaveURL(destination);
    await expect(nav.getByRole('link',{name:label,exact:true})).toHaveAttribute('aria-current','page');
    expect(await page.evaluate(()=>scrollY)).toBe(0);
  }
});
test('applies a template and explicitly saves a sensitive project',async ({page})=>{
  await page.goto('/templates/');
  await page.getByRole('link',{name:'Customize Minimal Black'}).click();
  await expect(page.getByRole('button',{name:'Square',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Wi-Fi',exact:true}).click();
  await page.getByLabel('Network name (SSID)').fill('Guest');
  await page.getByLabel('Password',{exact:true}).fill('private-network');
  expect(await page.evaluate(()=>localStorage.getItem('duxqr-projects-v1'))).toBeNull();
  await page.getByRole('button',{name:'Save options'}).click();
  await expect(page.getByRole('button',{name:'Save locally'})).toBeDisabled();
  await page.getByLabel('I understand this project may contain sensitive content.').check();
  await page.getByRole('button',{name:'Save locally'}).click();
  await expect(page.getByText('Project saved to this browser.')).toBeVisible();
  await page.goto('/projects/');
  await page.getByRole('link',{name:'Edit',exact:true}).click();
  await expect(page.getByLabel('Password',{exact:true})).toHaveValue('private-network');
});
test('exports a ZIP from a batch',async ({page})=>{
  await page.goto('/batch/');
  await page.getByRole('button',{name:'Generate batch'}).click();
  await expect(page.getByRole('button',{name:'Export selected (2)'})).toBeEnabled();
  const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export all ZIP'}).click()]);
  const zip=await JSZip.loadAsync(await readFile((await file.path())!));
  expect(Object.keys(zip.files)).toEqual(['qr-1.png','qr-2.png']);
  await page.getByText('Print labels',{exact:true}).click();
  const [print]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download print PDF'}).click()]);
  expect(print.suggestedFilename()).toBe('duxqr-batch-labels.pdf');
  expect((await readFile((await print.path())!,'utf8')).slice(0,4)).toBe('%PDF');
});
test('handles camera permission errors',async ({page})=>{
  await page.addInitScript(()=>{Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>Promise.reject(new DOMException('Denied','NotAllowedError'))}});});
  await page.goto('/scanner/');
  await page.getByRole('button',{name:'Camera',exact:true}).click();
  await page.getByRole('button',{name:'Start camera'}).click();
  await expect(page.getByRole('status')).toContainText('Camera permission was denied');
  await page.evaluate(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined}));
  await page.getByRole('button',{name:'Start camera'}).click();
  await expect(page.getByRole('status')).toContainText('Camera unavailable');
});
test('opens a cached tool and exports offline',async ({page,context})=>{
  await page.goto('/');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.evaluate(()=>{document.documentElement.dataset.navigationProbe='same-document';});
  await page.getByRole('link',{name:'Plain text',exact:true}).click();
  await expect(page).toHaveURL('/text-qr-code/');
  await expect(page.locator('html')).toHaveAttribute('data-navigation-probe','same-document');
  await page.getByLabel('Text',{exact:true}).fill('Xin chào từ DuxQR 🇻🇳');
  await expect(page.getByText('Verified readable')).toBeVisible();
  const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download QR code'}).click()]);
  expect(file.suggestedFilename()).toBe('duxqr-code.png');
});
