import fallbackData from '@/data/github-contributions.json';

export interface ContributionDay {
  date: string;
  row: number;
  col: number;
  level: number;
  count: number;
}

export interface GitHubContributionData {
  username: string;
  totalContributions: number;
  activeDays: number;
  bestStreak: number;
  peakDay: ContributionDay;
  rangeStart: string;
  rangeEnd: string;
  days: ContributionDay[];
}

const PAIR_REGEX =
  /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="(contribution-day-component-\d+-\d+)"[^>]*data-level="(\d)"[^>]*><\/td>\s*<tool-tip[^>]*>([^<]+)<\/tool-tip>/g;

export async function getGitHubContributions(
  username = 'odesh009'
): Promise<GitHubContributionData> {
  const fallback = fallbackData as GitHubContributionData;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://github.com/users/${username}/contributions`, {
      headers: { 'User-Agent': 'omdeshmukh-portfolio-build' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const html = await res.text();

    const days: ContributionDay[] = [];
    for (const match of html.matchAll(PAIR_REGEX)) {
      const date = match[1];
      const cid = match[2];
      const level = Number.parseInt(match[3], 10) || 0;
      const tip = match[4].trim();
      const countMatch = /^(\d+|No)\s+contributions?/i.exec(tip);
      const count =
        !countMatch || countMatch[1].toLowerCase() === 'no'
          ? 0
          : Number.parseInt(countMatch[1], 10);
      const parts = cid.split('-');
      const row = Number.parseInt(parts[parts.length - 2], 10) || 0;
      const col = Number.parseInt(parts[parts.length - 1], 10) || 0;

      days.push({ date, row, col, level, count });
    }

    if (days.length < 300) return fallback;

    days.sort((a, b) => a.col - b.col || a.row - b.row);
    const totalMatch = /([0-9,]+)\s+contributions?\s+in\s+the\s+last\s+year/i.exec(html);
    const totalContributions = totalMatch
      ? Number.parseInt(totalMatch[1].replace(/,/g, ''), 10)
      : days.reduce((sum, d) => sum + d.count, 0);

    const activeDays = days.reduce((sum, d) => sum + (d.count > 0 ? 1 : 0), 0);
    const peakDay = days.reduce(
      (best, d) => (d.count > best.count ? d : best),
      days[0]
    );

    const chronological = [...days].sort((a, b) => a.date.localeCompare(b.date));
    let streak = 0;
    let bestStreak = 0;
    for (const d of chronological) {
      if (d.count > 0) {
        streak += 1;
        if (streak > bestStreak) bestStreak = streak;
      } else {
        streak = 0;
      }
    }

    return {
      username,
      totalContributions,
      activeDays,
      bestStreak,
      peakDay,
      rangeStart: chronological[0]?.date ?? fallback.rangeStart,
      rangeEnd: chronological[chronological.length - 1]?.date ?? fallback.rangeEnd,
      days,
    };
  } catch {
    return fallback;
  }
}
