import mongoose, { Schema, models, model } from "mongoose";

export type IEventRegistration = {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  createdAt?: Date;
};

const EventRegistrationSchema = new Schema<IEventRegistration>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  },
  { timestamps: true }
);

EventRegistrationSchema.index({ userId: 1, eventId: 1 }, { unique: true });

export const EventRegistration =
  models.EventRegistration || model<IEventRegistration>("EventRegistration", EventRegistrationSchema);
