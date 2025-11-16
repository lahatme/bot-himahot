import mongoose, { Schema, Document } from 'mongoose';

export type ConversationAction =
  | 'feeding_type'
  | 'feeding_time'
  | 'feeding_side'
  | 'feeding_amount'
  | 'sleep_time'
  | 'sleep_quality'
  | 'diaper_time'
  | 'diaper_type'
  | 'milestone_description'
  | 'milestone_time'
  | 'mood_rating'
  | 'mood_notes';

export interface IConversationState extends Document {
  userId: mongoose.Types.ObjectId;
  phoneNumber: string;
  currentAction?: ConversationAction;
  data: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationStateSchema = new Schema<IConversationState>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    phoneNumber: { type: String, required: true, unique: true },
    currentAction: { type: String },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IConversationState>('ConversationState', ConversationStateSchema);

