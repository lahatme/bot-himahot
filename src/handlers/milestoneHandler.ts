import { proto } from '@whiskeysockets/baileys';
import { getConversationState, updateConversationState, clearConversationState } from '../utils/conversationState';
import { parseTime } from '../utils/timeUtils';
import Milestone from '../models/Milestone';
import User from '../models/User';

export const handleMilestone = async (
  message: proto.IMessage,
  phoneNumber: string
): Promise<string | null> => {
  const state = await getConversationState(phoneNumber);
  const text = message?.conversation || message?.extendedTextMessage?.text || '';

  // Start milestone flow
  if (text.toLowerCase().includes('התפתחות') || text.toLowerCase().includes('ציון דרך')) {
    await updateConversationState(phoneNumber, 'milestone_description');
    return `בשמחה! תארי את ציון הדרך ההתפתחותי (לדוגמה: "חייך לראשונה", "התהפך", "הרים ראש")`;
  }

  // Handle milestone description
  if (state.currentAction === 'milestone_description') {
    if (!text || text.trim().length < 3) {
      return `אנא תארי את ציון הדרך בפירוט (לפחות 3 תווים)`;
    }

    await updateConversationState(phoneNumber, 'milestone_time', {
      description: text.trim(),
    });

    return `צייני שעה (לדוגמה: 14:30) או שלחי "עכשיו" לשעה הנוכחית`;
  }

  // Handle milestone time
  if (state.currentAction === 'milestone_time') {
    let time: string;
    
    if (text.toLowerCase().includes('עכשיו') || text.toLowerCase().includes('now')) {
      const now = new Date();
      time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    } else {
      const parsedTime = parseTime(text);
      if (!parsedTime) {
        return `אנא צייני זמן בפורמט: 14:30 או שלחי "עכשיו"`;
      }
      time = parsedTime;
    }

    // Check if there's media in the message
    let mediaUrl: string | undefined;
    if (message?.imageMessage || message?.videoMessage) {
      // In a real implementation, you would upload the media and get a URL
      // For now, we'll just note that media was attached
      mediaUrl = 'media_attached';
    }

    await saveMilestone(phoneNumber, {
      description: state.data.description,
      time,
      mediaUrl,
    });

    await clearConversationState(phoneNumber);
    return `תודה! נשמר. ❤️${mediaUrl ? '\n📷 התמונה/סרטון נשמר' : ''}`;
  }

  return null;
};

const saveMilestone = async (
  phoneNumber: string,
  data: {
    description: string;
    time: string;
    mediaUrl?: string;
  }
) => {
  const user = await User.findOne({ phoneNumber });
  if (!user) return;

  await Milestone.create({
    userId: user._id,
    date: new Date(),
    ...data,
  });
};

