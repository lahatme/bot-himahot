import cron from 'node-cron';
import { generateDailyReport, formatDailyReport, generateWeeklyReport, generateMonthlyReport } from './reportService';
import { sendMessage } from '../whatsapp/bot';
import User from '../models/User';
import { checkFeedingAlerts } from './alertService';

const parseCronTime = (timeStr: string): string => {
  const [hours, minutes] = timeStr.split(':');
  return `${minutes} ${hours} * * *`;
};

export const setupCronJobs = (): void => {
  // Daily report
  const dailyReportTime = process.env.DAILY_REPORT_TIME || '20:00';
  const dailyCronTime = parseCronTime(dailyReportTime);
  
  cron.schedule(dailyCronTime, async () => {
    console.log('📊 Sending daily reports...');
    const users = await User.find({});
    
    for (const user of users) {
      const report = await generateDailyReport(user.phoneNumber);
      if (report) {
        await sendMessage(user.phoneNumber, formatDailyReport(report));
      }
    }
  });

  // Weekly report
  const weeklyReportDay = parseInt(process.env.WEEKLY_REPORT_DAY || '0'); // 0 = Sunday
  const weeklyReportTime = process.env.WEEKLY_REPORT_TIME || '20:00';
  const [hours, minutes] = weeklyReportTime.split(':');
  const weeklyCronTime = `${minutes} ${hours} * * ${weeklyReportDay}`;
  
  cron.schedule(weeklyCronTime, async () => {
    console.log('📊 Sending weekly reports...');
    const users = await User.find({});
    
    for (const user of users) {
      const report = await generateWeeklyReport(user.phoneNumber);
      await sendMessage(user.phoneNumber, report);
    }
  });

  // Monthly report
  const monthlyReportDay = parseInt(process.env.MONTHLY_REPORT_DAY || '1'); // 1st of month
  const monthlyReportTime = process.env.MONTHLY_REPORT_TIME || '20:00';
  const [monthHours, monthMinutes] = monthlyReportTime.split(':');
  const monthlyCronTime = `${monthMinutes} ${monthHours} ${monthlyReportDay} * *`;
  
  cron.schedule(monthlyCronTime, async () => {
    console.log('📊 Sending monthly reports...');
    const users = await User.find({});
    
    for (const user of users) {
      const report = await generateMonthlyReport(user.phoneNumber);
      await sendMessage(user.phoneNumber, report);
    }
  });

  // Feeding alerts - check every hour
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Checking feeding alerts...');
    await checkFeedingAlerts();
  });

  console.log('✅ Cron jobs setup complete');
};

