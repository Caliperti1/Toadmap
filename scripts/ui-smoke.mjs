// Exercise the built React application and the standalone storage path without a web server.
import { JSDOM } from 'jsdom';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
const html = await readFile('dist/Toadmap-Demo.html', 'utf8');
const errors = [];
function session(saved) {
  const dom = new JSDOM(html, {
    url: 'https://toadmap.test',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(w) {
      w.confirm = () => true;
      w.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
      w.DOMMatrixReadOnly = class {
        m22 = 1;
      };
      w.HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
      };
      Object.defineProperty(w.crypto, 'randomUUID', {
        value: () => webcrypto.randomUUID()
      });
      w.addEventListener('error', e => errors.push(e.message));
      if (saved) w.localStorage.setItem('toadmap.synthetic.v1', saved);
    }
  });
  return dom;
}
let dom = session(),
  w = dom.window,
  d = w.document;
const pause = () => new Promise(r => setTimeout(r, 35));
async function click(e) {
  assert.ok(e, 'Expected visible control');
  e.click();
  await pause();
}
const button = t => [...d.querySelectorAll('button')].find(x => x.textContent.trim() === t);
async function set(el, value) {
  assert.ok(el);
  const proto = Object.getPrototypeOf(el);
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new w.Event(el.tagName === 'SELECT' ? 'change' : 'input', {
    bubbles: true
  }));
  await pause();
}
const record = id => d.querySelector('[data-record="' + id + '"]');
async function waitForElement(find, label) {
  const deadline = Date.now() + 3000;
  while (!find() && Date.now() < deadline) await pause();
  assert.ok(find(), 'Expected ' + label + '. Browser errors: ' + errors.join(', '));
}
await waitForElement(() => record('tern1'), 'the seeded roadmap');
assert.equal(d.querySelector('h1').textContent, 'Product roadmap');
assert.ok(record('tern1'));
assert.ok(record('birch2'));
assert.equal(d.querySelectorAll('.paletteItem').length, 5);
assert.equal(d.querySelectorAll('.sectionTitle').length, 6);
await click(record('need-birch2-battery'));
assert.ok(record('need-birch2-history').classList.contains('related'));
assert.equal(d.querySelectorAll('.tracedFrame').length, 1);
await click(record('tern'));
await click(button('Add revision'));
assert.equal(d.querySelector('[aria-label="Capability"]').value, 'tern');
assert.equal(d.querySelector('[aria-label="Revision number"]').value, '2');
await set(d.querySelector('[aria-label="Estimate in team-weeks"]'), '0');
await click(button('Save capability revision'));
assert.equal(d.querySelector('.drawer h2').textContent, 'Tern adapter rev 2');
await click(button('Clear focus'));
await click(record('birch'));
await click(d.querySelector('.drawer .inspectorCreate button'));
await set(d.querySelector('dialog input[maxlength="180"]'),'Fixture review');
assert.equal(d.querySelector('[aria-label="Case"]').value, 'birch');
await click(button('Save need'));
assert.ok([...d.querySelectorAll('.needTile')].some(el=>el.textContent.includes('Fixture review')));
await click(button('Clear focus'));
await click(record('r5'));
const planning = () => d.querySelector('[aria-label="Product Increment planning"]').textContent;
assert.match(planning(), /Cove trial \/ Controller showcase/);
assert.match(planning(), /Birch evaluation \/ Tern acceptance/);
assert.match(planning(), /10 \/ 11/);
await click(record('tern1'));
assert.equal(d.querySelector('.drawer h2').textContent, 'Tern adapter rev 1');
await set(d.querySelector('[aria-label="Move to Product Increment"]'), 'r6');
assert.match(d.querySelector('[role=status]').textContent, /Tern acceptance/);
assert.equal(record('b1'), null);
await click(record('birch2'));
assert.match(d.querySelector('.drawer .infobox').textContent, /At risk/);
assert.match(d.querySelector('.drawer .infobox').textContent, /Tern adapter rev 1.*PI6.*2027-05-21.*2027-03-15/);
await click(button('Undo'));
assert.match(d.querySelector('.drawer .infobox').textContent, /Potentially feasible/);
await click(button('Records'));
await set(d.querySelector('[aria-label="Browse record type"]'), 'milestone');
await set([...d.querySelectorAll('.recordtype')].find(e => e.textContent.startsWith('Schedule')).querySelector('select'), 'At risk');
assert.equal(d.querySelectorAll('.record').length, 1);
assert.match(d.querySelector('.record').textContent, /Controller showcase/);
await click(button('Roadmap'));
await click(d.querySelector('[aria-label="Add Case"]'));
assert.equal(d.querySelector('dialog').open, true);
const control = t => [...d.querySelectorAll('dialog label')].find(x => x.childNodes[0]?.textContent === t)?.querySelector('input,select');
const options = [...control('Record type').options].map(o => o.value);
assert.equal(options.length, 14);
for (const type of options) {
  await set(control('Record type'), type);
  assert.ok(control('Title'));
  assert.ok(button('Save ' + control('Record type').selectedOptions[0].text.toLowerCase()));
}
await set(control('Record type'), 'case');
await set(control('Title'), 'New license test');
await set(control('Owner'), 'Sample Owner');
await set(control('Introduced on'), '2032-04-16');
await click(button('Save case'));
assert.equal(d.querySelector('.drawer h2').textContent, 'New license test');
await click(button('Edit'));
await set(control('Title'), 'Revised license');
await click(button('Save case'));
const stored = w.localStorage.getItem('toadmap.synthetic.v1');
assert.ok(stored.includes('Revised license'));
assert.equal(JSON.parse(stored).items.find(r => r.title === 'Revised license').data.introduced, '2032-04-16');
dom.window.close();
dom = session(stored);
w = dom.window;
d = w.document;
await waitForElement(() => record('tern1'), 'the reloaded roadmap');
await click(button('Records'));
assert.ok([...d.querySelectorAll('.record')].some(x => x.textContent.includes('Revised license')));
await click(button('Activity'));
assert.match(d.querySelector('.list').textContent, /Updated · Revised license/);
assert.deepEqual(errors, []);
dom.window.close();
console.log('PASS · Built React UI: canvas palette, downstream Case traces, contextual authoring, release drivers and capacity, filtered risk list, move and undo, calendar deadline explanation, 14 active authoring forms, create/edit, simulated reload and audit history.');
