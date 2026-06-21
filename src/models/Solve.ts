import mongoose, { Schema, models, model } from "mongoose";

export type ISolve = {
  userId: mongoose.Types.ObjectId;      // who submitted
  teamId: mongoose.Types.ObjectId;      // team that gets credit
  challengeId: mongoose.Types.ObjectId; // solved challenge
  eventId: mongoose.Types.ObjectId;     // event solve belongs to
  points: number;
  createdAt?: Date;
  updatedAt?: Date;
};

const SolveSchema = new Schema<ISolve>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    teamId: { type: Schema.Types.ObjectId, ref: "Team", required: true, index: true },
    challengeId: { type: Schema.Types.ObjectId, ref: "Challenge", required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    points: { type: Number, required: true },
  },
  { timestamps: true }
);

SolveSchema.index({ teamId: 1, challengeId: 1, eventId: 1 }, { unique: true });
SolveSchema.index({ eventId: 1, teamId: 1 });
SolveSchema.index({ eventId: 1, userId: 1 });

export const Solve = models.Solve || model<ISolve>("Solve", SolveSchema);
