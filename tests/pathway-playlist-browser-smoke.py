from pathlib import Path
import json, re, asyncio
from playwright.async_api import async_playwright

ROOT=Path(__file__).resolve().parent.parent
JS=ROOT/'js'
MODULES=['i18n.js','question-types.mjs','core.js','playlist-ui.js']

def module_wrap(name):
    raw=(JS/name).read_text()
    def rewrite(match):
        members=re.sub(r'\b(\w+)\s+as\s+(\w+)',r'\1: \2',match.group(1))
        return f"const {{{members}}}=window.__testModules[{json.dumps(match.group(2).split('/')[-1])}];"
    raw=re.sub(r'^import \{([^}]+)\} from [\'\"]([^\'\"]+)[\'\"];',rewrite,raw,flags=re.M)
    exports=re.findall(r'^export (?:const|function|async function|class|let)\s+(\w+)',raw,re.M)
    raw=re.sub(r'^export ','',raw,flags=re.M)
    return f'''window.__testModules[{json.dumps(name)}]=(()=>{{
      const location=window.__testLocation;
      const localStorage=window.__testStorage;
      const sessionStorage=window.__testSession;
      const history=window.__testHistory;
      {raw}
      return {{{','.join(exports)}}};
    }})();'''

def bundle(entry):
    raw=(JS/entry).read_text()
    def rewrite(match):
        members=re.sub(r'\b(\w+)\s+as\s+(\w+)',r'\1: \2',match.group(1))
        return f"const {{{members}}}=window.__testModules[{json.dumps(match.group(2).split('/')[-1])}];"
    raw=re.sub(r'^import \{([^}]+)\} from [\'\"]([^\'\"]+)[\'\"];',rewrite,raw,flags=re.M)
    assert not re.search(r'^import ',raw,re.M),entry
    raw=re.sub(r'^export ','',raw,flags=re.M)
    return '\n'.join(module_wrap(name) for name in MODULES)+f'''
      window.__testReady=(async()=>{{
        const location=window.__testLocation;
        const localStorage=window.__testStorage;
        const sessionStorage=window.__testSession;
        const history=window.__testHistory;
        {raw}
      }})();
    '''

def prepare(page):
    html=(ROOT/page).read_text()
    html=re.sub(r'<script type="module"[^>]*></script>','',html)
    for cssfile in ['css/style.css','css/pathways.css','css/motion.css']:
        css=(ROOT/cssfile).read_text()
        css=re.sub(r'@import\s+url\([^;]+;\s*','',css)
        html=html.replace(f'<link rel="stylesheet" href="{cssfile}">',f'<style>{css}</style>')
    return html

async def setup(page,pathname,entry,query=''):
    await page.set_content(prepare(pathname),wait_until='load')
    init=f'''(()=>{{
      function storage(dict){{return {{
        get length(){{return Object.keys(dict).length}},
        key(i){{return Object.keys(dict)[i]||null}},
        getItem(k){{return Object.prototype.hasOwnProperty.call(dict,k)?dict[k]:null}},
        setItem(k,v){{dict[k]=String(v)}},removeItem(k){{delete dict[k]}},
        clear(){{for(const k in dict)delete dict[k]}}
      }}}}
      window.__testStorage=storage({{}});window.__testSession=storage({{}});
      window.__testLocation={{search:{json.dumps(query)},hash:'',pathname:{json.dumps('/'+pathname)},href:{json.dumps('https://langkah.test/'+pathname+query)}}};
      window.__testHistory={{replaceState(){{}},pushState(){{}}}};window.__testModules={{}};
      window.fetch=async path=>{{const data=window.__allData[path];return {{ok:data!==undefined,status:data===undefined?404:200,async json(){{return data}}}}}};
    }})()'''
    await page.evaluate(init)
    data={f.relative_to(ROOT).as_posix():json.loads(f.read_text()) for f in (ROOT/'data').rglob('*.json') if 'schemas' not in f.parts}
    await page.evaluate('(data)=>window.__allData=data',data)
    await page.add_script_tag(content=bundle(entry))
    await page.evaluate('window.__testReady')

async def main():
    results=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
        page=await browser.new_page(viewport={'width':1440,'height':1000})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        await setup(page,'grammar.html','pathway.js')
        albums=page.locator('#pathway-resources > .playlist-album')
        assert await albums.count()==3
        assert await albums.evaluate_all('(els)=>els.every(el=>!el.open)')
        await page.locator('#beginner > summary').click()
        assert not await page.locator('#beginner-materi').evaluate('(el)=>el.open')
        assert not await page.locator('#beginner-latihan').evaluate('(el)=>el.open')
        await page.locator('#beginner-materi > summary').click()
        await page.locator('#beginner-latihan > summary').click()
        assert await page.locator('#beginner-materi').evaluate('(el)=>el.open')
        assert await page.locator('#beginner-latihan').evaluate('(el)=>el.open')
        assert await page.locator('#beginner-materi .playlist-track').count()>0
        assert await page.locator('#beginner-latihan .playlist-track').count()>0
        assert await page.locator('#beginner-materi .playlist-play').count()==await page.locator('#beginner-materi .playlist-track').count()
        await page.locator('[data-lang="en"]').click()
        assert await page.locator('#beginner-materi').evaluate('(el)=>el.open')
        assert await page.locator('#beginner-latihan').evaluate('(el)=>el.open')
        assert 'Lessons' in await page.locator('#beginner-materi > summary').inner_text()
        await page.locator('[data-lang="id"]').click()
        results.append('Grammar: 3 collapsed level albums; Materi and Latihan independently expandable; play rows and language-state preservation verified.')

        await setup(page,'school.html','pathway.js')
        await page.locator('#grade-9 > summary').click()
        assert not await page.locator('#grade-9-materi').evaluate('(el)=>el.open')
        assert not await page.locator('#grade-9-latihan').evaluate('(el)=>el.open')
        await page.locator('#grade-9-materi > summary').click()
        await page.locator('#grade-9-latihan > summary').click()
        assert await page.locator('#grade-9-materi').evaluate('(el)=>el.open')
        assert await page.locator('#grade-9-latihan').evaluate('(el)=>el.open')
        results.append('Materi Sekolah: grade albums contain independent Materi and Latihan accordions.')

        await setup(page,'utbk.html','pathway.js')
        await page.locator('#utbk-lessons').wait_for()
        assert await page.locator('#utbk').count()==0
        assert not await page.locator('#utbk-lessons').evaluate('(el)=>el.open')
        assert not await page.locator('#utbk-practice').evaluate('(el)=>el.open')
        assert not await page.locator('#utbk-mocks').evaluate('(el)=>el.open')
        await page.locator('#utbk-lessons > summary').click()
        assert await page.locator('#utbk-lessons').evaluate('(el)=>el.open')
        assert not await page.locator('#utbk-practice').evaluate('(el)=>el.open')
        results.append('UTBK: direct collapsed Materi, Latihan and Simulasi sublists without outer album wrapper.')

        await setup(page,'sas.html','pathway.js')
        await page.locator('#grade-9 > summary').click()
        assert await page.locator('#grade-9-semester-1').count()==1
        assert await page.locator('#grade-9-semester-2').count()==1
        assert not await page.locator('#grade-9-semester-1').evaluate('(el)=>el.open')
        assert not await page.locator('#grade-9-semester-2').evaluate('(el)=>el.open')
        results.append('SAS: grade albums contain collapsed semester sublists.')

        await setup(page,'tka.html','tka.js')
        await page.locator('#tka-modules .playlist-module-group').first.wait_for(state='attached')
        await page.locator('#tka-modules > summary').click()
        group=page.locator('#tka-modules .playlist-module-group').first
        await group.locator('> summary').click()
        children=group.locator('.playlist-sublist')
        assert await children.count()==2
        assert not await children.nth(0).evaluate('(el)=>el.open')
        assert not await children.nth(1).evaluate('(el)=>el.open')
        await children.nth(0).locator('> summary').click()
        await children.nth(1).locator('> summary').click()
        assert await children.nth(0).evaluate('(el)=>el.open')
        assert await children.nth(1).evaluate('(el)=>el.open')
        assert await group.locator('.playlist-track').count()>0
        results.append('TKA: directory and skill albums nest independent Materi/Latihan sublists with play rows.')

        await setup(page,'text-based.html','text-based.js')
        skills=page.locator('#resources > .playlist-album')
        assert await skills.count()==6
        assert await skills.evaluate_all('(els)=>els.every(el=>!el.open)')
        await skills.first.locator('> summary').click()
        assert await skills.first.locator('.playlist-track').count()>0
        results.append('Soal Berbasis Teks: six collapsed skill albums with play-button rows.')

        await setup(page,'grammar.html','pathway.js')
        await page.set_viewport_size({'width':390,'height':844})
        await page.locator('#beginner > summary').click()
        await page.locator('#beginner-materi > summary').click()
        overflow=await page.evaluate('Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth')
        assert overflow==0,overflow
        assert await page.locator('#beginner-materi .playlist-play').first.is_visible()
        results.append('Mobile 390px: no horizontal overflow; nested playlist and play controls visible.')
        assert not errors,errors
        await browser.close()
    for result in results: print('PASS',result)

if __name__=='__main__':
    asyncio.run(main())
