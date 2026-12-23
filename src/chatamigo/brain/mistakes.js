export function mistakeFingerprint({ learnerForm = "", preferredForm = "", category = "", register = "" } = {}) {
  return [learnerForm, preferredForm, category, register]
    .map((value) => String(value).trim().toLocaleLowerCase())
    .join("|");
}

export function upsertMistake(previous, input = {}, { now = new Date(), fsrsCardId = null, dueAt = null } = {}) {
  const learnerForm = String(input.learnerForm || "").trim();
  const preferredForm = String(input.preferredForm || "").trim();
  if (!learnerForm || !preferredForm) throw new Error("A mistake needs learnerForm and preferredForm");
  const example = String(input.example || learnerForm).trim();
  const examples = [...(previous?.examples || [])];
  if (example && !examples.includes(example)) examples.push(example);
  return {
    id: previous?.id || `mistake:${mistakeFingerprint({ ...input, learnerForm, preferredForm })}`,
    fingerprint: mistakeFingerprint({ ...input, learnerForm, preferredForm }),
    learnerForm,
    preferredForm,
    category: String(input.category || "precision"),
    register: String(input.register || "neutral"),
    explanation: String(input.explanation || ""),
    count: (Number(previous?.count) || 0) + 1,
    examples: examples.slice(-5),
    fsrsCardId: fsrsCardId || previous?.fsrsCardId || null,
    dueAt: dueAt || previous?.dueAt || now.toISOString(),
    firstSeenAt: previous?.firstSeenAt || now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
