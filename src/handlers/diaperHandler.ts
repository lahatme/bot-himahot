import { proto } from '@whiskeysockets/baileys';
import { getConversationState, updateConversationState, clearConversationState } from '../utils/conversationState';
import { parseTime } from '../utils/timeUtils';
import Diaper, { DiaperType } from '../models/Diaper';
import User from '../models/User';

const DIAPER_TYPES: Record<string, { emoji: string; type: DiaperType; label: string }> = {
  '1': { emoji: '💧', type: 'wet', label: 'רטוב' },
  '2': { emoji: '💩', type: 'dirty', label: 'מלוכלך' },
  '3': { emoji: '💧💩', type: 'both', label: 'שניהם' },
};

export const handleDiaper = async (
  message: proto.IMessage,
  phoneNumber: string
): Promise<string | null> => {
  const state = await getConversationState(phoneNumber);
  const text = message?.conversation || message?.extendedTextMessage?.text || '';

  // Start diaper flow
  if (text.toLowerCase().includes('חיתול') || text.toLowerCase().includes('החלפה')) {
    await updateConversationState(phoneNumber, 'diaper_time');
    return `בשמחה! צייני שעת ההחלפה (לדוגמה: 10:30)`;
  }

  // Handle diaper time
  if (state.currentAction === 'diaper_time') {
    const time = parseTime(text);
    if (!time) {
      return `אנא צייני זמן בפורמט: 10:30`;
    }

    await updateConversationState(phoneNumber, 'diaper_type', {
      time,
    });

    return `מה סוג החיתול?

1️⃣ רטוב
2️⃣ מלוכלך
3️⃣ שניהם`;
  }

  // Handle diaper type
  if (state.currentAction === 'diaper_type') {
    const diaperType = DIAPER_TYPES[text.trim()];
    if (!diaperType) {
      return `אנא בחרי מספר בין 1-3:
1️⃣ רטוב
2️⃣ מלוכלך
3️⃣ שניהם`;
    }

    await saveDiaper(phoneNumber, {
      time: state.data.time,
      type: diaperType.type,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️`;
  }

  return null;
};

const saveDiaper = async (
  phoneNumber: string,
  data: {
    time: string;
    type: DiaperType;
  }
) => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return;

  await Diaper.create({
    userId: user._id,
    date: new Date(),
    ...data,
  });
};

