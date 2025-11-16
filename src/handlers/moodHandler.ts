import { proto } from '@whiskeysockets/baileys';
import { getConversationState, updateConversationState, clearConversationState } from '../utils/conversationState';
import Mood from '../models/Mood';
import User from '../models/User';

export const handleMood = async (
  message: proto.IMessage,
  phoneNumber: string
): Promise<string | null> => {
  const state = await getConversationState(phoneNumber);
  const text = message?.conversation || message?.extendedTextMessage?.text || '';

  // Start mood flow
  if (text.toLowerCase().includes('מצב רוח') || text.toLowerCase().includes('רגש')) {
    await updateConversationState(phoneNumber, 'mood_rating');
    return `בשמחה! איך את מרגישה היום? (דרגי מ-1 עד 5)

1️⃣ - לא טוב
2️⃣ - לא כל כך טוב
3️⃣ - בסדר
4️⃣ - טוב
5️⃣ - מצוין`;
  }

  // Handle mood rating
  if (state.currentAction === 'mood_rating') {
    const rating = parseInt(text.trim());
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return `אנא בחרי מספר בין 1-5`;
    }

    await updateConversationState(phoneNumber, 'mood_notes', {
      rating,
    });

    return `רוצה להוסיף הערה? (למשל: "היום הרגשתי עייפה", "חשתי עצבות קלה")
אם לא, שלחי "דלג" או "skip"`;
  }

  // Handle mood notes
  if (state.currentAction === 'mood_notes') {
    const notes = text.toLowerCase().includes('דלג') || text.toLowerCase().includes('skip')
      ? undefined
      : text.trim();

    await saveMood(phoneNumber, {
      rating: state.data.rating,
      notes,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️
זכרי - את עושה עבודה נפלאה! 💕`;
  }

  return null;
};

const saveMood = async (
  phoneNumber: string,
  data: {
    rating: number;
    notes?: string;
  }
) => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return;

  await Mood.create({
    userId: user._id,
    date: new Date(),
    ...data,
  });
};

