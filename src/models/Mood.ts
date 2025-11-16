import mongoose, { Schema, Document } from 'mongoose';

export interface IMood extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  rating: number; // 1-5
  notes?: string;
  createdAt: Date;
}

const MoodSchema = new Schema<IMood>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    rating: { type: Number, required: true, min: 1, max: 5 },
    notes: { type: String },
  },
  {
    timestamps: true,
  }
);

MoodSchema.index({ userId: 1, date: -1 });

export default mongoose.model<IMood>('Mood', MoodSchema);

