// Variables used by Scriptable.
// icon-color: deep-purple; icon-glyph: heart;
// Meanwhile, the widgets. Keep this script to yourself: the key below opens what your widgets show.
const BASE = '__BASE__', KEY = '__KEY__';

// Meanwhile describes the picture and this script only draws it, so new widgets do not need a new script.
// In Edit Widget, "Parameter" is the name of the widget to show. Empty: your two skies.
const NAME = String(args.widgetParameter || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20);
const SIZE = (config.runsInWidget && config.widgetFamily) || 'medium';

const fm = FileManager.local();
const dir = fm.joinPath(fm.cacheDirectory(), 'meanwhile');
if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
const last = fm.joinPath(dir, 'last-' + (NAME || 'sky') + '-' + SIZE + '.png');

// pictures are kept on the phone, so each one is only downloaded once
async function picture(version, name) {
  const f = fm.joinPath(dir, version + '-' + name.replace(/\//g, '_'));
  if (fm.fileExists(f)) return fm.readImage(f);
  const r = new Request(BASE + '/w/' + name);
  r.timeoutInterval = 15;
  const d = await r.load();
  if (r.response.statusCode !== 200) throw new Error('picture');
  fm.write(f, d);
  return Image.fromData(d);
}

async function draw() {
  const r = new Request(BASE + '/w/' + KEY + '.json?v=2&name=' + NAME + '&size=' + SIZE);
  r.timeoutInterval = 15;
  const text = await r.loadString();
  if (r.response.statusCode === 404) return { say: 'Your link has changed. Copy the script again from Meanwhile, in Settings.' };
  if (r.response.statusCode !== 200) throw new Error('server');
  const p = JSON.parse(text);
  if (p.say) return p;
  const c = new DrawContext();
  c.size = new Size(p.w, p.h);
  c.respectScreenScale = false;
  c.opaque = true;
  for (const o of p.draw) {
    const box = new Rect(o.x, o.y, o.w, o.h);
    if (o.pic) c.drawImageInRect(await picture(p.version, o.pic), box);
    else if (o.fill) {
      const shape = new Path();
      shape.addRoundedRect(box, o.round || 0, o.round || 0);
      c.addPath(shape);
      c.setFillColor(new Color(o.fill));
      c.fillPath();
    } else {
      c.setFont(o.bold ? Font.boldSystemFont(o.size) : Font.semiboldSystemFont(o.size));
      c.setTextColor(new Color(o.color));
      if (o.align === 'right') c.setTextAlignedRight();
      else if (o.align === 'center') c.setTextAlignedCenter();
      else c.setTextAlignedLeft();
      c.drawTextInRect(o.text, box);
    }
  }
  const image = c.getImage();
  fm.writeImage(last, image);
  return { image, every: p.every, open: p.open };
}

const w = new ListWidget();
let d = null;
// without a connection, the last picture stays
try { d = await draw(); } catch (e) { if (fm.fileExists(last)) d = { image: fm.readImage(last) }; }
if (d && d.image) { w.backgroundImage = d.image; w.addSpacer(); }
else {
  w.backgroundColor = new Color('#5a1238');
  const t = w.addText((d && d.say) || 'Meanwhile cannot be reached. It will try again soon.');
  t.textColor = new Color('#ffe9e6');
  t.font = Font.mediumSystemFont(14);
}
w.url = BASE + '/' + ((d && d.open) || '');
w.refreshAfterDate = new Date(Date.now() + ((d && d.every) || 15) * 60000);
Script.setWidget(w);
if (!config.runsInWidget) await w.presentMedium();
Script.complete();
