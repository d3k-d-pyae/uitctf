import { Schema, models, model } from "mongoose";

export type IEvent = {
  name: string;
  startsAt: Date;
  endsAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

const EventSchema = new Schema<IEvent>(
  {
    name: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
  },
  { timestamps: true }
);

EventSchema.index({ startsAt: -1, endsAt: 1 });

export const Event = models.Event || model<IEvent>("Event", EventSchema);
