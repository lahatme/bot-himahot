import mongoose, { Schema, Document } from 'mongoose';

export type FeedingType = 'breastfeeding' | 'formula' | 'pumped_milk' | 'combination';
export type BreastfeedingSide = 'left' | 'right' | 'both';

export interface IFeeding extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  startTime: string;
  endTime: string;
  type: FeedingType;
  side?: BreastfeedingSide;
  amount?: number; // in ml
  createdAt: Date;
}

const FeedingSchema = new Schema<IFeeding>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    type: {
      type: String,
      enum: ['breastfeeding', 'formula', 'pumped_milk', 'combination'],
      required: true,
    },
    side: {
      type: String,
      enum: ['left', 'right', 'both'],
    },
    amount: { type: Number },
  },
  {
    timestamps: true,
  }
);

FeedingSchema.index({ userId: 1, date: -1 });

export default mongoose.model<IFeeding>('Feeding', FeedingSchema);

