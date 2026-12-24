import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, devices } from 'playwright';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium', args:['--no-sandbox']});
const host = 'http://kit-angular.test';
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/assets/previews.css"><style>
* { box-sizing:border-box; } body{margin:0;font:1rem/1.5 system-ui;background:var(--background);color:var(--ink)} main { width:min(calc(100% - 32px),700px);padding:16px;margin:auto } .specimen {display:grid;place-items:center;min-height:320px} [data-frame] {width:min(100%,32rem)}
</style><main><div class="specimen" id="preview"></div></main><script type="module">
import * as catalog from "/assets/previews.js"; window.catalog = catalog;
</script>`;
const files = {'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
let count=0;
try {
  for (const [label, opts] of [['desktop',{viewport:{width:1440,height:900}}], ['Pixel 7', {...devices['Pixel 7']} ]]) {
    const context=await browser.newContext({...opts,reducedMotion:'reduce'});
    await context.route('**/*',async r=>{
      const path=new URL(r.request().url()).pathname;
      if(path==='/' || path==='/components/') return r.fulfill({body:html, contentType:'text/html'});
      if(path==='/favicon.ico') return r.fulfill({status:204});
      const data=await readFile(resolve(process.env.ANGULAR_CATALOG_TARGET ?? 'dist-catalog/angular-kit', '.'+path)).catch(()=>undefined);
      if(!data) return r.fulfill({status:404});
      await r.fulfill({body:data,contentType:files[extname(path)]});
    });
    const page=await context.newPage(), errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('console', m=> {if(m.type()==='error')errors.push(m.text());});
    await page.goto(host);
    const names=await page.evaluate(()=>window.catalog.supported);
    assert.equal(names.length,116);
    const mount=async name=>{
      const result = await page.evaluate(async name=>{
        window.cleanup?.();
        const target=document.getElementById('preview');
        window.cleanup=await window.catalog.mountPreview(target,name);
        return {stamp:target.getAttribute('data-native-preview'),html:target.innerHTML.length,src:window.catalog.usage(name)};
      },name);
      assert.equal(result.stamp,'angular',name);
      assert.ok(result.html>65,name+' did not render');
      assert.ok(result.src.includes('@adsq/solid-kit/angular'),name+' missing usage');
      assert.deepEqual(errors,[],label+' '+name);
    };
    for(const name of names) { await mount(name); count++; }
    await mount('Tabs');
    await page.getByRole('tab',{name:'Activity'}).click();
    await page.waitForFunction(()=>[...document.querySelectorAll('[role=tab]')].find(el=>el.textContent?.trim()==='Activity')?.getAttribute('aria-selected')==='true');
    await mount('Dialog');
    await page.getByRole('button',{name:'Open preview'}).click();
    await page.getByRole('dialog',{name:'Workspace'}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Workspace'}).waitFor({state:'hidden'});
    await mount('RankedTable');
    let body=page.locator('tbody');
    assert.deepEqual(await body.locator('tr th').allTextContents(),['Atlas','Beacon','Cedar']);
    await page.evaluate(()=>{window.initialRow=document.querySelector('tbody > tr')});
    await page.evaluate(()=>window.cleanup.reverseRankingForTest());
    await page.waitForFunction(()=>document.querySelector('tbody > tr:first-of-type th')?.textContent?.trim()==='Cedar');
    await body.getByText('Cedar').waitFor();
    assert.deepEqual(await body.locator('tr th').allTextContents(),['Cedar','Beacon','Atlas']);
    assert.ok(await page.evaluate(()=>window.initialRow===document.querySelector('tbody > tr:last-of-type')));
    await mount('Checkbox');
    await page.getByRole('checkbox',{name:'Email updates'}).check();
    assert.ok(await page.getByRole('checkbox',{name:'Email updates'}).isChecked());
    await mount('Notifications');
    await page.getByRole('button',{name:'Notifications'}).click();
    await page.getByText('Ready to review.',{exact:true}).waitFor();
    await mount('Command');
    await page.getByRole('combobox',{name:'Actions'}).fill('view');
    await page.getByRole('option',{name:'View activity'}).waitFor();
    await page.getByRole('combobox',{name:'Actions'}).press('Enter');
    await page.locator('output').getByText('View activity',{exact:true}).waitFor();
    await mount('Questionnaire');
    await page.getByRole('textbox',{name:'Workspace name'}).fill('My workspace');
    await page.getByRole('button',{name:'Done'}).click();
    await page.locator('output').getByText('My workspace',{exact:true}).waitFor();
    await mount('ChatInput');
    await page.getByRole('textbox').fill('hello');
    await page.getByRole('button',{name:'Send'}).click();
    await page.getByText('Local message: hello',{exact:true}).waitFor();
    assert.equal(await page.getByRole('textbox').inputValue(), '');
    await mount('VirtualList');
    const vp=page.getByRole('region',{name:'Items'});
    assert.ok(await vp.locator('li:not([aria-hidden])').count()<80);
    await vp.evaluate(el=>{el.scrollTop=el.scrollHeight});
    await page.getByText('Item 80',{exact:true}).waitFor();
    await mount('CodeField');
    await page.getByRole('textbox',{name:'Verification code'}).fill('123456');
    assert.equal(await page.getByRole('textbox',{name:'Verification code'}).inputValue(),'123456');
    assert.deepEqual(errors,[],label);
    console.log(label+': '+names.length+' previews; tabs, dialog, keyed DOM identity, checkbox, chat send, virtual scrolling and code input passed');
    await context.close();
  }
} finally { await browser.close(); }
console.log(count+' native Angular preview render checks passed');
