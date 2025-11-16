import dotenv from 'dotenv';
import { connectDatabase } from './config/database';
import { initializeBot } from './whatsapp/bot';
import { setupCronJobs } from './services/cronJobs';
import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import fetch from 'node-fetch'; // אם את על Node 18+ אפשר למחוק ולשימוש ב-fetch המובנה
import { handleFeeding } from './handlers/feedingHandler';
import { handleSleep } from './handlers/sleepHandler';
import { handleDiaper } from './handlers/diaperHandler';
import { handleMilestone } from './handlers/milestoneHandler';
import { handleMood } from './handlers/moodHandler';
import { clearConversationState } from './utils/conversationState';

// Load environment variables
dotenv.config();

const app = express();
app.use(bodyParser.json());

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';


const main = async () => {
  try {
    console.log('🚀 Starting WhatsApp Bot...');
    
    // Connect to database
    await connectDatabase();
    
    // Initialize WhatsApp bot
    await initializeBot();
    
    // Setup cron jobs
    setupCronJobs();

    // GET /webhook - אימות מול Meta
    app.get('/webhook', (req: Request, res: Response) => {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      if (mode === 'subscribe' && token === VERIFY_TOKEN) {
        console.log('Webhook verified successfully');
        return res.status(200).send(challenge);
      }

      return res.sendStatus(403);
    });

    // POST /webhook - הודעות נכנסות מה-Cloud API
    app.post('/webhook', async (req: Request, res: Response) => {
      const entry = req.body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      if (message && message.type === 'text') {
        const from = message.from;          // מספר השולח
        const body = message.text.body;     // תוכן ההודעה

        // נבנה אובייקט message בפורמט שההנדלרים מצפים לו
        const messageForHandler = { conversation: body };

        // לוגיקה חכמה כמו בבוט
        let reply: string | null = null;
        const lowerText = body.toLowerCase().trim();

        if (lowerText.includes('ביטול') || lowerText.includes('עזרה') || lowerText.includes('help')) {
          await clearConversationState(from);
          reply = `שלום! איך אוכל לעזור?\n\nהפקודות הזמינות:\n🍼 "האכלה" - לרישום האכלה\n🛌 "שינה" - לרישום שינה\n💩 "חיתול" - לרישום החלפת חיתול\n📈 "התפתחות" - לרישום ציון דרך התפתחותי\n😊 "מצב רוח" - לרישום מצב הרוח שלך\n📊 "דוח יומי" - לקבלת סיכום יומי`;
        }

        // דוח יומי
        if (lowerText.includes('דוח יומי') || lowerText.includes('סיכום יומי')) {
          const { generateDailyReport, formatDailyReport } = require('./services/reportService');
          const report = await generateDailyReport(from);
          if (report) {
            reply = formatDailyReport(report);
          } else {
            reply = 'לא נמצאו נתונים ליום זה.';
          }
        }

        if (!reply) reply = await handleFeeding(messageForHandler, from);
        if (!reply) reply = await handleSleep(messageForHandler, from);
        if (!reply) reply = await handleDiaper(messageForHandler, from);
        if (!reply) reply = await handleMilestone(messageForHandler, from);
        if (!reply) reply = await handleMood(messageForHandler, from);

        if (!reply) {
          reply = `שלום! איך אוכל לעזור?\n\nהפקודות הזמינות:\n🍼 "האכלה" - לרישום האכלה\n🛌 "שינה" - לרישום שינה\n💩 "חיתול" - לרישום החלפת חיתול\n📈 "התפתחות" - לרישום ציון דרך התפתחותי\n😊 "מצב רוח" - לרישום מצב הרוח שלך\n📊 "דוח יומי" - לקבלת סיכום יומי\n\nבכל רגע, שלחי "עזרה" או "ביטול".`;
        }

        await sendWhatsAppMessage(from, reply);
      }

      // חשוב תמיד להחזיר 200 כדי שמטה תדע שה-webhook הצליח
      return res.sendStatus(200);
    });

    async function sendWhatsAppMessage(to: string, text: string) {
      const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

      const payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: text }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error sending message:', response.status, errorText);
      }
    }

    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`WhatsApp webhook listening on port ${port}`);
    });

    console.log('✅ Bot is ready!');
  } catch (error) {
    console.error('❌ Error starting bot:', error);
    process.exit(1);
  }
};

main();

