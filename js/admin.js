import { lang, t } from './i18n.js';
import { closeSheet, h, setBody, sheet, toast } from './ui.js';

// 主催者用の画面。URL の末尾に ?admin を付けると自分のIDが見られる。
// 実際に BAN できるかどうかはサーバー側のルールが決めるので、この画面を開けるだけでは何もできない。
export function adminSheet(net) {
  if (!net.admin) {
    const id = h('input', { type: 'text', readOnly: true, value: net.uid, id: 'myid' });
    sheet({ title: t('adReg') },
      h('p', {}, h('label', { htmlFor: 'myid' }, t('adId'))), id,
      h('button', { class: 'btn', onclick: () => navigator.clipboard?.writeText(net.uid).then(() => toast({ title: t('adCopied') })) }, t('adCopy')),
      h('p', {}, t('adWhere')),
      h('p', { class: 'hint' }, t('adRt')),
      h('p', { class: 'hint' }, t('adFs')),
      h('p', { class: 'hint' }, t('adIdNote')));
    return;
  }
  const box = sheet({ title: t('adminMenu') }, h('p', {}, t('adLoading')));
  const act = (f, done) => async (e) => {
    e.currentTarget.disabled = true;
    try {
      await f();
      toast({ title: done });
    } catch (err) {
      console.error(err);
      toast({ title: t('adFail'), text: t('adFailText'), ms: 6000 });
    }
    draw();
  };
  const confirm = (uid, name) => setBody(box,
    h('p', {}, t('adBanAsk', name)),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: act(() => net.ban(uid, name), t('adBanned')) }, t('adBanDo')), h('button', { class: 'btn sub', onclick: () => draw() }, t('cancel'))));
  const draw = async () => {
    let d;
    try {
      d = await net.adminData();
    } catch (e) {
      console.error(e);
      setBody(box, h('p', {}, t('adLoadFail')));
      return;
    }
    const line = (name, note, ...b) => h('div', { class: 'person' }, h('div', {}, h('b', {}, name), h('span', {}, note)), ...b);
    const here = [...net.others.values()];
    const seen = new Set(here.map((p) => p.uid));
    const count = (uid) => (d.flags[uid] ? t('adNg', d.flags[uid].n) : t('adNoNg'));
    const gone = Object.entries(d.flags).filter(([u]) => !seen.has(u) && !d.bans[u] && u !== net.uid);
    const ban = (uid, name) => h('button', { class: 'btn small', onclick: () => confirm(uid, name) }, t('adBanDo'));
    setBody(box,
      h('h3', {}, t('adHere')), here.length ? here.map((p) => line(p.name, count(p.uid), ban(p.uid, p.name))) : h('p', { class: 'hint' }, t('adNobody')),
      gone.length > 0 && h('h3', {}, t('adStopped')), gone.map(([u, f]) => line(String(f.name), `${count(u)} · ${t('adLeft')}`, ban(u, String(f.name)))),
      h('h3', {}, t('adBans')), Object.keys(d.bans).length ? Object.entries(d.bans).map(([u, b]) => line(String(b.name), new Date(b.at).toLocaleDateString(lang), h('button', { class: 'btn sub small', onclick: act(() => net.unban(u), t('adUnbanned')) }, t('adUnban')))) : h('p', { class: 'hint' }, t('adNone')),
      h('p', { class: 'hint' }, t('adCardTip')),
      h('button', { class: 'btn sub', onclick: closeSheet }, t('close')));
  };
  draw();
}
