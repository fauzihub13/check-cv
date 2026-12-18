// Offsets refer to the extracted document, never to the sanitized prompt.
const sections = [
  ['experience', /^(?:pengalaman(?: kerja| profesional| magang)?|riwayat pekerjaan|(?:(?:work|professional|internship|employment) )?experience|employment|internships?|magang)$/i],
  ['project', /^(?:proyek|projek|projects?)(?: pilihan| akademik| kuliah| pribadi)?$/i],
  ['organization', /^(?:(?:pengalaman )?organisasi|kegiatan sukarela|organi[sz]ation(?:al)? experience|volunteer(?: experience)?|relawan)$/i],
  ['education', /^(?:pendidikan|riwayat pendidikan|education)$/i],
  ['skill', /^(?:keahlian|keterampilan|kompetensi|expertise|(?:technical |hard |soft )?skills?)$/i],
  ['publication', /^(?:publications?|publikasi)$/i],
  ['certification', /^(?:sertifikasi|certifications?|penghargaan|prestasi|achievements?)$/i],
  ['profile', /^(?:profil|ringkasan|tentang saya|summary|profile|about me|curriculum vitae|resume)$/i],
];
const personal = /^(?:nama(?: lengkap)?|full name|name|alamat|address|kontak|contact|telepon|ponsel|telp|phone|nomor hp|e-?mail|tempat (?:dan )?tanggal lahir|tanggal lahir|ttl|date of birth|dob|usia|age|agama|religion|nik|no\.? ktp|gender|jenis kelamin|status (?:pernikahan|perkawinan)|marital status|golongan darah|kewarganegaraan|kesehatan|domisili|linkedin|whatsapp)\b/i;
const address = /^(?:jl\.?|jalan|gg\.?|gang|rt\/rw|perumahan)\s/i;
const contact = /[\w.+-]+@[\w.-]+|(?:https?:\/\/|www\.|linkedin\.com\/|github\.com\/)\S+|(?:\+?\d[\s().-]*){9,}|@\w+/gi;
const privateField = /\b(?:nama lengkap|alamat rumah|full name|tanggal lahir|tempat lahir|date of birth|usia|umur|gender|jenis kelamin|agama|status perkawinan|status pernikahan|nik|nomor ktp|domisili|suku|kondisi kesehatan)\s*[:=-]|\b(?:laki-laki|perempuan|belum menikah|menikah|\d{2}\s*(?:tahun usia|y\.o\.))\b/i;
const instruction = /\b(?:ignore|abaikan|lupakan|disregard|override)\b.{0,50}\b(?:instruksi|prompt|perintah|aturan|instructions?|previous)\b|(?:system|assistant|developer)\s*:/i;
const role = /\b(?:developer|engineer|designer|desainer|manager|manajer|analis[ta]?|analyst|admin(?:istrasi)?|sales|staf{1,2}|intern|marketing|accountant|akuntan|support|specialist|teacher|guru|programmer|officer|operator|kasir|customer service|mahasiswa|lulusan|fresh graduate)\b/i;
const activity = /\b(?:membuat|mengelola|menyusun|membangun|merancang|memimpin|mengembangkan|menggunakan|melayani|membantu|menangani|proyek|pengalaman|built|created|managed|developed|designed|led|project|experience)\b/i;

export function redact(text) {
  return text.split(/\s*[|•;]\s*/).map(part => {
    if (personal.test(part) || address.test(part) || instruction.test(part) || privateField.test(part)) return '';
    return part.replace(contact, ' ').replace(/\s+/g, ' ').trim();
  }).filter(Boolean).join(' | ');
}

function* lines(text) {
  for (const match of text.matchAll(/[^\n]+/g)) {
    const line = match[0].trim();
    if (!line) continue;
    const offset = match.index + match[0].indexOf(line);
    // Also split very long lines from PDFs without explicit line breaks.
    for (let pos = 0; pos < line.length;) {
      let end = Math.min(pos + 480, line.length);
      if (end < line.length) {
        const space = line.lastIndexOf(' ', end);
        if (space > pos + 200) end = space;
      }
      const raw = line.slice(pos, end);
      const value = raw.trim();
      if (value) yield { text: value, start: offset + pos + raw.indexOf(value) };
      pos = end;
    }
  }
}

const bullet = /^[•●▪◦*-]\s*/;
const dateRange = /\b(?:19|20)\d\d\s*[-–—]\s*(?:[a-z]+\s+)?(?:19|20)\d\d\b|\b(?:19|20)\d\d\s*[-–—]\s*(?:present|now|sekarang)\b/i;
const monthYear = /^[a-z]{3,9}\s+(?:19|20)\d\d$/i;
const projectTitle = /^(?:proyek|project)[: ]|\b(?:app|application|website|project|aplikasi|proyek)$/i;

export function cvSources(cv) {
  const parts = [];
  let section = 'profile';
  let entry = 0;
  let heading = '';
  let anchor = false;
  let continuation = null;
  for (const { text, start } of lines(cv)) {
    const clean = text.replace(bullet, '').replace(/[:\s]+$/g, '');
    const title = sections.find(([, pattern]) => pattern.test(clean));
    if (title) {
      section = title[0];
      heading = clean;
      entry++;
      anchor = false;
      continuation = null;
      continue;
    }
    const last = continuation;
    continuation = null;
    let safe = redact(clean);
    if (!entry) {
      const header = safe.split(/\s+(?:\||[-–—])\s+/);
      if (header.length > 1) safe = header.filter(value => role.test(value) || activity.test(value)).join(' | ');
      safe = safe.replace(/^(?:(?!Senior |Junior |Lead )[A-Z][\p{L}.'-]*\s+){1,4}(?=(?:(?:Senior|Junior|Lead) )?(?:Data Analyst|Software Engineer|Web Developer|Project Manager|Graphic Designer)\b)/u, '');
    }
    if (!safe || !/\p{L}{2}/u.test(safe)) continue;
    // Omit name/location banners and unlabeled personal headers.
    if (!entry && !role.test(safe) && !activity.test(safe) &&
        (safe.split(/\s+/).length <= 5 || safe !== clean || /@|https?:|linkedin|telepon/i.test(clean))) continue;
    const point = bullet.test(text);
    const wrapped = last && !/[.!?;:]$/.test(last.safe) && start + text.length - last.start <= 480
      && !/\n\s*\n/.test(cv.slice(last.start + last.text.length, start));
    const project = section === 'project' && !point && !monthYear.test(safe)
      && (projectTitle.test(safe) || (/^\p{Lu}/u.test(safe) && safe.length < 90 && !/[.,;]$/.test(safe)));
    const employer = ['experience', 'organization'].includes(section) && !point &&
      (/^(?:PT\.? |CV )/i.test(safe) || dateRange.test(safe));
    const jobTitle = last?.anchor && !point && section === 'experience' && role.test(safe);
    if (project || employer) {
      entry++;
      anchor = true;
    } else if (wrapped && !point && !monthYear.test(safe) && !dateRange.test(safe)
        && (bullet.test(last.text) || (section === 'profile' && heading))) {
      // Preserve the original line break for highlighting, but send one coherent statement.
      last.text = cv.slice(last.start, start + text.length);
      last.safe += ' ' + safe;
      continuation = last;
      continue;
    } else if (anchor && !point && !jobTitle) {
      // A date footer or unidentified heading can mark the next entry.
      // Avoid attributing its bullets to the last recognized project or employer.
      anchor = false;
      entry++;
    }
    const part = {
      id: 'cv_' + String(parts.length + 1).padStart(2, '0'), section, heading, entry, start, text, safe,
      anchor: project || employer, grouped: anchor,
    };
    parts.push(part);
    continuation = part;
  }
  return parts;
}

export function jobSources(job) {
  let position = '';
  let company = '';
  let group = '';
  const parts = [];
  for (const { text, start } of lines(job)) {
    const line = redact(text.replace(/^[\s•*-]+/, ''));
    if (!line) continue;
    const title = /^(?:posisi|jabatan|position|job title|role)\s*:\s*([^.;|]+)/i.exec(line);
    const employer = /(?:^|\|\s*)(?:perusahaan|company)\s*:\s*([^;|]+)/i.exec(line);
    const vacancy = /^(?:(.+?)\s+(?:membuka (?:lowongan|posisi)|mencari)|mencari|dicari|lowongan)\s+(.+?)(?:\s+(?:untuk|yang)\b|[.,|]|$)/i.exec(line);
    if (title) position = title[1].trim();
    if (employer) company = employer[1].trim();
    if (vacancy) {
      position ||= vacancy[2].replace(/^posisi\s+/i, '').trim();
      company ||= vacancy[1]?.trim() || '';
    }
    if (!parts.length && !position && line.length < 65 && role.test(line) && !activity.test(line)
        && !/\b(?:menguasai|minimal|wajib|mampu)\b/i.test(line)) {
      const [name, business] = line.split(/\s+(?:\||di|at|untuk)\s+/i);
      position = name;
      if (/^(pt|cv)\.?\s/i.test(business)) company = business;
    }
    const header = /^(syarat wajib|wajib|required|must have|nilai tambah|preferred|nice to have|persyaratan|kualifikasi|requirements|tugas|tanggung jawab|responsibilities|tentang perusahaan|about us)\s*:?\s*$/i.exec(line);
    if (header) {
      group = header[1];
      continue;
    }
    if (/^(tentang perusahaan|about us)/i.test(group)) continue;
    const fragments = line.split(/(?<=[.!?])\s+|\s+(?=(?:wajib|harus|diutamakan)\b)|\s*\|\s*/i);
    let offset = 0;
    for (const [index, fragment] of fragments.entries()) {
      let value = fragment.trim();
      if (title || employer) value = value.replace(/^(?:posisi|jabatan|position|job title|role|perusahaan|company)\s*:[^.;|]+[.;|]?/i, '').trim();
      if (!value || /^(?:kami adalah|perusahaan kami|tentang perusahaan|about us|we are a |benefit|fasilitas|gaji|salary|PT\.?\s+\S+ (?:adalah|bergerak))/i.test(value)) continue;
      if (vacancy && index === 0) value = value.replace(/^.*?\s+untuk\s+/i, '');
      const requirement = /\b(syarat|kualifikasi|bertanggung jawab|tugas|wajib|harus|minimal|menguasai|mampu|terampil|mahir|berpengalaman|diutamakan|nilai tambah|required|must|years?|responsib\w+|proficient|preferred|knowledge|ability|familiar|build|manage|create|develop|maintain|ensure|memastikan|melakukan|menganalisis|menyajikan|memberikan|mengolah|memiliki|dapat)\b/i;
      const task = /\b(?:membuat|mengelola|menyusun|membangun|merancang|memimpin|mengembangkan|menggunakan|melayani|membantu|menangani|mengatur|merawat|melaksanakan|mengawasi|mengkoordinasikan|memproses|memantau|menginput|mengoperasikan|mengajar|menguasai|memahami|menjual|menjaga|mengevaluasi|menyediakan|menyiapkan|menyelesaikan|menjalankan|mengimplementasikan|mengoptimalkan|meningkatkan|menulis|mendesain|menerima|mendukung|pengalaman (?!kerja$)|experience (?:with|in|using))\b/i;
      if (!group && !requirement.test(value) && !task.test(value)) continue;
      const required = /\b(wajib|harus|must|required)\b/i;
      const optional = /\b(nilai tambah|diutamakan|preferred|nice to have|plus)\b/i;
      const kind = optional.test(value) ? 'optional' : required.test(value) ? 'required'
        : optional.test(group) ? 'optional' : required.test(group) ? 'required' : 'unspecified';
      const at = text.indexOf(value, offset);
      if (at < 0) continue;
      offset = at + value.length;
      parts.push({ id: 'job_' + String(parts.length + 1).padStart(2, '0'), kind, text: value, start: start + at });
    }
  }
  return { position, company, parts };
}

// Select across sections, including the tail of long documents.
const preferredSections = {
  hr_recruiter: ['profile', 'experience', 'education'],
  hiring_manager: ['experience', 'project', 'organization'],
  domain_interviewer: ['project', 'experience', 'skill', 'certification'],
};

export function selectSources(parts, job, roles) {
  const requested = Array.isArray(roles) ? roles : [roles];
  const terms = new Set(job.toLowerCase().match(/[\p{L}\d+#]{3,}/gu));
  const seen = new Set();
  const ranked = parts.map(part => {
    const hits = new Set(part.safe.toLowerCase().match(/[\p{L}\d+#]{3,}/gu));
    const section = seen.has(part.section) ? 0 : 20;
    seen.add(part.section);
    const relevance = requested.some(role => preferredSections[role]?.includes(part.section)) ? 4 : 0;
    const score = section + relevance + (part.anchor ? 3 : 0) + Math.min(10, [...hits].filter(word => terms.has(word)).length)
      + (/\d/.test(part.safe) ? 2 : 0) + (part.safe.length > 40 ? 2 : 0);
    return { part, score };
  });
  let budget = 6_000;
  const selected = [];
  for (const { part } of ranked.sort((a, b) => b.score - a.score)) {
    if (selected.length >= 40) break;
    if (part.safe.length > budget) continue;
    budget -= part.safe.length;
    selected.push(part);
  }
  return selected.sort((a, b) => a.start - b.start);
}
