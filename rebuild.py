"""Rebuild the portable file from the editable static project."""
from pathlib import Path as P
from base64 import b64encode
import re,json
root=P(__file__).resolve().parent
web=root/'web'
assets=root/'assets'
def embed(p):return b64encode((assets/p).read_bytes()).decode()
h=(web/'index.html').read_text(encoding='utf-8')
css=(web/'styles.css').read_text(encoding='utf-8')
css=re.sub(r'url\(\.\./assets/([^)]+)\)',lambda m:'url(data:font/ttf;base64,'+embed(m[1])+')',css)
for f in ['dm-sans','fraunces']:css+='\n/* '+(assets/f/'OFL.txt').read_text(encoding='utf-8')+' */'
h=h.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>')
for f in ['Pip.png','Constellation.png']:h=h.replace('../assets/'+f,'data:image/png;base64,'+embed(f))
js=(web/'app.js').read_text(encoding='utf-8')
js=js[:js.index('async function loadModel(')]+(web/'portable.js').read_text(encoding='utf-8')+js[js.index('function panel('):]
code='window.mauqaBird="'+embed('Mauqa-Sparrow.glb')+'";window.mauqaSky="'+embed('Mauqa-Constellation.glb')+'";\n'
code+=';\n'.join((web/f).read_text(encoding='utf-8') for f in ('opportunities.js','viewers.js','pip.js'))+';\n'+js
h=h[:h.index('<script src="opportunities.js">')]+'<script>\n'+code+'\n</script>\n</body></html>'
(root/'index.html').write_text(h,encoding='utf-8')
