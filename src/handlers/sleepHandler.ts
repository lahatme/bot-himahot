import { proto } from '@whiskeysockets/baileys';
import { getConversationState, updateConversationState, clearConversationState } from '../utils/conversationState';
import { parseTimeRange } from '../utils/timeUtils';
import Sleep, { SleepQuality } from '../models/Sleep';
import User from '../models/User';

const SLEEP_QUALITY: Record<string, { emoji: string; quality: SleepQuality; label: string }> = {
  '1': { emoji: '😴', quality: 'calm', label: 'רגועה' },
  '2': { emoji: '😟', quality: 'restless', label: 'לא רגועה' },
};

export const handleSleep = async (
  message: proto.IMessage,
  phoneNumber: string
): Promise<string | null> => {
  const state = await getConversationState(phoneNumber);
  const text = message?.conversation || message?.extendedTextMessage?.text || '';

  // Start sleep flow
  if (text.toLowerCase().includes('שינה') || text.toLowerCase().includes('ישן')) {
    await updateConversationState(phoneNumber, 'sleep_time');
    return `בשמחה! צייני שעת התחלה ושעת סיום של השינה (לדוגמה: 10:00-12:30)`;
  }

  // Handle sleep time
  if (state.currentAction === 'sleep_time') {
    const timeRange = parseTimeRange(text);
    if (!timeRange) {
      return `אנא צייני זמן בפורמט: 10:00-12:30`;
    }

    await updateConversationState(phoneNumber, 'sleep_quality', {
      startTime: timeRange.start,
      endTime: timeRange.end,
    });

    return `איך הייתה איכות השינה?

1️⃣ רגועה
2️⃣ לא רגועה`;
  }

  // Handle sleep quality
  if (state.currentAction === 'sleep_quality') {
    const quality = SLEEP_QUALITY[text.trim()];
    if (!quality) {
      return `אנא בחרי מספר בין 1-2:
1️⃣ רגועה
2️⃣ לא רגועה`;
    }

    await saveSleep(phoneNumber, {
      startTime: state.data.startTime,
      endTime: state.data.endTime,
      quality: quality.quality,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️`;
  }

  return null;
};

const saveSleep = async (
  phoneNumber: string,
  data: {
    startTime: string;
    endTime: string;
    quality: SleepQuality;
  }
) => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return;

  await Sleep.create({
    userId: user._id,
    date: new Date(),
    ...data,
  });
};

