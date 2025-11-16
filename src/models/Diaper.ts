import mongoose, { Schema, Document } from 'mongoose';

export type DiaperType = 'wet' | 'dirty' | 'both';

export interface IDiaper extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  time: string;
  type: DiaperType;
  createdAt: Date;
}

const DiaperSchema = new Schema<IDiaper>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    time: { type: String, required: true },
    type: {
      type: String,
      enum: ['wet', 'dirty', 'both'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

DiaperSchema.index({ userId: 1, date: -1 });

export default mongoose.model<IDiaper>('Diaper', DiaperSchema);

