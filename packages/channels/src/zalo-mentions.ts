/** Gắn thẻ (@tên) thành viên nhóm Zalo khi gửi tin qua API / Inbox — hàm thuần, không gọi mạng. */
export interface ZaloMember { uid: string; name: string }

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();

export interface TagPlan {
  text: string;
  mentions: ZaloMember[];
  /** Không thấy ai khớp. */
  missing: string[];
  /** Khớp nhiều người: gọi lại bằng đúng tên đầy đủ hoặc uid. */
  ambiguous: Array<{ name: string; matches: string[] }>;
}

/**
 * Tìm người cần gắn thẻ trong nhóm: theo uid, theo đúng tên, rồi theo một phần tên (chỉ khi khớp đúng một người).
 * Trong `text` đã có "@tên" thì gắn vào đúng chỗ đó; chưa có thì thêm "@tên" ở đầu tin.
 */
export function planZaloTags(text: string, wanted: string[], members: ZaloMember[]): TagPlan {
  const out: TagPlan = { text, mentions: [], missing: [], ambiguous: [] };
  const front: string[] = [];
  for (const raw of wanted) {
    const w = raw.replace(/^@/, "").trim();
    if (!w) continue;
    const f = fold(w);
    let hit = members.filter((m) => m.uid === w);
    if (!hit.length) hit = members.filter((m) => fold(m.name) === f);
    if (!hit.length) hit = members.filter((m) => fold(m.name).includes(f));
    if (!hit.length) { out.missing.push(w); continue; }
    if (hit.length > 1) { out.ambiguous.push({ name: w, matches: hit.map((m) => m.name) }); continue; }
    const m = hit[0]!;
    if (out.mentions.some((x) => x.uid === m.uid)) continue;
    out.mentions.push(m);
    if (out.text.includes(`@${m.name}`)) continue;
    if (out.text.includes(`@${w}`)) out.text = out.text.replace(`@${w}`, `@${m.name}`);
    else front.push(`@${m.name}`);
  }
  if (front.length) out.text = `${front.join(" ")} ${out.text}`.trim();
  return out;
}

/** Vị trí từng thẻ trong một đoạn tin; mỗi người lấy lần xuất hiện đầu, thẻ chồng lên nhau thì bỏ thẻ sau. */
export function zaloMentionsIn(chunk: string, mentions: ZaloMember[]): Array<{ pos: number; uid: string; len: number }> {
  const out: Array<{ pos: number; uid: string; len: number }> = [];
  for (const m of [...mentions].sort((a, b) => b.name.length - a.name.length)) {
    const tag = `@${m.name}`;
    let pos = chunk.indexOf(tag);
    while (pos >= 0 && out.some((x) => pos < x.pos + x.len && x.pos < pos + tag.length)) pos = chunk.indexOf(tag, pos + 1);
    if (pos >= 0) out.push({ pos, uid: m.uid, len: tag.length });
  }
  return out.sort((a, b) => a.pos - b.pos);
}
