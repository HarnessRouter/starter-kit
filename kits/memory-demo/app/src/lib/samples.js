// The sample questions the box shows before anyone signs in: the same conversations and the same
// question text the live list carries (GET /public-memories/showcase). Each question is a real
// LongMemEval question (MIT licence); no answer is shown anywhere. Signed in, the box uses the
// live list only, so this one matters only signed out. When the live list changes, change this
// with it; the staging end-to-end check compares the two.
export const SAMPLES = [
  { title: 'Collecting postcards',
    question: 'How many new postcards have I added to my collection since I started collecting again?' },
  { title: 'Museum visits',
    question: 'How many months have passed since I last visited a museum with a friend?' },
  { title: 'Life with a cat',
    question: 'What is the name of my cat?' },
];

/** At most this many sample questions under the box: enough to start, never a wall. */
export const MAX_SAMPLES = 3;

/** Which live conversation a question picked or typed while signed out belongs to, once the live
 *  list is read: the one whose question is exactly the text in the box, else the one with the title
 *  that was picked, else the first. '' when the list is empty. */
export function resolvePick(entries, { draft = '', title = '' } = {}) {
  const list = Array.isArray(entries) ? entries : [];
  const text = String(draft || '').trim();
  const byQuestion = text ? list.find((e) => String(e?.question || '').trim() === text) : null;
  if (byQuestion) return byQuestion.id;
  const byTitle = title ? list.find((e) => e?.title === title) : null;
  if (byTitle) return byTitle.id;
  return list[0]?.id || '';
}
