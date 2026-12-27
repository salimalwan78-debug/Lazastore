import http.server,threading,os
os.chdir("assets")
s=http.server.HTTPServer(("127.0.0.1",8765),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':384,'height':790})
 t.on('pageerror',lambda e:print('ERROR',e))
 t.goto('http://127.0.0.1:8765/index.html')
 t.click('.close')
 for w,h in [(384,848),(848,384),(1024,768)]:
  t.set_viewport_size({"width":w,"height":h})
  assert t.evaluate("""()=>{document.documentElement.style.cssText="--top:34px;--left:40px;--bottom:12px";const box=s=>document.querySelector(s).getBoundingClientRect();return box("nav").width===innerWidth && box("header").width===innerWidth && box("header button").top>=34 && box("nav button:last-child").left>=40 && document.documentElement.scrollWidth===innerWidth}""")
 t.set_viewport_size({"width":384,"height":848})
 t.screenshot(path='/tmp/home.png')
 t.click('article')
 t.click('.thumb:nth-child(2)')
 t.click('.heart' if t.locator('.heart').count() else '.f0')
 t.screenshot(path='/tmp/item.png')
 t.evaluate('backPage()')
 t.click('nav button:nth-child(2)')
 t.fill('input','كيلي')
 assert t.locator('article').count()==2
 t.click('nav button:nth-child(4)')
 t.get_by_text('المفضلة').click()
 assert t.locator('article').count()==1
 t.click('nav button:nth-child(3)')
 assert t.locator('article').count()==1
 t.click('nav button:nth-child(4)')
 t.get_by_text('سياسة الخصوصية').click()
 assert t.get_by_text('خصوصية Lazastore').is_visible()
 t.reload()
 assert t.evaluate('localStorage.fav')=='[0]'
 print('PASS')
