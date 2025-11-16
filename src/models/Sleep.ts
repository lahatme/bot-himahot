import mongoose, { Schema, Document } from 'mongoose';

export type SleepQuality = 'calm' | 'restless';

export interface ISleep extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
  quality: SleepQuality;
  createdAt: Date;
}

const SleepSchema = new Schema<ISleep>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    quality: {
      type: String,
      enum: ['calm', 'restless'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

SleepSchema.index({ userId: 1, date: -1 });

export default mongoose.model<ISleep>('Sleep', SleepSchema);

