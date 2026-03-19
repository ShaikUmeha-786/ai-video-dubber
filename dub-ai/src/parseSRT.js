export function parseSRT(data) {
  const blocks = data.split(/\r?\n\r?\n/);

  return blocks.map(block => {
    const lines = block.split("\n").map(l => l.trim());

    if (lines.length < 3) return null;

    const timeLine = lines[1];
    const text = lines.slice(2).join(" ");

    const [start, end] = timeLine.split(" --> ");

    return {
      start: toSeconds(start),
      end: toSeconds(end),
      text
    };
  }).filter(Boolean);
}

function toSeconds(time) {
  const [h, m, s] = time.split(":");
  const [sec] = s.split(",");

  return (
    parseInt(h) * 3600 +
    parseInt(m) * 60 +
    parseFloat(sec)
  );
}