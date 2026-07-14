import { Schema, models, model } from "mongoose";

export type IEvent = {
  name: string;
  startsAt: Date;
  endsAt: Date;
  attemptLimit: number;
  createdAt?: Date;
  updatedAt?: Date;
};

const EventSchema = new Schema<IEvent>(
  {
    name: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    attemptLimit: { type: Number, default: 10, min: 1, max: 100 },
  },
  { timestamps: true }
);

EventSchema.index({ startsAt: -1, endsAt: 1 });

export const Event = models.Event || model<IEvent>("Event", EventSchema);
