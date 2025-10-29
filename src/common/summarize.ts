export const summarizeText = (text: string): string => {
  const trimmed = text.slice(0, 280).replace(/\s+/g, " ");
  return `${trimmed}...`;
};

export const extractTopics = (text: string): string[] => {
  const keywords = ["budgeting","spending","debt","income","relationships"];
  const matches = keywords.filter(k => text.toLowerCase().includes(k));
  return matches.length ? matches : [];
};


