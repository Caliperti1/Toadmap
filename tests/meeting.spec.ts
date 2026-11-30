import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { seed, legacySeed } from '../src/seed';
import { roadmapCategories } from '../src/categories';

test('manages independent Need ownership from the Need, Case and milestone', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await expect(page.locator('.ruleTitle:not(.sectionTitle) b')).toHaveText(roadmapCategories.map(c => c.title));
  await page.getByRole('button',{name:'Add Need',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Independent delivery Need');
  await expect(page.getByRole('combobox').first().locator('option[value="caseNeed"],option[value="scope"]')).toHaveCount(0);
  await page.getByLabel('Case',{exact:true}).selectOption('birch');
  await page.getByLabel('Milestone',{exact:true}).selectOption('birch1');
  await page.getByLabel('Case',{exact:true}).selectOption('alder');
  await expect(page.getByLabel('Milestone',{exact:true})).toHaveValue('');
  await expect(page.getByLabel('Milestone',{exact:true}).locator('option[value="birch1"]')).toHaveCount(0);
  await page.getByLabel('Case',{exact:true}).selectOption('birch');
  await page.getByLabel('Milestone',{exact:true}).selectOption('birch1');
  await page.getByRole('group',{name:'Capabilities',exact:true}).getByRole('checkbox',{name:'Vehicle health',exact:true}).check();
  await page.getByRole('button',{name:'Save need',exact:true}).click();
  await expect(page.locator('.drawer h2')).toHaveText('Independent delivery Need');
  const needId=await page.locator('.recordIdentity').innerText();
  expect(needId).toMatch(/^need-/);
  await page.getByRole('textbox',{name:'Find any record'}).fill('Tern acceptance');
  await page.locator('.results').getByRole('button',{name:'Tern acceptance Milestone',exact:true}).click();
  await page.getByRole('button',{name:'Manage delivery scope',exact:true}).click();
  const scope=page.getByRole('group',{name:'Delivery scope',exact:true});
  await scope.locator('summary').click();
  await scope.getByRole('checkbox',{name:/Independent delivery Need/}).check();
  await page.getByRole('button',{name:'Save milestone',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('textbox',{name:'Find any record'}).fill(needId);
  await page.locator('.results').getByRole('button',{name:'Independent delivery Need Need',exact:true}).click();
  await expect(page.locator('.drawer > dl')).toContainText('Tern acceptance');
  await expect(page.locator('.drawer > dl')).not.toContainText('Map preview');
  await page.getByRole('textbox',{name:'Find any record'}).fill('Birch evaluation');
  await page.locator('.results').getByRole('button',{name:'Birch evaluation Case',exact:true}).click();
  await page.getByRole('button',{name:'Manage Needs',exact:true}).click();
  const caseNeeds=page.getByRole('group',{name:'Needs in this Case',exact:true});
  await caseNeeds.getByLabel('Milestone for Independent delivery Need '+needId,{exact:true}).selectOption('birch1');
  await page.getByRole('button',{name:'Save case',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'Manage Needs',exact:true}).click();
  await caseNeeds.getByRole('checkbox',{name:/Independent delivery Need/}).uncheck();
  await page.getByRole('button',{name:'Save case',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await page.getByRole('textbox',{name:'Find any record'}).fill(needId);
  await page.locator('.results').getByRole('button',{name:'Independent delivery Need Need',exact:true}).click();
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await expect(page.getByLabel('Case',{exact:true})).toHaveValue('case-need-intake');
  await expect(page.getByLabel('Milestone',{exact:true})).toHaveValue('');
  await expect(page.getByRole('group',{name:'Capabilities',exact:true}).getByRole('checkbox',{name:'Vehicle health',exact:true})).toBeChecked();
});

test('calendar canvas zooms on scroll, focuses revision demand and groups capability records', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await expect(page.getByRole('button', {name:'Release',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Calendar',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button', {name:'Add Build',exact:true})).toHaveCount(0);
  await expect(page.locator('.buildTile')).toHaveCount(0);
  const marker = page.locator('[data-record="tern1"]');
  await expect(marker).toHaveText('r1');
  await expect(marker).toHaveAccessibleName('Tern adapter rev 1 · Modeled');
  const original = (await marker.boundingBox())!;
  const board = (await page.locator('.flow').boundingBox())!;
  await page.mouse.move(board.x + board.width - 30, board.y + 90);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await marker.boundingBox())!.width).toBeGreaterThan(original.width + 5);
  await page.mouse.wheel(0, 200);
  await expect.poll(async () => Math.abs((await marker.boundingBox())!.width - original.width)).toBeLessThan(2);
  await marker.click();
  await expect(page.locator('.caseFrame')).toHaveCount(1);
  await expect(page.locator('[data-record="need-birch2-battery"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="need-birch2-overlay"]')).not.toHaveClass(/related/);
  await expect(page.locator('[data-record="alder"]')).toHaveCount(0);
  await page.getByRole('button', {name:'Clear focus',exact:true}).click();
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await page.locator('[data-record="tern"]').click();
  await expect(page.locator('.drawer').getByRole('region', {name:'Revisions',exact:true})).toContainText('Tern adapter rev 1');
  await expect(page.locator('.drawer').getByRole('region', {name:'Sub-capabilities',exact:true})).toContainText('Battery feed');
  await expect(page.locator('.drawer').getByRole('heading', {name:/Related records/})).toHaveCount(0);
  await page.getByRole('button', {name:'Add revision',exact:true}).click();
  await expect(page.getByLabel('Capability', {exact:true})).toHaveValue('tern');
  await page.getByRole('button', {name:'Cancel',exact:true}).click();
  await page.getByRole('button', {name:'Records',exact:true}).click();
  await expect(page.getByLabel('Browse record type').locator('option[value="build"]')).toHaveCount(0);
});

test('release guides and their revision markers move together before drop and persist on reload', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  const header = page.locator('.releaseHead[data-record="r5"]');
  const marker = page.locator('[data-record="tern1"]');
  const start = await header.boundingBox();
  const revision = await marker.boundingBox();
  if (!start || !revision) throw Error('Expected R5 and its allocated revision');
  await page.mouse.move(start.x + 70, start.y + 15);
  await page.mouse.down();
  await page.mouse.move(start.x + 125, start.y + 15, { steps: 15 });
  await expect.poll(async () => (await marker.boundingBox())!.x - revision.x).toBeGreaterThan(40);
  const during = await header.boundingBox();
  expect((await marker.boundingBox())!.x - during!.x).toBeCloseTo(revision.x - start.x, 0);
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Product Increment saved');
  await page.reload();
  await expect.poll(async () => (await header.boundingBox())!.x - start.x).toBeGreaterThan(40);
  await header.click();
  await page.getByRole('button', {name:'Edit',exact:true}).click();
  expect((await page.getByLabel('Delivery forecast', {exact:true}).inputValue()) > '2027-03-12').toBe(true);
  await expect(page.getByLabel('Engineering feasible', {exact:true})).toHaveValue('2027-03-08');
});

test('Need map supports downstream highlighting, horizontal tile moves and Case reprioritization', async ({ page }) => {
  const state = seed();
  const birch = state.items.find(r => r.id === 'birch')!;
  state.items.push({ ...birch, id: 'birch-second', title: 'Second program', data: { ...birch.data, rank: '2' } });
  birch.data.rank = '1';
  await page.addInitScript(value => {
    if (!localStorage.getItem('toadmap.synthetic.v1')) localStorage.setItem('toadmap.synthetic.v1', JSON.stringify(value));
  }, state);
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button', { name: 'Need map', exact: true }).click();
  await page.getByRole('button', { name: 'Active deployments 1', exact: true }).click();
  const tile = page.locator('[data-record="need-birch2-battery"]');
  await tile.click();
  await expect(page.locator('[data-record="need-birch2-history"]')).toHaveClass(/related/);
  await expect(page.locator('.tracedFrame')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close details', exact: true }).click();
  const start = await tile.boundingBox();
  if (!start) throw Error('Expected the Birch Need tile');
  await page.mouse.move(start.x + 60, start.y + 15);
  await page.mouse.down();
  await page.mouse.move(start.x + 15, start.y + 15, { steps: 15 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Need saved');
  await expect.poll(async () => (await tile.boundingBox())!.x).toBeLessThan(start.x - 20);
  await page.getByRole('button', { name: 'Close details', exact: true }).click();
  const milestone = page.locator('[data-record="birch2"]');
  const frame = page.getByRole('button', {name:'Select Birch evaluation container',exact:true});
  const frameBefore = (await frame.boundingBox())!;
  const ms = await milestone.boundingBox();
  if (!ms) throw Error('Expected the Birch milestone');
  await page.mouse.move(ms.x + 60, ms.y + 15);
  await page.mouse.down();
  await page.mouse.move(ms.x + 90, ms.y + 15, { steps: 15 });
  await expect.poll(async () => (await frame.boundingBox())!.width).toBeGreaterThan(frameBefore.width + 20);
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Milestone saved');
  await expect(page.locator('.drawer')).not.toContainText('Mar 15');
  await page.getByRole('button', { name: 'Close details', exact: true }).click();
  const first = page.locator('.caseTitle[data-record="birch"]');
  const second = page.locator('.caseTitle[data-record="birch-second"]');
  const a = await first.boundingBox(), b = await second.boundingBox();
  if (!a || !b) throw Error('Expected two Program Case containers');
  await page.mouse.move(b.x + 60, b.y + 15);
  await page.mouse.down();
  await page.mouse.move(b.x + 60, a.y, { steps: 20 });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Case saved');
  await expect.poll(async () => (await second.boundingBox())!.y - (await first.boundingBox())!.y).toBeLessThan(0);
});
test('drag a revision across the grid, inspect the deadline, undo and save a Case', async ({
  page
}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  page.on('dialog', dialog => dialog.accept());
  const board = page.locator('.flow');
  const adapter = board.locator('[data-record="tern1"]');
  await expect(adapter).toBeVisible();
  const marker = await adapter.boundingBox(),
    r5 = await board.locator('.releaseHead[data-record="r5"]').boundingBox(),
    r6 = await board.locator('.releaseHead[data-record="r6"]').boundingBox();
  if (!marker || !r5 || !r6) throw Error('Expected the seed to display three releases');
  const x = marker.x + 45,
    y = marker.y + 14;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + r6.x - r5.x, y, {
    steps: 20
  });
  await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Newly at risk: Tern acceptance');
  await page.getByRole('button', {
    name: 'Undo',
    exact: true
  }).click();
  await expect(page.getByRole('status')).toContainText('undone');
  await expect(board.locator('[data-record="b1"]')).toHaveCount(0);
  await page.getByRole('button', {
    name: 'Add Case',
    exact: true
  }).click();
  await page.getByLabel('Title', {
    exact: true
  }).fill('Human test license');
  await page.getByLabel('Owner', {
    exact: true
  }).fill('Demo operator');
  await page.getByRole('button', {
    name: 'Save case',
    exact: true
  }).click();
  await expect(page.locator('.drawer h2')).toHaveText('Human test license');
  await page.reload();
  await page.getByRole('button', {
    name: 'Records',
    exact: true
  }).click();
  await expect(page.getByRole('button', {
    name: /Human test license/
  })).toBeVisible();
});

test('release summary follows allocations and Horizon 0 warns before saving active revisions', async ({page}) => {
  const state = seed();
  state.items = state.items.map(r => r.id === 'r5' ? {...r, data:{...r.data, status:'In development', developmentStart:'2026-11-01'}} : r.id === 'tern1' ? {...r, notes:'Integrate the Tern battery feed.', data:{...r.data, plannedHours:'120'}} : r);
  await page.addInitScript(value => { if (!localStorage.getItem('toadmap.synthetic.v1')) localStorage.setItem('toadmap.synthetic.v1', JSON.stringify(value)); }, state);
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await expect(page.locator('.horizon0')).toHaveCount(1);
  const band = (await page.locator('.horizon0').boundingBox())!, needMap = (await page.locator('.needMapTitle').boundingBox())!;
  expect(band.y + band.height).toBeLessThan(needMap.y);
  const marker = page.locator('[data-record="tern1"]'), markerBefore = (await marker.boundingBox())!;
  const activeGuide = (await page.locator('.releaseHead[data-record="r5"]').boundingBox())!;
  const nextGuide = (await page.locator('.releaseHead[data-record="r6"]').boundingBox())!;
  await page.mouse.move(markerBefore.x + 40, markerBefore.y + 12);
  await page.mouse.down();
  await page.mouse.move(markerBefore.x + 40 + nextGuide.x - activeGuide.x, markerBefore.y + 12, {steps:15});
  page.once('dialog', async dialog => { expect(dialog.message()).toContain('Horizon 0'); await dialog.dismiss(); });
  await page.mouse.up();
  await expect(page.getByRole('alert')).toContainText('No changes saved');
  await expect.poll(async () => (await marker.boundingBox())!.x).toBeCloseTo(markerBefore.x, 0);
  await page.getByRole('button',{name:'Dismiss',exact:true}).click();
  await page.getByRole('button', {name:'Add Product Increment',exact:true}).click();
  await expect(page.getByLabel('Title',{exact:true})).toHaveValue('PI7');
  await page.getByRole('button',{name:'Close editor',exact:true}).click();
  await expect(page.locator('.horizon1')).toHaveAttribute('aria-label', 'H1 · 0–3 months after Product Increment');
  await expect(page.locator('.legend')).toContainText('Delivered');
  await page.getByRole('button',{name:'Product Increment summary',exact:true}).click();
  await expect(page.getByLabel('Planning Product Increment')).toHaveValue('r6');
  await page.getByLabel('Planning Product Increment').selectOption('r5');
  const entry = page.locator('.releaseEntry').filter({hasText:'Tern adapter'});
  await expect(entry).toContainText('120 h');
  await expect(entry).toContainText('Integrate the Tern battery feed.');
  await entry.getByRole('button',{name:'Edit revision',exact:true}).click();
  await page.getByLabel('Planned hours',{exact:true}).fill('160');
  page.once('dialog', async dialog => { expect(dialog.message()).toContain('Horizon 0'); await dialog.dismiss(); });
  await page.getByRole('button',{name:'Save capability revision',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('No changes saved');
  await expect(entry).toContainText('120 h');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Save capability revision',exact:true}).click();
  await expect(entry).toContainText('160 h');
  await page.getByRole('button',{name:'Close details',exact:true}).click();
  await entry.getByRole('button',{name:'Edit revision',exact:true}).click();
  await page.getByLabel('Introducing Product Increment',{exact:true}).selectOption('r6');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Save capability revision',exact:true}).click();
  await expect(page.locator('.releaseEntry').filter({hasText:'Tern adapter'})).toHaveCount(0);
  await page.getByLabel('Planning Product Increment').selectOption('r6');
  await expect(page.locator('.releaseEntry').filter({hasText:'Tern adapter'})).toContainText('160 h');
  await page.reload();
  await page.getByRole('button',{name:'Product Increment summary',exact:true}).click();
  await expect(page.locator('.releaseEntry').filter({hasText:'Tern adapter'})).toContainText('160 h');
});

test('upgrades browser storage once and retains the complete legacy backup', async ({page}) => {
  const old=legacySeed();
  await page.addInitScript(value => {if(!localStorage.getItem('toadmap.synthetic.v1')) localStorage.setItem('toadmap.synthetic.v1',JSON.stringify(value));},old);
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.locator('[data-record="need-birch2-battery"]').waitFor();
  const read=() => page.evaluate(() => ({state:JSON.parse(localStorage.getItem('toadmap.synthetic.v1')!),backup:JSON.parse(localStorage.getItem('toadmap.synthetic.v1.before-independent-needs')!),piBackup:JSON.parse(localStorage.getItem('toadmap.synthetic.v1.before-product-increments')!)}));
  const first=await read();
  expect(first.state.items.find((r:{id:string})=>r.id==='r4').title).toBe('PI4');
  expect(first.piBackup.items.find((r:{id:string})=>r.id==='r4').title).toBe('R4');
  expect(first.backup).toEqual(old);expect(first.state.schemaVersion).toBe(3);
  expect(first.state.items.filter((r:{kind:string})=>['caseNeed','scope'].includes(r.kind))).toHaveLength(0);
  await page.reload();await page.locator('[data-record="need-birch2-battery"]').waitFor();
  expect(await read()).toEqual(first);
});

test('Need and Capability focus restores the prior viewport, filters and expanded rows', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Expand Map references',exact:true}).click();
  await page.getByRole('button',{name:'Platform control 2',exact:true}).click();
  const normalViewport=await page.locator('.react-flow__viewport').getAttribute('style');
  await expect(page.locator('[data-record="mapa"]')).toHaveCount(1);
  await expect(page.locator('[data-record="health"]')).toHaveCount(0);
  await page.getByRole('textbox',{name:'Find any record'}).fill('need-birch2-battery');
  await page.locator('.results').getByRole('button',{name:'Read battery status Need',exact:true}).click();
  await expect(page.getByRole('button',{name:'Clear focus',exact:true})).toBeVisible();
  await expect(page.locator('.capName')).toHaveCount(2);
  await expect(page.locator('[data-record="health"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="tern"]')).toHaveClass(/related/);
  await expect(page.locator('.caseFrame')).toHaveCount(1);
  await expect(page.locator('[data-record="battery"]')).toHaveCount(0);
  await expect(page.locator('[data-record="map"]')).toHaveCount(0);
  // Switch direction without replacing the original unfocused view snapshot.
  await page.locator('[data-record="tern"]').click();
  await expect(page.locator('.capName')).toHaveCount(1);
  await expect(page.locator('[data-record="need-birch2-battery"]')).toHaveClass(/related/);
  // Allow the focus framing animation to finish before checking restoration.
  await page.waitForTimeout(350);
  await page.getByRole('button',{name:'Clear focus',exact:true}).click();
  await expect(page.locator('[data-record="mapa"]')).toHaveCount(1);
  await expect(page.locator('[data-record="health"]')).toHaveCount(0);
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await expect(page.locator('.react-flow__viewport')).toHaveAttribute('style',normalViewport!);
  await page.locator('[data-record="tern"]').click();
  await expect(page.locator('.capName')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Clear focus',exact:true})).toHaveCount(0);
  await expect(page.locator('[data-record="mapa"]')).toHaveCount(1);
  await expect(page.locator('[data-record="health"]')).toHaveCount(0);
  await page.locator('[data-record="tern"]').click();
  await page.waitForTimeout(350);
  await page.locator('.react-flow__pane').click({position:{x:450,y:70}});
  await expect(page.getByRole('button',{name:'Clear focus',exact:true})).toHaveCount(0);
  await expect(page.locator('.react-flow__viewport')).toHaveAttribute('style',normalViewport!);
});

test('milestone focus highlights its delivery scope and capabilities then restores the canvas', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Expand Map references',exact:true}).click();
  await page.getByRole('button',{name:'Platform control 2',exact:true}).click();
  const viewport=await page.locator('.react-flow__viewport').getAttribute('style');
  await page.getByRole('textbox',{name:'Find any record'}).fill('Tern acceptance');
  await page.locator('.results').getByRole('button',{name:'Tern acceptance Milestone',exact:true}).click();
  await expect(page.locator('.caseFrame')).toHaveCount(1);
  await expect(page.locator('.needTile')).toHaveCount(3);
  await expect(page.locator('.capName')).toHaveCount(3);
  await expect(page.locator('[data-record="birch2"]')).toHaveClass(/chosen/);
  for(const id of ['need-birch2-battery','need-birch2-overlay','need-birch2-history','health','tern','map']) {
    await expect(page.locator(`[data-record="${id}"]`)).toHaveClass(/related/);
  }
  for(const id of ['birch1','overlay','history','work','alder']) await expect(page.locator(`[data-record="${id}"]`)).toHaveCount(0);
  await page.waitForTimeout(350);
  await page.getByRole('button',{name:'Clear focus',exact:true}).click();
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await expect(page.locator('[data-record="mapa"]')).toHaveCount(1);
  await expect(page.locator('[data-record="health"]')).toHaveCount(0);
  await expect(page.locator('.react-flow__viewport')).toHaveAttribute('style',viewport!);
});

test('revision focus isolates and expands its scope, and planning exports include scope notes', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Expand Vehicle health',exact:true}).click();
  const viewport=await page.locator('.react-flow__viewport').getAttribute('style');
  await page.locator('[data-record="map2"]').click();
  await expect(page.locator('.capName')).toHaveCount(1);
  await expect(page.locator('.revchip')).toHaveCount(1);
  await expect(page.locator('.subchip')).toHaveCount(3);
  await expect(page.locator('[data-record="map-overlay-visibility"]')).toBeVisible();
  await expect(page.locator('[data-record="ch-map1"]')).toHaveCount(0);
  await expect(page.locator('[data-record="map1"]')).toHaveCount(0);
  await page.waitForTimeout(350);
  await page.getByRole('button',{name:'Clear focus',exact:true}).click();
  await expect(page.locator('[data-record="healtha"]')).toHaveCount(1);
  await expect(page.locator('[data-record="map-overlay-visibility"]')).toHaveCount(0);
  await expect(page.locator('.react-flow__viewport')).toHaveAttribute('style',viewport!);
  await page.getByRole('button',{name:'Product Increment summary',exact:true}).click();
  const entry=page.locator('.releaseEntry').filter({hasText:'Map references'});
  await expect(entry).toContainText('120 h');
  await expect(entry).toContainText('Acceptance:');
  await expect(entry).toContainText('Improve · Reference pins');
  await expect(entry).toContainText('Add · Overlay visibility controls');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export planning brief',exact:true}).click();
  const download=await downloadPromise;
  const {readFile}=await import('node:fs/promises');
  const text=await readFile((await download.path())!,'utf8');
  expect(text).toContain('toggle two overlapping overlays independently');
  expect(text).toContain('Planned hours: 120');
});

test('Need scope links survive reload and focus the scope, parent revision and Capability', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Add Need',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Recover a dropped link');
  await page.getByLabel('Case',{exact:true}).selectOption('birch');
  await page.getByLabel('Milestone',{exact:true}).selectOption('birch2');
  await page.getByRole('group',{name:'Required revision scope items',exact:true}).getByRole('checkbox',{name:'Tern adapter r1 · Add Connection recovery',exact:true}).check();
  await page.getByRole('button',{name:'Save need',exact:true}).click();
  const needId=await page.locator('.recordIdentity').innerText();
  const scope=page.locator('[data-record="demo-scope-tern1-tern-reconnect"]');
  await expect(scope).toHaveClass(/related/);
  await expect(page.locator('.subchip')).toHaveCount(1);
  await expect(page.locator('[data-record="tern1"]')).toHaveClass(/related/);
  await scope.click();
  await expect(page.locator('.drawer h2')).toHaveText('Add Connection recovery');
  await expect(page.locator('[data-record="tern"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="tern1"]')).toHaveClass(/related/);
  await expect(page.locator('.needTile')).toHaveCount(1);
  await expect(page.locator(`[data-record="${needId}"]`)).toHaveClass(/related/);
  await expect(page.locator('[data-record="demo-scope-tern1-tern-handshake"]')).toHaveCount(0);
  await page.locator('[data-record="tern1"]').click();
  await expect(page.locator('.subchip')).toHaveCount(3);
  await expect(page.locator(`[data-record="${needId}"]`)).toHaveClass(/related/);
  await page.reload();
  await page.getByRole('textbox',{name:'Find any record'}).fill(needId);
  await page.locator('.results').getByRole('button',{name:'Recover a dropped link Need',exact:true}).click();
  await expect(scope).toHaveClass(/related/);
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await expect(page.getByRole('group',{name:'Required revision scope items',exact:true}).getByRole('checkbox',{name:'Tern adapter r1 · Add Connection recovery',exact:true})).toBeChecked();
  await expect(page.getByRole('group',{name:'Required revisions',exact:true}).getByRole('checkbox',{checked:true})).toHaveCount(0);
  await page.getByRole('group',{name:'Required revision scope items',exact:true}).getByRole('checkbox',{name:'Tern adapter r1 · Add Connection recovery',exact:true}).uncheck();
  await page.getByRole('button',{name:'Save need',exact:true}).click();
  await expect(page.locator('.subchip')).toHaveCount(0);
});

test('schedule alerts inspect the exact conflict and update after rescheduling', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  const alerts=page.getByText('Late revision deliveries',{exact:true});
  await page.getByLabel('Schedule alerts: 5',{exact:true}).click();
  await expect(alerts).toBeVisible();
  await page.getByRole('region',{name:'Schedule alerts',exact:true}).getByRole('button',{name:/Controller showcase · Map references r2/}).click();
  await expect(page.locator('.revchip')).toHaveCount(1);
  await expect(page.locator('[data-record="map2"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="need-cove1-overlay"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="cove1"]')).toHaveClass(/chosen/);
  await expect(page.locator('.caseFrame')).toHaveCount(1);
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Due date',{exact:true}).fill('2027-03-20');
  await page.getByRole('button',{name:'Save milestone',exact:true}).click();
  await expect(page.getByLabel('Schedule alerts: 4',{exact:true})).toBeVisible();
});

test('dark mode and automatic focus preferences persist, with alert highlighting when focus is off', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  const toggle=page.getByRole('button',{name:'Automatic focus',exact:true});
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-record="map2"]').click();
  await expect(page.locator('.capName')).toHaveCount(1);
  await toggle.click();
  await expect(page.locator('.capName')).toHaveCount(6);
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  const viewport=await page.locator('.react-flow__viewport').getAttribute('style');
  await page.locator('[data-record="tern1"]').click();
  await expect(page.locator('.capName')).toHaveCount(6);
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await expect(page.locator('.react-flow__viewport')).toHaveAttribute('style',viewport!);
  await page.getByLabel('Move to Product Increment',{exact:true}).selectOption('r6');
  await expect(page.locator('.capName')).toHaveCount(6);
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await expect(page.getByLabel('Schedule alerts: 6',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(page.getByLabel('Schedule alerts: 5',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Switch to dark mode',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await page.getByLabel('Schedule alerts: 5',{exact:true}).click();
  await page.getByRole('region',{name:'Schedule alerts',exact:true}).getByRole('button',{name:/Controller showcase · Map references r2/}).click();
  await expect(page.locator('.capName')).toHaveCount(6);
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await expect(page.locator('[data-record="map2"]')).toHaveClass(/related/);
  await expect(page.locator('[data-record="need-cove1-overlay"]')).toHaveClass(/related/);
  await page.getByRole('button',{name:'Clear focus',exact:true}).click();
  await page.getByRole('button',{name:'Switch to light mode',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await toggle.click();
  await page.locator('[data-record="map2"]').click();
  await expect(page.locator('.capName')).toHaveCount(1);
});

test('queues unclassified Capabilities and Cases, collapses queues and promotes reviewed records', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Capability queue',exact:true}).click();
  await page.getByRole('button',{name:'Add queued Capability',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Imported capability candidate');
  await expect(page.getByLabel('Placement',{exact:true})).toHaveValue('Queue');
  await page.getByRole('button',{name:'Save capability',exact:true}).click();
  await expect(page.locator('.queueCapName')).toContainText('Imported capability candidate');
  await page.getByRole('button',{name:'Toggle Capability queue',exact:true}).click();
  await expect(page.locator('.queueCapName')).toHaveCount(0);
  await page.getByRole('button',{name:'Toggle Capability queue',exact:true}).click();
  await expect(page.locator('.queueCapName')).toHaveCount(1);
  await page.getByRole('button',{name:'Move to roadmap',exact:true}).click();
  await page.getByLabel('Category',{exact:true}).selectOption('cat-core');
  await page.getByRole('button',{name:'Save capability',exact:true}).click();
  await expect(page.locator('.capName')).toContainText('Imported capability candidate');
  await page.getByRole('button',{name:'Move to queue',exact:true}).click();
  await expect(page.locator('.queueCapName')).toContainText('Imported capability candidate');
  await page.getByRole('button',{name:'Case queue',exact:true}).click();
  await page.getByRole('button',{name:'Add queued Case',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Imported Case for triage');
  await page.getByRole('button',{name:'Save case',exact:true}).click();
  await expect(page.locator('.caseTitle').filter({hasText:'Imported Case for triage'})).toHaveCount(1);
  await page.getByRole('button',{name:'Queue 2',exact:true}).click();
  await expect(page.locator('.caseTitle').filter({hasText:'Imported Case for triage'})).toHaveCount(0);
  await page.getByRole('button',{name:'Queue 2',exact:true}).click();
  await page.reload();
  await page.getByRole('button',{name:'Case queue',exact:true}).click();
  await page.locator('.caseTitle').filter({hasText:'Imported Case for triage'}).click();
  await page.getByRole('button',{name:'Move to roadmap',exact:true}).click();
  await page.getByLabel('Case group',{exact:true}).selectOption('Opportunity');
  await page.getByLabel('Owner',{exact:true}).fill('Product');
  await page.getByRole('button',{name:'Save case',exact:true}).click();
  await expect(page.getByRole('button',{name:'Queue 1',exact:true})).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Opportunities 2',exact:true})).toHaveCount(1);
});

test('scopes search, collapses the whole Need map, and inherits Case context for required ownership', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByLabel('Search record type',{exact:true}).selectOption('need');
  await page.getByRole('textbox',{name:'Find any record'}).fill('battery');
  await expect(page.locator('.results button')).not.toHaveCount(0);
  for(const label of await page.locator('.results button small').allTextContents()) expect(label).toBe('Need');
  await page.getByLabel('Search record type',{exact:true}).selectOption('case');
  await expect(page.locator('.results')).toContainText('No matching records');
  await page.getByLabel('Search record type',{exact:true}).selectOption('');
  await page.getByRole('textbox',{name:'Find any record'}).fill('');
  await page.getByRole('button',{name:'Need map',exact:true}).click();
  const toggle=page.getByRole('button',{name:'Toggle Need map',exact:true});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('.caseFrame')).toHaveCount(0);
  await expect(page.locator('.sectionTitle')).toHaveCount(0);
  await expect(page.locator('.capName')).not.toHaveCount(0);
  await page.getByRole('button',{name:'Case queue',exact:true}).click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('.caseFrame')).toHaveCount(6);
  await page.getByRole('textbox',{name:'Find any record'}).fill('Birch evaluation');
  await page.locator('.results button').click();
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Point of contact',{exact:true}).fill('Birch contact');
  await page.getByRole('button',{name:'Save case',exact:true}).click();
  await page.getByRole('button',{name:'Close details',exact:true}).click();
  await page.getByRole('button',{name:'Add Need',exact:true}).click();
  await page.getByLabel('Title',{exact:true}).fill('Required Case example');
  await expect(page.getByLabel('Case',{exact:true})).toHaveAttribute('required','');
  await page.getByRole('button',{name:'Save need',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Case',{exact:true}).selectOption('birch');
  await expect(page.getByRole('region',{name:'Inherited Case context'})).toContainText('Birch contact');
  await page.getByRole('button',{name:'Save need',exact:true}).click();
  await expect(page.locator('.drawer .caseContext')).toContainText('Birch contact');
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('toadmap.synthetic.v1')!));
  const n=state.items.find((r:any)=>r.title==='Required Case example');
  expect(n.data.case).toBe('birch');expect(n.data.poc).toBeUndefined();
});

test('extends the calendar by months, shifts Queue, and stops release guides above queued Cases', async ({page}) => {
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  await page.getByRole('button',{name:'Capability queue',exact:true}).click();
  const queue=page.locator('.react-flow__node[data-id="capability-queue-heading"]');
  const x=()=>queue.evaluate(el=>new DOMMatrixReadOnly((el as HTMLElement).style.transform).m41);
  const initialX=await x();
  const months=await page.locator('.month').count();
  const endLabel=await page.locator('.month').last().textContent();
  await page.getByRole('button',{name:'Extend roadmap by one month',exact:true}).click();
  await expect(page.locator('.month')).toHaveCount(months+1);
  expect(await x()).toBeGreaterThan(initialX);
  expect(await page.locator('.month').last().textContent()).not.toBe(endLabel);
  const nextX=await x();expect(nextX-initialX).toBeGreaterThanOrEqual(140);expect(nextX-initialX).toBeLessThanOrEqual(155);
  await page.getByRole('button',{name:'Extend roadmap by one month',exact:true}).click();
  await expect(page.locator('.month')).toHaveCount(months+2);
  const finalX=await x();
  await page.reload();await expect(page.locator('.month')).toHaveCount(months+2);expect(await x()).toBe(finalX);
  await page.getByRole('button',{name:'Case queue',exact:true}).click();
  await expect(page.getByText('Untracked · awaiting Product review',{exact:true})).toBeVisible();
  const verifyGuides=async()=>{
    const overlaps=await page.evaluate(()=>{
      const top=document.querySelector('.react-flow__node[data-id="toggle-Queue"]')!.getBoundingClientRect().top;
      return Array.from(document.querySelectorAll('.releaseGuide')).filter(el=>el.getBoundingClientRect().bottom>top).length;
    });expect(overlaps).toBe(0);
  };
  await verifyGuides();
  await page.getByRole('button',{name:'Queue 1',exact:true}).click();
  await expect(page.getByText('Untracked · awaiting Product review',{exact:true})).toHaveCount(0);
  await verifyGuides();
});

test('stakeholders submit a Case and multiple Needs, then add Needs to that queued Case',async({page})=>{
  await page.goto(pathToFileURL(resolve('dist/Toadmap-Demo.html')).href);
  expect((await page.locator('.navitem').allTextContents()).slice(0,2)).toEqual(['Roadmap','Intake']);
  await page.getByRole('button',{name:'Intake',exact:true}).click();
  await page.getByRole('button',{name:'Submit to queue',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Submitted to the queue'})).toHaveCount(0);
  await page.getByLabel('Case title',{exact:true}).fill('Stakeholder mission planning');
  await page.getByLabel('Stakeholder function',{exact:true}).selectOption('Mission engineering');
  await page.getByLabel('Case owner / submitter',{exact:true}).fill('Alex');
  await page.getByLabel('Point of contact',{exact:true}).fill('alex@example.test');
  await page.getByLabel('What problem or opportunity are you addressing?',{exact:true}).fill('Operators need a shared route picture.');
  await page.getByLabel('What outcome would make this successful?',{exact:true}).fill('Coordinate routes without re-entry.');
  await page.getByLabel('Need 1 statement',{exact:true}).fill('Share a route');
  await page.getByLabel('Need 1 context',{exact:true}).fill('Share a route with the whole team.');
  await page.getByLabel('Need 1 priority',{exact:true}).selectOption('Must');
  await page.getByRole('button',{name:'Add another Need',exact:true}).click();
  await page.getByLabel('Need 2 statement',{exact:true}).fill('See updates');
  await page.getByLabel('Need 2 context',{exact:true}).fill('Show the latest route.');
  await page.getByRole('button',{name:'Submit to queue',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Submitted to the queue'})).toBeVisible();
  await page.getByRole('button',{name:'View Case in queue',exact:true}).click();
  await expect(page.locator('.drawer h2')).toHaveText('Stakeholder mission planning');
  await expect(page.locator('.caseTitle').filter({hasText:'Stakeholder mission planning'})).toBeVisible();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('toadmap.synthetic.v1')!));const c=state.items.find((r:any)=>r.title==='Stakeholder mission planning');
  expect(c.data.placement).toBe('Queue');expect(c.data.stakeholderTeam).toBe('Mission engineering');
  const needs=state.items.filter((n:any)=>n.kind==='need'&&n.data.case===c.id);expect(needs).toHaveLength(2);expect(needs.every((n:any)=>n.data.status==='Candidate'&&n.data.disposition==='Proposed'&&!n.data.poc)).toBe(true);
  await page.reload();await page.getByRole('button',{name:'Intake',exact:true}).click();
  await page.getByLabel('Submission type',{exact:true}).selectOption('existing');
  await page.getByLabel('Queued Case',{exact:true}).selectOption(c.id);
  await expect(page.getByRole('region',{name:'Inherited Case context'})).toContainText('alex@example.test');
  await expect(page.getByLabel('Queued Case',{exact:true}).locator('option[value="birch"]')).toHaveCount(0);
  await page.getByLabel('Need 1 statement',{exact:true}).fill('Route history');await page.getByLabel('Need 1 context',{exact:true}).fill('Review prior routes.');
  await page.getByRole('button',{name:'Submit to queue',exact:true}).click();await expect(page.getByRole('heading',{name:'Submitted to the queue'})).toBeVisible();
  const final=await page.evaluate(()=>JSON.parse(localStorage.getItem('toadmap.synthetic.v1')!));expect(final.items.filter((n:any)=>n.kind==='need'&&n.data.case===c.id)).toHaveLength(3);expect(final.items.find((r:any)=>r.id===c.id)).toEqual(c);
  await expect(page.getByText('No automated source connections are active.',{exact:false})).toBeVisible();
});
