// Package an Expo single-bundle web export as a local file with hash-based navigation.
const fs = require('node:fs'),
  path = require('node:path');
const dist = path.resolve(__dirname, '../dist');
const dest = process.argv[2] || 'Attendly.html';
const file = (url) => path.join(dist, decodeURIComponent(url));
const data = (url, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(file(url)).toString('base64');
let html = fs.readFileSync(file('index.html'), 'utf8');
html = html.replace('/favicon.ico', data('/favicon.ico', 'image/x-icon'));
const setup = [
  '<script>',
  'if(location.protocol==="file:"){',
  'window.previewLocation=()=>new URL(location.hash.slice(1)||"/","http://localhost");',
  'for(const name of ["pushState","replaceState"]){',
  'const original=history[name].bind(history);',
  'history[name]=function(state,title,path){',
  'if(path==null)return original(state,title);',
  'const url=new URL(path,previewLocation());',
  'return original(state,title,"#"+url.pathname+url.search+url.hash);',
  '};}}else window.previewLocation=()=>location;',
  '</script>',
].join('\n');
html = html.replace('<body>', '<body>' + setup);
html = html.replace(/<script src="([^"]+)" defer><\/script>/g, (_, url) => {
  let js = fs.readFileSync(file(url), 'utf8');
  js = js.replace(/(["'])(\/assets\/[^"'\n]+?\.(?:ttf|png|jpg|svg))\1/g, (str, q, asset) => {
    if (!fs.existsSync(file(asset))) return str;
    const mime = asset.endsWith('.ttf') ? 'font/ttf' : 'image/' + asset.split('.').pop();
    return JSON.stringify(data(asset, mime));
  });
  js = js.replace(/\bwindow\.location\.href(?!\s*=[^=])/g, 'window.previewLocation().href');
  js = js.replace(/<\/script/gi, '<\\/script');
  return '<script>' + js + '</script>';
});
fs.writeFileSync(dest, html);
console.log('Standalone preview saved to', dest);
