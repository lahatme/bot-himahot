import mongoose, { Schema, Document } from 'mongoose';

export interface IMilestone extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  time: string;
  description: string;
  mediaUrl?: string; // URL to image or video
  createdAt: Date;
}

const MilestoneSchema = new Schema<IMilestone>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    time: { type: String, required: true },
    description: { type: String, required: true },
    mediaUrl: { type: String },
  },
  {
    timestamps: true,
  }
);

MilestoneSchema.index({ userId: 1, date: -1 });

export default mongoose.model<IMilestone>('Milestone', MilestoneSchema);

