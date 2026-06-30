const LOWERCASE_WORDS = new Set([
  "de", "da", "do", "dos", "das", "e", "em", "na", "no", "nas", "nos", "a", "o", "as", "os",
]);

const HEADER_MARKERS = ["cliente/assuntos", "tempo", "tarefa"];
const DEFAULT_HEADER = ["Cliente/assuntos", "tempo", "tarefa"];
const COMPACT_LINE_REGEX = /^(.+?)\s*-(\d{1,2}:\d{2})\s*-?\s*#(\d+)\s*$/i;

const inputEl = document.getElementById("input");
const outputEl = document.getElementById("output");
const formatBtn = document.getElementById("format-btn");
const clearBtn = document.getElementById("clear-btn");
const copyBtn = document.getElementById("copy-btn");
const statusEl = document.getElementById("status");

function setStatus(message, type = "info") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function capitalizeWord(word) {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function toTitleCasePt(text) {
  const words = text.trim().split(/\s+/);
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && LOWERCASE_WORDS.has(lower)) {
        return lower;
      }
      return capitalizeWord(word);
    })
    .join(" ");
}

function formatClienteAssuntos(value) {
  const trimmed = value.trim();
  const separatorIndex = trimmed.indexOf(" - ");

  if (separatorIndex === -1) {
    return toTitleCasePt(trimmed);
  }

  const cliente = trimmed.slice(0, separatorIndex);
  const descricao = trimmed.slice(separatorIndex + 3);
  return `${toTitleCasePt(cliente)} - ${toTitleCasePt(descricao)}`;
}

function normalizeClienteAssuntos(raw) {
  let text = raw.trim();

  if (!text.includes(" - ") && text.includes("-")) {
    const firstHyphen = text.indexOf("-");
    text = `${text.slice(0, firstHyphen)} - ${text.slice(firstHyphen + 1)}`;
  }

  return formatClienteAssuntos(text);
}

function formatTempo(value) {
  const [hours, minutes] = value.split(":");
  return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}`;
}

function parseCompactLine(line) {
  const match = line.trim().match(COMPACT_LINE_REGEX);

  if (!match) {
    throw new Error(
      `Formato inválido: "${line.trim()}". Use: cliente-assunto-3:00#12314 ou cliente-assunto -3:00 -#12314`
    );
  }

  const [, clienteAssuntos, tempo, tarefaId] = match;

  return {
    clienteAssuntos: normalizeClienteAssuntos(clienteAssuntos),
    tempo: formatTempo(tempo),
    tarefa: `#${tarefaId}`,
  };
}

function isCompactLine(line) {
  return COMPACT_LINE_REGEX.test(line.trim());
}

function isHeaderLine(line) {
  const normalized = line.toLowerCase();
  return HEADER_MARKERS.every((marker) => normalized.includes(marker));
}

function parseLine(line) {
  const columns = line.split("\t").map((col) => col.trim());

  if (columns.length < 3) {
    throw new Error(`Linha inválida (esperadas 3 colunas): "${line.trim()}"`);
  }

  const [clienteAssuntos, tempo, tarefa, ...rest] = columns;

  if (rest.length > 0) {
    throw new Error(`Linha com colunas extras: "${line.trim()}"`);
  }

  return {
    clienteAssuntos: formatClienteAssuntos(clienteAssuntos),
    tempo,
    tarefa,
  };
}

function rowsToTsv(rows) {
  return rows.map((row) => row.join("\t")).join("\n");
}

function buildHtmlTable(rows) {
  const [header, ...dataRows] = rows;
  const headerCells = header.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("");
  const bodyRows = dataRows
    .map((row) => {
      const cells = row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInput(input) {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+$/, ""))
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    throw new Error("Nenhum dado para formatar.");
  }

  const allCompact = lines.every(isCompactLine);

  if (allCompact) {
    const dataRows = lines.map((line) => {
      const row = parseCompactLine(line);
      return [row.clienteAssuntos, row.tempo, row.tarefa];
    });

    return [DEFAULT_HEADER, ...dataRows];
  }

  let startIndex = 0;
  let includeHeader = false;

  if (isHeaderLine(lines[0])) {
    includeHeader = true;
    startIndex = 1;
  }

  const dataLines = lines.slice(startIndex);

  if (dataLines.length === 0) {
    throw new Error("Nenhuma linha de dados encontrada.");
  }

  const formattedRows = dataLines.map((line) => {
    const row = parseLine(line);
    return [row.clienteAssuntos, row.tempo, row.tarefa];
  });

  return includeHeader ? [DEFAULT_HEADER, ...formattedRows] : formattedRows;
}

let formattedRows = [];

function handleFormat() {
  const input = inputEl.value;

  if (!input.trim()) {
    outputEl.value = "";
    formattedRows = [];
    setStatus("Cole os dados antes de formatar.", "error");
    return;
  }

  try {
    formattedRows = formatInput(input);
    outputEl.value = rowsToTsv(formattedRows);
    setStatus("Formatação concluída. Clique em Copiar resultado.", "success");
  } catch (error) {
    outputEl.value = "";
    formattedRows = [];
    setStatus(error.message, "error");
  }
}

function handleClear() {
  inputEl.value = "";
  outputEl.value = "";
  formattedRows = [];
  setStatus("");
}

async function copyTable(rows) {
  const tsv = rowsToTsv(rows);
  const html = buildHtmlTable(rows);

  if (navigator.clipboard && window.ClipboardItem) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob([tsv], { type: "text/plain" }),
        "text/html": new Blob([html], { type: "text/html" }),
      }),
    ]);
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(tsv);
    return;
  }

  outputEl.removeAttribute("readonly");
  outputEl.select();
  document.execCommand("copy");
  outputEl.setAttribute("readonly", "");
  window.getSelection().removeAllRanges();
}

async function handleCopy() {
  if (formattedRows.length === 0) {
    setStatus("Nada para copiar. Formate os dados primeiro.", "error");
    return;
  }

  try {
    await copyTable(formattedRows);
    setStatus("Copiado! Cole no Teams para ver a tabela formatada.", "success");
  } catch {
    setStatus("Não foi possível copiar. Selecione o texto manualmente.", "error");
  }
}

formatBtn.addEventListener("click", handleFormat);
clearBtn.addEventListener("click", handleClear);
copyBtn.addEventListener("click", handleCopy);

inputEl.addEventListener("paste", () => {
  setTimeout(handleFormat, 0);
});
