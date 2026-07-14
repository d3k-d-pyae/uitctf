import mongoose, { Schema, Document } from "mongoose";

export interface IAttempt extends Document {
  userId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  challengeId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  flag: string;
  correct: boolean;
  createdAt: Date;
}

const AttemptSchema = new Schema<IAttempt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    teamId: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    challengeId: { type: Schema.Types.ObjectId, ref: "Challenge", required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    flag: { type: String, required: true },
    correct: { type: Boolean, required: true },
  },
  { timestamps: true }
);

AttemptSchema.index({ teamId: 1, challengeId: 1 });
AttemptSchema.index({ eventId: 1 });
AttemptSchema.index({ createdAt: -1 });

export const Attempt =
  (mongoose.models.Attempt as mongoose.Model<IAttempt>) ||
  mongoose.model<IAttempt>("Attempt", AttemptSchema);
