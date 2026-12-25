import { closeSheet, h, setBody, sheet, toast } from './ui.js';

// 主催者用の画面。URL の末尾に ?admin を付けると自分のIDが見られる。
// 実際に BAN できるかどうかはサーバー側のルールが決めるので、この画面を開けるだけでは何もできない。
export function adminSheet(net) {
  if (!net.admin) {
    const id = h('input', { type: 'text', readOnly: true, value: net.uid, id: 'myid' });
    sheet({ title: '主催者の登録' },
      h('p', {}, h('label', { htmlFor: 'myid' }, 'あなたのID')), id,
      h('button', { class: 'btn', onclick: () => navigator.clipboard?.writeText(net.uid).then(() => toast({ title: 'コピーしました' })) }, 'IDをコピー'),
      h('p', {}, 'Firebase コンソールで、次の2か所に登録してください。'),
      h('p', { class: 'hint' }, 'Realtime Database の「データ」: admins の下に、キー=このID、値=true'),
      h('p', { class: 'hint' }, 'Firestore の「データ」: コレクション admins に、ドキュメントID=このID(中身は何でもよい)'),
      h('p', { class: 'hint' }, 'IDはこのブラウザ専用です。閲覧データを消すと変わります。'));
    return;
  }
  const box = sheet({ title: '主催者メニュー' }, h('p', {}, '読みこんでいます…'));
  const act = (f, done) => async (e) => {
    e.currentTarget.disabled = true;
    try {
      await f();
      toast({ title: done });
    } catch (err) {
      console.error(err);
      toast({ title: 'できませんでした', text: 'Realtime Database と Firestore の両方に、管理者として登録されているか確かめてください。', ms: 6000 });
    }
    draw();
  };
  const confirm = (uid, name) => setBody(box,
    h('p', {}, `「${name}」をBANします。すぐに退出になり、飾ったカードもはずれます。あとから解除できますが、カードは戻りません。`),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: act(() => net.ban(uid, name), 'BANしました') }, 'BANする'), h('button', { class: 'btn sub', onclick: () => draw() }, 'やめる')));
  const draw = async () => {
    let d;
    try {
      d = await net.adminData();
    } catch (e) {
      console.error(e);
      setBody(box, h('p', {}, '読みこめませんでした。通信を確かめてください。'));
      return;
    }
    const line = (name, note, ...b) => h('div', { class: 'person' }, h('div', {}, h('b', {}, name), h('span', {}, note)), ...b);
    const here = [...net.others.values()];
    const seen = new Set(here.map((p) => p.uid));
    const count = (uid) => (d.flags[uid] ? `NGワード ${d.flags[uid].n}回` : 'NGワードなし');
    const gone = Object.entries(d.flags).filter(([u]) => !seen.has(u) && !d.bans[u] && u !== net.uid);
    const ban = (uid, name) => h('button', { class: 'btn small', onclick: () => confirm(uid, name) }, 'BAN');
    setBody(box,
      h('h3', {}, 'いま市場にいる人'), here.length ? here.map((p) => line(p.name, count(p.uid), ban(p.uid, p.name))) : h('p', { class: 'hint' }, 'ほかの人はいません。'),
      gone.length > 0 && h('h3', {}, 'NGワードで止められた人'), gone.map(([u, f]) => line(String(f.name), `${count(u)}・退出ずみ`, ban(u, String(f.name)))),
      h('h3', {}, 'BANした人'), Object.keys(d.bans).length ? Object.entries(d.bans).map(([u, b]) => line(String(b.name), new Date(b.at).toLocaleDateString('ja-JP'), h('button', { class: 'btn sub small', onclick: act(() => net.unban(u), '解除しました') }, '解除'))) : h('p', { class: 'hint' }, 'いません。'),
      h('p', { class: 'hint' }, 'カードを1枚だけ消すときは、ツリーでそのカードをタップして「はずす」を押します。'),
      h('button', { class: 'btn sub', onclick: closeSheet }, 'とじる'));
  };
  draw();
}
