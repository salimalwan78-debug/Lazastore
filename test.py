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
 t.reload()
 assert t.evaluate('localStorage.fav')=='[0]'
 print('PASS')
