// Variables used by Scriptable.
// icon-color: deep-purple; icon-glyph: heart;
// Meanwhile, the widget. Keep this script to yourself: the key below shows who has played today.
const BASE = '__BASE__', KEY = '__KEY__';

const fm = FileManager.local();
const dir = fm.joinPath(fm.cacheDirectory(), 'meanwhile');
if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
const last = fm.joinPath(dir, 'last.png');

// the backdrops are kept on the phone, so each one is only downloaded once
async function backdrop(version, name) {
  const f = fm.joinPath(dir, version + '-' + name);
  if (fm.fileExists(f)) return fm.readImage(f);
  const r = new Request(BASE + '/w/' + name);
  r.timeoutInterval = 15;
  const d = await r.load();
  if (r.response.statusCode !== 200) throw new Error('backdrop');
  fm.write(f, d);
  return Image.fromData(d);
}

async function draw() {
  const r = new Request(BASE + '/w/' + KEY + '.json');
  r.timeoutInterval = 15;
  const text = await r.loadString();
  if (r.response.statusCode === 404) return { gone: true };
  if (r.response.statusCode !== 200) throw new Error('server');
  const p = JSON.parse(text), c = new DrawContext();
  c.size = new Size(p.w, p.h);
  c.respectScreenScale = false;
  c.opaque = true;
  for (const n of p.pics) c.drawImageInRect(await backdrop(p.v, n), new Rect(0, 0, p.w, p.h));
  for (const t of p.text) {
    c.setFont(t.w === 'bold' ? Font.boldSystemFont(t.size) : Font.semiboldSystemFont(t.size));
    c.setTextColor(new Color(t.c));
    if (t.a === 'center') {
      c.setTextAlignedCenter();
      c.drawTextInRect(t.s, new Rect(t.x, t.y, t.wide, t.size * 1.4));
    } else c.drawText(t.s, new Point(t.x, t.y));
  }
  const image = c.getImage();
  fm.writeImage(last, image);
  return { image, every: p.every };
}

function say(w, s) {
  w.backgroundColor = new Color('#5a1238');
  const t = w.addText(s);
  t.textColor = new Color('#ffe9e6');
  t.font = Font.mediumSystemFont(14);
}

const w = new ListWidget();
let every = 15;
if (config.runsInWidget && config.widgetFamily !== 'medium') say(w, 'Meanwhile needs the medium size.');
else {
  let d = null;
  // without a connection, the last picture stays
  try { d = await draw(); } catch (e) { if (fm.fileExists(last)) d = { image: fm.readImage(last) }; }
  if (d && d.gone) say(w, 'Your link has changed. Copy the script again from Meanwhile, in Settings.');
  else if (d) { w.backgroundImage = d.image; w.addSpacer(); every = d.every || every; }
  else say(w, 'Meanwhile cannot be reached. It will try again soon.');
}
w.url = BASE + '/';
w.refreshAfterDate = new Date(Date.now() + every * 60000);
Script.setWidget(w);
if (!config.runsInWidget) await w.presentMedium();
Script.complete();
