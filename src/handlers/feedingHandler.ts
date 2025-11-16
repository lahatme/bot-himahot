import { proto } from '@whiskeysockets/baileys';
import { getConversationState, updateConversationState, clearConversationState } from '../utils/conversationState';
import { parseTimeRange } from '../utils/timeUtils';
import Feeding, { FeedingType, BreastfeedingSide } from '../models/Feeding';
import User from '../models/User';

const FEEDING_TYPES: Record<string, { emoji: string; type: FeedingType; label: string }> = {
  '1': { emoji: '🤱', type: 'breastfeeding', label: 'הנקה' },
  '2': { emoji: '🍼', type: 'formula', label: 'פורמולה' },
  '3': { emoji: '🥛', type: 'pumped_milk', label: 'חלב שאוב' },
  '4': { emoji: '🍼🤱', type: 'combination', label: 'שילוב' },
};

const BREASTFEEDING_SIDES: Record<string, { emoji: string; side: BreastfeedingSide; label: string }> = {
  '1': { emoji: '➡️', side: 'right', label: 'ימין' },
  '2': { emoji: '⬅️', side: 'left', label: 'שמאל' },
  '3': { emoji: '↔️', side: 'both', label: 'שניהם' },
};

export const handleFeeding = async (
  message: proto.IMessage,
  phoneNumber: string
): Promise<string | null> => {
  const state = await getConversationState(phoneNumber);
  const text = message?.conversation || message?.extendedTextMessage?.text || '';
  console.log('feedingHandler:', { phoneNumber, text, currentAction: state.currentAction, stateData: state.data });

  // Start feeding flow
  if (text.toLowerCase().includes('האכלה') || text.toLowerCase().includes('האכלות')) {
    await updateConversationState(phoneNumber, 'feeding_type');
    return `בשמחה! מה סוג ההאכלה שביצעת?

1️⃣ הנקה
2️⃣ פורמולה
3️⃣ חלב שאוב
4️⃣ שילוב`;
  }

  // Handle feeding type selection
  if (state.currentAction === 'feeding_type') {
    const feedingType = FEEDING_TYPES[text.trim()];
    if (!feedingType) {
      return `אנא בחרי מספר בין 1-4:
1️⃣ הנקה
2️⃣ פורמולה
3️⃣ חלב שאוב
4️⃣ שילוב`;
    }

    await updateConversationState(phoneNumber, 'feeding_time', {
      type: feedingType.type,
    });

    return `מעולה. ${feedingType.emoji}
צייני שעת התחלה ושעת סיום (לדוגמה: 10:00-10:20)`;
  }

  // Handle feeding time
  if (state.currentAction === 'feeding_time') {
    const timeRange = parseTimeRange(text);
    if (!timeRange) {
      return `אנא צייני זמן בפורמט: 10:00-10:20`;
    }

    const feedingType = state.data.type as FeedingType;

    // If breastfeeding, ask for side
    if (feedingType === 'breastfeeding') {
      await updateConversationState(phoneNumber, 'feeding_side', {
        startTime: timeRange.start,
        endTime: timeRange.end,
      });

      return `מאיזה צד הנקת?

1️⃣ ימין
2️⃣ שמאל
3️⃣ שניהם`;
    }

    // If formula or pumped milk, ask for amount
    if (feedingType === 'formula' || feedingType === 'pumped_milk') {
      await updateConversationState(phoneNumber, 'feeding_amount', {
        startTime: timeRange.start,
        endTime: timeRange.end,
      });

      return `כמה מ"ל שתה התינוק? (אם לא רלוונטי, שלחי 0)`;
    }

    // For combination, save directly
    await saveFeeding(phoneNumber, {
      type: feedingType,
      startTime: timeRange.start,
      endTime: timeRange.end,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️`;
  }

  // Handle breastfeeding side
  if (state.currentAction === 'feeding_side') {
    const side = BREASTFEEDING_SIDES[text.trim()];
    if (!side) {
      return `אנא בחרי מספר בין 1-3:
1️⃣ ימין
2️⃣ שמאל
3️⃣ שניהם`;
    }

    await saveFeeding(phoneNumber, {
      type: state.data.type,
      startTime: state.data.startTime,
      endTime: state.data.endTime,
      side: side.side,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️`;
  }

  // Handle feeding amount
  if (state.currentAction === 'feeding_amount') {
    const amount = parseInt(text.trim());
    if (isNaN(amount) || amount < 0) {
      return `אנא צייני כמות תקינה במ"ל (או 0 אם לא רלוונטי)`;
    }

    await saveFeeding(phoneNumber, {
      type: state.data.type,
      startTime: state.data.startTime,
      endTime: state.data.endTime,
      amount: amount > 0 ? amount : undefined,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️`;
  }

  return null;
};

const saveFeeding = async (
  phoneNumber: string,
  data: {
    type: FeedingType;
    startTime: string;
    endTime: string;
    side?: BreastfeedingSide;
    amount?: number;
  }
) => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return;

  await Feeding.create({
    userId: user._id,
    date: new Date(),
    ...data,
  });
};

