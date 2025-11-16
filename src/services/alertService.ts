import Feeding from '../models/Feeding';
import User from '../models/User';
import { sendMessage } from '../whatsapp/bot';

const FEEDING_ALERT_HOURS = parseInt(process.env.FEEDING_ALERT_HOURS || '3');

export const checkFeedingAlerts = async (): Promise<void> => {
  const users = await User.find({});

  for (const user of users) {
    const lastFeeding = await Feeding.findOne({
      userId: user._id,
    }).sort({ createdAt: -1 });

    if (!lastFeeding) continue;

    const lastFeedingTime = new Date(lastFeeding.createdAt);
    const now = new Date();
    const hoursSinceLastFeeding = (now.getTime() - lastFeedingTime.getTime()) / (1000 * 60 * 60);

    if (hoursSinceLastFeeding >= FEEDING_ALERT_HOURS) {
      await sendMessage(
        user.phoneNumber,
        `⏰ תזכורת: עברו ${Math.floor(hoursSinceLastFeeding)} שעות מאז ההאכלה האחרונה.
רוצה לרשום האכלה חדשה? שלחי "האכלה"`
      );
    }
  }
};

