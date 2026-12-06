// Stage 1: the WhatsApp intake bot. One conversation per phone number.
// greeting → language → practice area → area questions → "we will call you back" + new lead.
// The client can ask for a person at any step.
import { message } from './util.js';

const HUMAN = ['נציג', 'מענה אנושי', 'human', 'agent', 'оператор', 'ወኪል', 'موظف', '0'];

export function botService(ctx) {
  const { office, repo } = ctx;
  const O = office.id;
  const langs = office.languages;
  const areas = office.practice_areas;
  const t = (key, lang) => message(office, key, lang);
  const menu = items => items.map((x, i) => `${i + 1}. ${x.label}`).join('\n');
  // Main case types first, then the additional ones under their own heading (spec, stage 1).
  const areaMenu = lang => areas.map((x, i) => `${i > 0 && x.tier === 'more' && areas[i - 1].tier !== 'more' ? t('more_areas', lang) + '\n' : ''}${i + 1}. ${x.label}`).join('\n');
  const pick = (items, text) => {
    const n = parseInt(String(text).trim(), 10);
    if (n >= 1 && n <= items.length) return items[n - 1];
    return items.find(x => x.label === String(text).trim()) || null;
  };

  async function reply(phone, text) {
    await ctx.connectors.messaging.send({ officeId: O, to: phone, text });
    return text;
  }

  async function handle(phone, text, { name = null } = {}) {
    let s = repo.find(O, 'bot_session', x => x.phone === phone && !x.done);
    if (!s) s = repo.insert(O, 'bot_session', { phone, step: 'greeting', lang: 'he', area: null, answers: {}, q: 0, transcript: [], done: false });
    if (name) s.whatsapp_name = name;
    s.transcript.push({ from: 'client', text });
    const out = [];
    const finish = async human => {
      out.push(await reply(phone, t('will_call_back', s.lang)));
      s.done = true;
      const lead = ctx.leads.createFromBot({ phone, language: s.lang, areaId: s.area, answers: s.answers, human, transcript: s.transcript, whatsappName: s.whatsapp_name || null });
      s.lead_id = lead.id;
    };

    if (s.step !== 'greeting' && HUMAN.includes(String(text).trim().toLowerCase())) {
      await finish(true);
    } else if (s.step === 'greeting') {
      out.push(await reply(phone, `${t('greeting', 'he')}\n\n${t('choose_language', 'he')}\n${menu(langs)}\n\n${t('signature', 'he')}`));
      s.step = 'language';
    } else if (s.step === 'language') {
      const l = pick(langs, text);
      if (!l) out.push(await reply(phone, t('invalid_choice', s.lang)));
      else { s.lang = l.id; s.step = 'area'; out.push(await reply(phone, `${t('choose_area', s.lang)}\n${areaMenu(s.lang)}`)); }
    } else if (s.step === 'area') {
      const a = pick(areas, text);
      if (!a) out.push(await reply(phone, t('invalid_choice', s.lang)));
      else { s.area = a.id; s.step = 'questions'; s.q = 0; out.push(await reply(phone, a.questions[0])); }
    } else if (s.step === 'questions') {
      const a = areas.find(x => x.id === s.area);
      s.answers[a.questions[s.q]] = text;
      s.q += 1;
      if (s.q < a.questions.length) out.push(await reply(phone, a.questions[s.q]));
      else await finish(false);
    }
    out.forEach(x => s.transcript.push({ from: 'bot', text: x }));
    repo.update(O, 'bot_session', s.id, s);
    return { replies: out, done: s.done, leadId: s.lead_id || null };
  }

  return { handle };
}
