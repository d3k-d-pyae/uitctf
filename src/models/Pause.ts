import { Schema, models, model } from "mongoose";

export type IPause = {
  _id: "singleton";
  paused: boolean;
  scoreboardHidden: boolean;
  updatedAt?: Date;
};

const PauseSchema = new Schema<IPause>(
  {
    _id: { type: String, default: "singleton" },
    paused: { type: Boolean, default: false },
    scoreboardHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Pause =
  models.Pause || model<IPause>("Pause", PauseSchema);
