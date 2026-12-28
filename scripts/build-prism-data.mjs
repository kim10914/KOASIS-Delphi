// 정서 좌표 CSV(307배치)와 정서 설명 DOCX(001-297)에서 앱용 프리즘 데이터를 생성한다. (#89)
// 사용법:
//   node scripts/build-prism-data.mjs <좌표CSV> <정서설명DOCX>
// 생성 파일:
//   src/constants/prismEmotions.json    (297개 고유 정서 설명 — 내부 검토 근거·영문 후보 제외)
//   src/constants/prismPlacements.json  (307개 8x8 배치 및 연속 좌표)
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { inflateRawSync } from "node:zlib";

const quadrantByKorean = {
  빨강: "highEnergyNegative",
  노랑: "highEnergyPositive",
  파랑: "lowEnergyNegative",
  초록: "lowEnergyPositive",
};

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error(
    "사용법: node scripts/build-prism-data.mjs <좌표CSV> <정서설명DOCX>",
  );
  process.exit(1);
}
const [csvPath, docxPath] = args.map((value) => resolve(value));

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// 외부 패키지 없이 ZIP(DOCX) 내부의 지정 엔트리를 읽는다.
function readZipEntry(buffer, targetName) {
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("유효한 ZIP(DOCX) 파일이 아닙니다.");
  }
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  let pos = cdOffset;
  while (pos < cdOffset + cdSize) {
    if (buffer.readUInt32LE(pos) !== 0x02014b50) {
      break;
    }
    const method = buffer.readUInt16LE(pos + 10);
    const compressedSize = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localHeaderOffset = buffer.readUInt32LE(pos + 42);
    const name = buffer.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    if (name === targetName) {
      const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) {
        return compressed.toString("utf8");
      }
      if (method === 8) {
        return inflateRawSync(compressed).toString("utf8");
      }
      throw new Error(`지원하지 않는 ZIP 압축 방식: ${method}`);
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`DOCX 내부에서 ${targetName} 을 찾지 못했습니다.`);
}

function decodeXmlEntities(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function extractDocxParagraphs(docxBuffer) {
  const xml = readZipEntry(docxBuffer, "word/document.xml");
  const paragraphs = [];
  const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  const tRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
  let pMatch;
  while ((pMatch = pRegex.exec(xml)) !== null) {
    const inner = pMatch[1];
    let text = "";
    let tMatch;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      text += decodeXmlEntities(tMatch[1]);
    }
    const trimmed = text.trim();
    if (trimmed) {
      paragraphs.push(trimmed);
    }
  }
  return paragraphs;
}

function isInternalMetaLine(line) {
  return (
    line.includes("영문 대응어 후보") ||
    line.startsWith("연구팀 근거") ||
    line.startsWith("근거:") ||
    line.startsWith("좌표·어휘 근거:")
  );
}

// 1) 좌표 CSV 파싱 (307행)
const csvRows = parseCsv(readFileSync(csvPath, "utf8").replace(/^\uFEFF/, ""));
const headers = csvRows[0].map((h) => h.trim());
const idx = Object.fromEntries(headers.map((h, i) => [h, i]));

const placements = csvRows
  .slice(1)
  .filter((row) => row.length >= headers.length && row[idx.placement_id]?.trim())
  .map((row) => {
    const quadrantKo = row[idx.quadrant].trim();
    const quadrant = quadrantByKorean[quadrantKo];
    if (!quadrant) {
      throw new Error(`알 수 없는 사분면: ${quadrantKo}`);
    }
    return {
      placementId: row[idx.placement_id].trim(),
      emotionId: row[idx.emotion_id].trim().padStart(3, "0"),
      label: row[idx.display_label_ko].trim(),
      quadrant,
      x: Number(row[idx.valence_x_norm]),
      y: Number(row[idx.energy_y_norm]),
      gridX: Number(row[idx.grid_x_0to7]),
      gridY: Number(row[idx.grid_y_0to7]),
    };
  });

const quadrantsByEmotionId = new Map();
const csvLabelById = new Map();
for (const p of placements) {
  if (!quadrantsByEmotionId.has(p.emotionId)) {
    quadrantsByEmotionId.set(p.emotionId, new Set());
  }
  quadrantsByEmotionId.get(p.emotionId).add(p.quadrant);
  csvLabelById.set(p.emotionId, p.label);
}

// 2) 정서 설명 DOCX 파싱 (297개)
const paragraphs = extractDocxParagraphs(readFileSync(docxPath));
const rawEntries = [];
let current = null;
for (const line of paragraphs) {
  const headerMatch = /^(\d+)번\s+(.+)$/.exec(line);
  if (headerMatch) {
    if (current) {
      rawEntries.push(current);
    }
    current = {
      id: headerMatch[1].padStart(3, "0"),
      label: headerMatch[2].trim(),
      lines: [],
    };
  } else if (current) {
    current.lines.push(line);
  }
}
if (current) {
  rawEntries.push(current);
}

const sectionMap = [
  { key: "summary", prefixes: ["어떤 마음인가요?", "지금 당신은 "] },
  {
    key: "signals",
    prefixes: ["몸과 마음의 신호", "몸과 마음에 나타날 수 있는 신호"],
  },
  {
    key: "situations",
    prefixes: ["어떤 상황일 수 있나요?", "나의 마음을 이해해요"],
  },
  { key: "question", prefixes: ["내 마음에 질문", "내 마음에 질문해요"] },
  {
    key: "action",
    prefixes: ["지금 해볼 행동", "지금 해볼 수 있는 작은 행동"],
  },
  { key: "similar", prefixes: ["비슷한 정서 더 알아보기"] },
];

function matchSection(line) {
  for (const sec of sectionMap) {
    for (const prefix of sec.prefixes) {
      if (line === prefix) {
        return { key: sec.key, inlineText: "" };
      }
      if (prefix === "지금 당신은 " && line.startsWith(prefix)) {
        return { key: sec.key, inlineText: "" };
      }
      if (
        prefix === "어떤 상황일 수 있나요?" &&
        line.startsWith(`${prefix} `)
      ) {
        return { key: sec.key, inlineText: line.slice(prefix.length).trim() };
      }
    }
  }
  return null;
}

const emotions = rawEntries.map((entry) => {
  let rootWords = [];
  const sections = {
    summary: [],
    signals: [],
    situations: [],
    question: [],
    action: [],
    similar: [],
  };
  let activeKey = null;

  for (const line of entry.lines) {
    if (isInternalMetaLine(line)) {
      activeKey = null;
      continue;
    }
    if (line.startsWith("프리즘 위치:")) {
      const rootMatch = /원어:\s*([^·]+)/.exec(line);
      if (rootMatch) {
        rootWords = rootMatch[1]
          .split("/")
          .map((item) => item.trim())
          .filter(Boolean);
      }
      activeKey = null;
      continue;
    }
    const matched = matchSection(line);
    if (matched) {
      activeKey = matched.key;
      if (matched.inlineText) {
        sections[activeKey].push(matched.inlineText);
      }
      continue;
    }
    if (activeKey) {
      sections[activeKey].push(line);
    }
  }

  const label = csvLabelById.get(entry.id) ?? entry.label;
  const quadrants = Array.from(quadrantsByEmotionId.get(entry.id) ?? []);

  return {
    id: entry.id,
    label,
    rootWords,
    quadrants,
    summary: sections.summary.join("\n"),
    signals: sections.signals.join("\n"),
    situations: sections.situations.join("\n"),
    question: sections.question.join("\n"),
    action: sections.action.join("\n"),
    similar: sections.similar.join("\n"),
  };
});

emotions.sort((a, b) => Number(a.id) - Number(b.id));

const emotionsOut = resolve("src/constants/prismEmotions.json");
const placementsOut = resolve("src/constants/prismPlacements.json");

writeFileSync(emotionsOut, `${JSON.stringify(emotions, null, 2)}\n`, "utf8");
writeFileSync(
  placementsOut,
  `${JSON.stringify(placements, null, 2)}\n`,
  "utf8",
);

console.log(`생성 완료: ${emotionsOut} (${emotions.length}개 정서)`);
console.log(`생성 완료: ${placementsOut} (${placements.length}개 배치)`);
