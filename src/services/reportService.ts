import Feeding from '../models/Feeding';
import Sleep from '../models/Sleep';
import Diaper from '../models/Diaper';
import Mood from '../models/Mood';
import User from '../models/User';
import { calculateDuration, formatDuration, formatDate } from '../utils/timeUtils';

export interface DailyReport {
  date: Date;
  feedings: {
    count: number;
    totalDuration: number;
    byType: Record<string, number>;
    details?: { type: string; amount?: number }[];
  };
  sleep: {
    totalDuration: number;
    count: number;
  };
  diapers: {
    count: number;
    byType: Record<string, number>;
  };
  mood?: {
    rating: number;
    notes?: string;
  };
}

export const generateDailyReport = async (phoneNumber: string, date?: Date): Promise<DailyReport | null> => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return null;

  const targetDate = date || new Date();
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  // Get feedings
  const feedings = await Feeding.find({
    userId: user._id,
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  const feedingCount = feedings.length;
  let totalFeedingDuration = 0;
  const feedingByType: Record<string, number> = {};
  const feedingDetails: { type: string; amount?: number }[] = [];

  feedings.forEach((feeding) => {
    const duration = calculateDuration(feeding.startTime, feeding.endTime);
    totalFeedingDuration += duration;
    feedingByType[feeding.type] = (feedingByType[feeding.type] || 0) + 1;
    feedingDetails.push({ type: feeding.type, amount: feeding.amount });
  });

  // Get sleep
  const sleeps = await Sleep.find({
    userId: user._id,
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  let totalSleepDuration = 0;
  sleeps.forEach((sleep) => {
    const duration = calculateDuration(sleep.startTime, sleep.endTime);
    totalSleepDuration += duration;
  });

  // Get diapers
  const diapers = await Diaper.find({
    userId: user._id,
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  const diaperByType: Record<string, number> = {};
  diapers.forEach((diaper) => {
    diaperByType[diaper.type] = (diaperByType[diaper.type] || 0) + 1;
  });

  // Get mood
  const mood = await Mood.findOne({
    userId: user._id,
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  return {
    date: targetDate,
    feedings: {
      count: feedingCount,
      totalDuration: totalFeedingDuration,
      byType: feedingByType,
      details: feedingDetails,
    },
    sleep: {
      totalDuration: totalSleepDuration,
      count: sleeps.length,
    },
    diapers: {
      count: diapers.length,
      byType: diaperByType,
    },
    mood: mood
      ? {
          rating: mood.rating,
          notes: mood.notes,
        }
      : undefined,
  };
};

export const formatDailyReport = (report: DailyReport): string => {
  const dateStr = formatDate(report.date);
  const feedingDurationStr = formatDuration(report.feedings.totalDuration);
  
  const feedingTypeLabels: Record<string, string> = {
    breastfeeding: 'הנקה',
    formula: 'פורמולה',
    pumped_milk: 'חלב שאוב',
    combination: 'שילוב',
  };

  let feedingTypesStr = '';
  Object.entries(report.feedings.byType).forEach(([type, count]) => {
    feedingTypesStr += `\n  • ${feedingTypeLabels[type] || type}: ${count}`;
  });

  // פירוט כמויות בכל האכלה
  let feedingAmountsStr = '';
  if (report.feedings.details && report.feedings.details.length > 0) {
    feedingAmountsStr = '\nמ"ל בכל ארוחה:';
    report.feedings.details.forEach((f, idx) => {
      if (f.amount) {
        feedingAmountsStr += `\n  ${idx + 1}. ${f.amount} מ"ל (${f.type ? feedingTypeLabels[f.type] : ''})`;
      }
    });
  }

  const sleepDurationStr = formatDuration(report.sleep.totalDuration);
  
  const diaperTypeLabels: Record<string, string> = {
    wet: 'רטוב',
    dirty: 'מלוכלך',
    both: 'שניהם',
  };

  let diaperTypesStr = '';
  Object.entries(report.diapers.byType).forEach(([type, count]) => {
    diaperTypesStr += `\n  • ${diaperTypeLabels[type] || type}: ${count}`;
  });

  let reportText = `הסיכום שלך ל-${dateStr}:

🍼 האכלות: ${report.feedings.count} פעמים${feedingTypesStr}${feedingAmountsStr}
⏳ סה״כ זמן האכלה: ${feedingDurationStr}`;

  if (report.sleep.totalDuration > 0) {
    reportText += `\n🛌 זמן שינה של התינוק: ${sleepDurationStr}`;
  }

  if (report.diapers.count > 0) {
    reportText += `\n💩 החלפות חיתול: ${report.diapers.count} פעמים${diaperTypesStr}`;
  }

  if (report.mood) {
    const moodEmojis: Record<number, string> = {
      1: '😔',
      2: '😕',
      3: '😐',
      4: '🙂',
      5: '😊',
    };
    reportText += `\n${moodEmojis[report.mood.rating] || '😊'} מצב הרוח שלך: ${report.mood.rating}/5`;
    if (report.mood.notes) {
      reportText += `\n   "${report.mood.notes}"`;
    }
  }

  reportText += `\n\nכל הכבוד לך! את עושה עבודה נפלאה! 💕`;

  return reportText;
};

export const generateWeeklyReport = async (phoneNumber: string): Promise<string> => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return 'לא נמצאו נתונים.';

  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const reports: DailyReport[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekAgo);
    date.setDate(date.getDate() + i);
    const report = await generateDailyReport(phoneNumber, date);
    if (report) {
      reports.push(report);
    }
  }

  if (reports.length === 0) {
    return 'לא נמצאו נתונים לשבוע האחרון.';
  }

  const totalFeedings = reports.reduce((sum, r) => sum + r.feedings.count, 0);
  const totalFeedingDuration = reports.reduce((sum, r) => sum + r.feedings.totalDuration, 0);
  const totalSleepDuration = reports.reduce((sum, r) => sum + r.sleep.totalDuration, 0);
  const totalDiapers = reports.reduce((sum, r) => sum + r.diapers.count, 0);
  const avgMood = reports
    .filter((r) => r.mood)
    .reduce((sum, r) => sum + (r.mood?.rating || 0), 0) / reports.filter((r) => r.mood).length;

  let weeklyText = `📊 סיכום שבועי:

🍼 האכלות: ${totalFeedings} פעמים
⏳ סה״כ זמן האכלה: ${formatDuration(totalFeedingDuration)}
🛌 סה״כ זמן שינה: ${formatDuration(totalSleepDuration)}
💩 החלפות חיתול: ${totalDiapers} פעמים`;

  if (!isNaN(avgMood) && avgMood > 0) {
    weeklyText += `\n😊 ממוצע מצב רוח: ${avgMood.toFixed(1)}/5`;
  }

  weeklyText += `\n\nכל הכבוד לך! את עושה עבודה נפלאה! 💕`;

  return weeklyText;
};

export const generateMonthlyReport = async (phoneNumber: string): Promise<string> => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return 'לא נמצאו נתונים.';

  const today = new Date();
  const monthAgo = new Date(today);
  monthAgo.setMonth(monthAgo.getMonth() - 1);

  // Get all data for the month
  const feedings = await Feeding.find({
    userId: user._id,
    date: { $gte: monthAgo, $lte: today },
  });

  const sleeps = await Sleep.find({
    userId: user._id,
    date: { $gte: monthAgo, $lte: today },
  });

  const diapers = await Diaper.find({
    userId: user._id,
    date: { $gte: monthAgo, $lte: today },
  });

  const moods = await Mood.find({
    userId: user._id,
    date: { $gte: monthAgo, $lte: today },
  });

  const totalFeedings = feedings.length;
  let totalFeedingDuration = 0;
  feedings.forEach((f) => {
    totalFeedingDuration += calculateDuration(f.startTime, f.endTime);
  });

  let totalSleepDuration = 0;
  sleeps.forEach((s) => {
    totalSleepDuration += calculateDuration(s.startTime, s.endTime);
  });

  const totalDiapers = diapers.length;
  const avgMood = moods.length > 0
    ? moods.reduce((sum, m) => sum + m.rating, 0) / moods.length
    : 0;

  let monthlyText = `📅 סיכום חודשי:

🍼 האכלות: ${totalFeedings} פעמים
⏳ סה״כ זמן האכלה: ${formatDuration(totalFeedingDuration)}
🛌 סה״כ זמן שינה: ${formatDuration(totalSleepDuration)}
💩 החלפות חיתול: ${totalDiapers} פעמים`;

  if (avgMood > 0) {
    monthlyText += `\n😊 ממוצע מצב רוח: ${avgMood.toFixed(1)}/5`;
  }

  monthlyText += `\n\nכל הכבוד לך! את עושה עבודה נפלאה! 💕`;

  return monthlyText;
};

