import makeWASocket, {
  // MakeSocketOptions, // מחקנו כי לא קיים
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  WASocket,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import { handleFeeding } from '../handlers/feedingHandler';
import { handleSleep } from '../handlers/sleepHandler';
import { handleDiaper } from '../handlers/diaperHandler';
import { handleMilestone } from '../handlers/milestoneHandler';
import { handleMood } from '../handlers/moodHandler';
import { generateDailyReport, formatDailyReport, generateWeeklyReport, generateMonthlyReport } from '../services/reportService';
import { clearConversationState } from '../utils/conversationState';

let sock: WASocket | null = null;

export const initializeBot = async (): Promise<void> => {
  const { state, saveCreds } = await useMultiFileAuthState(
    process.env.WHATSAPP_SESSION_PATH || './sessions'
  );

  // Ensure we use a compatible WA Web version
  const { version } = await fetchLatestBaileysVersion();

  const socketOptions = {
    auth: state,
    version,
    browser: ["Desktop", "Chrome", "120.0.0"] as [string, string, string], // הוספת as [string, string, string] כדי להכריח tuple
    logger: pino({ level: 'silent' }),
  };

  sock = makeWASocket(socketOptions);

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('📱 סרוק את ה-QR עם WhatsApp:');
      qrcode.generate(qr, { small: true });
      console.log('🔗 QR (אם ה-ASCII לא ברור, העתקי לטלפון/למחולל QR):', qr);
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log(
        '❌ התנתקות מ-WhatsApp',
        shouldReconnect ? 'מתחבר מחדש...' : '',
        statusCode ? `(status: ${statusCode})` : ''
      );
      
      if (shouldReconnect) {
        setTimeout(() => initializeBot(), 1500);
      }
    } else if (connection === 'open') {
      console.log('✅ מחובר ל-WhatsApp בהצלחה!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message) continue;

      const chatJid = msg.key.remoteJid;
      if (!chatJid) continue;
      if (chatJid.includes('status@broadcast')) continue;

      const isGroup = chatJid.endsWith('@g.us');
      const senderJid = isGroup ? msg.key.participant : chatJid;
      if (!senderJid) continue;

      if (msg.key.fromMe) continue;

      const userId = jidToUserId(senderJid);
      if (!userId) continue;

      await handleIncomingMessage(msg.message, userId, chatJid);
    }
  });
};

const jidToUserId = (jid: string): string | null => {
  const parts = jid.split('@');
  if (parts.length !== 2) return null;
  if (parts[1] !== 's.whatsapp.net') return null;
  return parts[0];
};

const handleIncomingMessage = async (
  message: any,
  userId: string,
  chatJid: string
): Promise<void> => {
  if (!sock) return;

  const text = message?.conversation || message?.extendedTextMessage?.text || '';
  const lowerText = text.toLowerCase().trim();

  try {
    // Check for report requests
    if (lowerText.includes('דוח יומי') || lowerText.includes('סיכום יומי')) {
      const report = await generateDailyReport(userId);
      if (report) {
        await sendMessage(chatJid, formatDailyReport(report));
      } else {
        await sendMessage(chatJid, 'לא נמצאו נתונים ליום זה.');
      }
      return;
    }

    if (lowerText.includes('דוח שבועי') || lowerText.includes('סיכום שבועי')) {
      const report = await generateWeeklyReport(userId);
      await sendMessage(chatJid, report);
      return;
    }

    if (lowerText.includes('דוח חודשי') || lowerText.includes('סיכום חודשי')) {
      const report = await generateMonthlyReport(userId);
      await sendMessage(chatJid, report);
      return;
    }

    // Check for cancel/help
    if (lowerText.includes('ביטול') || lowerText.includes('עזרה') || lowerText.includes('help')) {
      await clearConversationState(userId);
      await sendMessage(chatJid, `שלום! איך אוכל לעזור?

הפקודות הזמינות:
🍼 "האכלה" - לרישום האכלה
🛌 "שינה" - לרישום שינה
💩 "חיתול" - לרישום החלפת חיתול
📈 "התפתחות" - לרישום ציון דרך התפתחותי
😊 "מצב רוח" - לרישום מצב הרוח שלך
📊 "דוח יומי" - לקבלת סיכום יומי
📊 "דוח שבועי" - לקבלת סיכום שבועי
📊 "דוח חודשי" - לקבלת סיכום חודשי`);
      return;
    }

    // Try handlers in order
    let response: string | null = null;

    response = await handleFeeding(message, userId);
    if (response) {
      await sendMessage(chatJid, response);
      return;
    }

    response = await handleSleep(message, userId);
    if (response) {
      await sendMessage(chatJid, response);
      return;
    }

    response = await handleDiaper(message, userId);
    if (response) {
      await sendMessage(chatJid, response);
      return;
    }

    response = await handleMilestone(message, userId);
    if (response) {
      await sendMessage(chatJid, response);
      return;
    }

    response = await handleMood(message, userId);
    if (response) {
      await sendMessage(chatJid, response);
      return;
    }

    await sendMessage(
      chatJid,
      `שלום! איך אוכל לעזור?\n\nהפקודות הזמינות:\n🍼 "האכלה" - לרישום האכלה\n🛌 "שינה" - לרישום שינה\n💩 "חיתול" - לרישום החלפת חיתול\n📈 "התפתחות" - לרישום ציון דרך התפתחותי\n😊 "מצב רוח" - לרישום מצב הרוח שלך\n📊 "דוח יומי" - לקבלת סיכום יומי\n📊 "דוח שבועי" - לקבלת סיכום שבועי\n📊 "דוח חודשי" - לקבלת סיכום חודשי\n\nבכל רגע, שלחי "עזרה" או "ביטול".`
    );

  } catch (error) {
    console.error('Error handling message:', error);
    await sendMessage(chatJid, 'אירעה שגיאה. נסי שוב מאוחר יותר.');
  }
};

export const sendMessage = async (jidOrPhone: string, text: string): Promise<void> => {
  if (!sock) {
    console.error('Bot not initialized');
    return;
  }

  try {
    const jid = jidOrPhone.includes('@') ? jidOrPhone : `${jidOrPhone}@s.whatsapp.net`;
    await sock.sendMessage(jid, { text });
  } catch (error) {
    console.error('Error sending message:', error);
  }
};

